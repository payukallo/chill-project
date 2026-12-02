const {
  scheduleBackgroundTask,
} = require("../utils/backgroundTask");

// Dummy hash untuk menyamakan pekerjaan bcrypt
// ketika identitas login tidak ditemukan.
const DUMMY_PASSWORD_HASH = "$2b$12$qhnymMp4a86nDpb7FRKETucrSKNypy8GJtL6SmaN4SoVT/s/vqIea";

const jwt = require("jsonwebtoken");
const bcrypt = require("bcrypt");
const userModel = require("../models/userModel");
const avatarStorage = require("../services/avatarStorageService");

const {
  createVerificationToken,
  hashToken,
  isValidToken,
  getVerificationUrl,
  sendVerificationEmail,
} = require("../services/emailVerificationService");

const requiresVerification = (user) =>
  Number(user.email_verification_required) === 1 &&
  !user.email_verified_at;

const isValidEmail = (email) =>
  typeof email === "string" &&
  email.length <= 255 &&
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i
    .test(email);

async function deliverVerification(email, token) {
  try {
    await sendVerificationEmail(email, token);
    return true;
  } catch {
    console.error("Verification email delivery failed");
    return false;
  }
}

const isValidFullname = (value) => {
  return (
    typeof value === "string" &&
    value.trim().length > 0 &&
    Array.from(value.trim()).length <= 100 &&
    // eslint-disable-next-line no-control-regex -- Reject control characters in names.
    !/[\u0000-\u001f\u007f-\u009f]/u.test(value)
  );
};

const register = async (req, res, next) => {
  try {
    const { username, email, password, fullname } = req.body;

    if (!isValidFullname(fullname)) {
      return res.status(400).json({
        message: "Nama lengkap wajib diisi, maksimal 100 karakter",
      });
    }

    const cleanFullname = fullname.trim();

    // 1. Pastikan semua data tersedia
    if (!username || !email || !password) {
      return res.status(400).json({
        message: "Username, email, dan password wajib diisi",
      });
    }

    // 2. Pastikan input berupa string
    if (
      typeof username !== "string" ||
      typeof email !== "string" ||
      typeof password !== "string"
    ) {
      return res.status(400).json({
        message: "Format data tidak valid",
      });
    }

    // 3. Bersihkan username dan email
    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();

    // 4. Validasi username
    if (
      cleanUsername.length < 3 ||
      cleanUsername.length > 50 ||
      cleanUsername.includes("@")
    ) {
      return res.status(400).json({
        message: "Username harus terdiri dari 3-50 karakter",
      });
    }

    // 5. Validasi email
    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({
        message: "Format email tidak valid",
      });
    }

    // 6. Validasi password
    if (
      password.length < 8 ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "Password minimal 8 karakter dan maksimal 72 bytes",
      });
    }

    // 7. Hash password
    const hashedPassword = await bcrypt.hash(password, 12);

    // 8. Simpan pengguna
    const { token, tokenHash } =
      await createVerificationToken();

    getVerificationUrl(token);

    const result = await userModel.createUser(
      cleanUsername,
      cleanEmail,
      hashedPassword,
      cleanFullname,
      tokenHash,
    );

    const emailSent = await deliverVerification(
      cleanEmail,
      token,
    );

    return res.status(201).json({
      message: emailSent
        ? "Registrasi berhasil. Silakan verifikasi email."
        : "Registrasi berhasil. Silakan minta ulang email verifikasi.",
      userId: result.insertId,
      emailVerificationRequired: true,
      emailSent,
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");
    const { username, email, password } = req.body ?? {};

    const hasUsername = username !== undefined;
    const hasEmail = email !== undefined;

    // Wajib menggunakan tepat satu identitas.
    if (
      hasUsername === hasEmail ||
      typeof password !== "string" ||
      !password
    ) {
      return res.status(400).json({
        message: "Username atau email dan password wajib diisi dengan benar",
      });
    }

    const identifier = hasEmail ? email : username;

    if (typeof identifier !== "string") {
      return res.status(400).json({
        message: "Format identitas login tidak valid",
      });
    }

    const cleanIdentifier = identifier.trim().toLowerCase();

    if (
      !cleanIdentifier ||
      cleanIdentifier.length > (hasEmail ? 255 : 50)
    ) {
      return res.status(400).json({
        message: "Format identitas login tidak valid",
      });
    }

    if (
      hasEmail &&
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanIdentifier)
    ) {
      return res.status(400).json({
        message: "Format email tidak valid",
      });
    }

    const user = hasEmail
      ? await userModel.findUserByEmail(cleanIdentifier)
      : await userModel.findUserByUsername(cleanIdentifier);

    // Tetap jalankan bcrypt ketika akun tidak ditemukan.
    const comparisonHash =
      user?.password ?? DUMMY_PASSWORD_HASH;

    const isPasswordValid = await bcrypt.compare(
      password,
      comparisonHash,
    );

    if (!user || !isPasswordValid) {
      return res.status(401).json({
        message: "Username, email, atau password salah",
      });
    }

    // 5. Tingkatkan versi sesi setelah login berhasil
    if (requiresVerification(user)) {
      return res.status(403).json({
        code: "EMAIL_NOT_VERIFIED",
        message: "Silakan verifikasi email terlebih dahulu",
      });
    }

    const sessionVersion =
      await userModel.incrementSessionVersion(
        user.id,
        user.password,
        user.email,
        user.username,
      );

    if (sessionVersion === null) {
      return res.status(409).json({
        message: "Data akun berubah. Silakan login kembali.",
      });
    }

    // 6. Buat JWT dengan versi sesi terbaru
    const token = jwt.sign(
      {
        id: user.id,
        username: user.username,
        role: user.role,
        session_version: sessionVersion,
      },
      process.env.JWT_SECRET,
      {
        algorithm: "HS256",
        expiresIn: process.env.JWT_EXPIRES_IN || "1d",
      },
    );

    // 6. Mengirim token dan informasi pengguna
    res.status(200).json({
      message: "Login berhasil",
      token,
      user: {
        id: user.id,
        username: user.username,
        fullname: user.fullname,
        email: user.email,
        role: user.role,
        email_verified_at: user.email_verified_at,
        email_verification_required:
          user.email_verification_required,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getProfile = async (req, res, next) => {
  try {
    const user = await userModel.findUserById(req.user.id);

    if (!user) {
      return res.status(404).json({
        status: "fail",
        message: "Pengguna tidak ditemukan",
      });
    }

    res.status(200).json({
      status: "success",
      user,
    });
  } catch (error) {
    next(error);
  }
};

const updateProfile = async (req, res, next) => {
  try {
    const {
      username,
      email,
      fullname,
      currentPassword,
      cancelPendingEmail = false,
    } = req.body;

    if (fullname !== undefined && !isValidFullname(fullname)) {
      return res.status(400).json({
        status: "fail",
        message: "Nama lengkap wajib diisi, maksimal 100 karakter",
      });
    }

    const cleanFullname =
      fullname === undefined ? null : fullname.trim();

    if (
      typeof username !== "string" ||
      typeof email !== "string" ||
      !username.trim() ||
      !email.trim()
    ) {
      return res.status(400).json({
        status: "fail",
        message: "Username dan email wajib diisi",
      });
    }

    const cleanUsername = username.trim();
    const cleanEmail = email.trim().toLowerCase();

    if (
      cleanUsername.length < 3 ||
      cleanUsername.length > 50 ||
      cleanUsername.includes("@")
    ) {
      return res.status(400).json({
        status: "fail",
        message: "Username harus terdiri dari 3 sampai 50 karakter",
      });
    }

    if (!isValidEmail(cleanEmail)) {
      return res.status(400).json({
        status: "fail",
        message: "Format email tidak valid",
      });
    }

    const currentUser =
      await userModel.findUserById(req.user.id);

    if (!currentUser) {
      return res.status(404).json({
        message: "Pengguna tidak ditemukan",
      });
    }

    if (typeof cancelPendingEmail !== "boolean") {
      return res.status(400).json({
        message: "Format pembatalan email tidak valid",
      });
    }

    if (cancelPendingEmail) {
      if (
        currentUser.email.trim().toLowerCase() !== cleanEmail
      ) {
        return res.status(400).json({
          message:
            "Pembatalan harus menggunakan email akun saat ini",
        });
      }

      if (
        typeof currentPassword !== "string" ||
        !currentPassword
      ) {
        return res.status(400).json({
          code: "PASSWORD_CONFIRMATION_REQUIRED",
          message: "Konfirmasi password diperlukan",
        });
      }

      const account =
        await userModel.findUserWithPassword(req.user.id);

      if (
        !account ||
        !(await bcrypt.compare(
          currentPassword,
          account.password,
        ))
      ) {
        return res.status(401).json({
          message: "Password konfirmasi tidak benar",
        });
      }

      if (currentUser.pending_email) {
        const cancelled =
          await userModel.cancelPendingEmail({
            userId: req.user.id,
            passwordHash: account.password,
            sessionVersion: req.user.session_version,
            expectedPendingEmail:
              currentUser.pending_email,
          });

        if (!cancelled) {
          return res.status(409).json({
            message:
              "Data akun berubah. Silakan muat ulang profil.",
          });
        }
      }

      return res.status(200).json({
        status: "success",
        message: "Pengajuan email dibatalkan",
        user: await userModel.findUserById(req.user.id),
        requiresLogin: false,
      });
    }

    // Email baru disimpan sementara hingga terverifikasi.
    if (
      currentUser.email.trim().toLowerCase() !== cleanEmail
    ) {
      if (
        typeof currentPassword !== "string" ||
        !currentPassword
      ) {
        return res.status(400).json({
          code: "PASSWORD_CONFIRMATION_REQUIRED",
          message: "Konfirmasi password untuk mengganti email",
        });
      }

      const account =
        await userModel.findUserWithPassword(req.user.id);

      if (
        !account ||
        !(await bcrypt.compare(
          currentPassword,
          account.password,
        ))
      ) {
        return res.status(401).json({
          message: "Password konfirmasi tidak benar",
        });
      }

      const { token, tokenHash } =
        await createVerificationToken();

      getVerificationUrl(token);

      const existing =
        await userModel.findUserByEmail(cleanEmail);

      if (
        existing &&
        Number(existing.id) !== Number(req.user.id)
      ) {
        return res.status(409).json({
          code: "EMAIL_UNAVAILABLE",
          message: "Alamat email tidak dapat digunakan",
        });
      }

      const changed =
        await userModel.changeEmailForVerification({
          userId: req.user.id,
          username: cleanUsername,
          fullname: cleanFullname,
          previousEmail: currentUser.email,
          newEmail: cleanEmail,
          passwordHash: account.password,
          sessionVersion: req.user.session_version,
          tokenHash,
        });

      if (!changed) {
        return res.status(409).json({
          code: "EMAIL_CHANGE_NOT_AVAILABLE",
          message:
            "Tunggu minimal 60 detik atau muat ulang profil.",
        });
      }

      const emailSent = await deliverVerification(
        cleanEmail,
        token,
      );

      return res.status(200).json({
        status: "success",
        message: emailSent
          ? "Silakan verifikasi email baru."
          : "Pengajuan tersimpan. Silakan kirim ulang email.",
        pendingEmailVerification: true,
        emailSent,
        requiresLogin: false,
        user: await userModel.findUserById(req.user.id),
      });
    }

    const result = await userModel.updateUser(
      req.user.id,
      cleanUsername,
      currentUser.email,
      cleanFullname,
      req.user.session_version,
    );

    if (result.affectedRows !== 1) {
      return res.status(409).json({
        message: "Data akun berubah. Silakan login kembali.",
      });
    }

    const updatedUser = await userModel.findUserById(req.user.id);

    res.status(200).json({
      status: "success",
      message: "Profil berhasil diperbarui",
      user: updatedUser,
    });
  } catch (error) {
    next(error);
  }
};

const changePassword = async (req, res, next) => {
  try {
    const { oldPassword, newPassword } = req.body;

    // 1. Validasi input
    if (
      typeof oldPassword !== "string" ||
      typeof newPassword !== "string" ||
      !oldPassword ||
      !newPassword
    ) {
      return res.status(400).json({
        status: "fail",
        message: "Password lama dan password baru wajib diisi",
      });
    }

    // 2. Validasi panjang password baru
    if (
      newPassword.length < 8 ||
      Buffer.byteLength(newPassword, "utf8") > 72
    ) {
      return res.status(400).json({
        status: "fail",
        message: "Password baru minimal 8 karakter dan maksimal 72 bytes",
      });
    }

    // 3. Ambil data pengguna beserta hash password
    const user = await userModel.findUserWithPassword(req.user.id);

    if (!user) {
      return res.status(404).json({
        status: "fail",
        message: "Pengguna tidak ditemukan",
      });
    }

    // 4. Periksa password lama
    const isPasswordValid = await bcrypt.compare(oldPassword, user.password);

    if (!isPasswordValid) {
      return res.status(401).json({
        status: "fail",
        message: "Password lama tidak benar",
      });
    }

    // 5. Hash password baru
    const hashedPassword = await bcrypt.hash(newPassword, 12);

    // 6. Simpan password baru
    const result = await userModel.updatePassword(
      req.user.id,
      hashedPassword,
      user.password,
      req.user.session_version,
    );

    if (result.affectedRows !== 1) {
      return res.status(409).json({
        status: "fail",
        message:
          "Data akun berubah. Silakan login kembali.",
      });
    }

    res.status(200).json({
      status: "success",
      message: "Password berhasil diperbarui",
    });
  } catch (error) {
    next(error);
  }
};

const uploadProfileImage = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const file = req.file;

    if (!file) {
      return res.status(400).json({
        status: "fail",
        message: "Silakan pilih foto profil terlebih dahulu.",
      });
    }

    const avatarUrl = await avatarStorage.replaceAvatar(
      userId,
      file.buffer,
      file.mimetype,
    );

    return res.status(200).json({
      status: "success",
      message: "Foto profil berhasil diperbarui.",
      avatar_url: avatarUrl,
    });
  } catch (error) {
    next(error);
  }
};

const verifyEmail = async (req, res, next) => {
  try {
    const { token } = req.body ?? {};

    res.set("Cache-Control", "no-store");

    if (!isValidToken(token)) {
      return res.status(400).json({
        code: "INVALID_VERIFICATION_TOKEN",
        message: "Token verifikasi tidak valid atau kedaluwarsa",
      });
    }

    let verified;

    try {
      verified = await userModel.verifyEmailToken(
        hashToken(token),
      );
    } catch (error) {
      if (
        error.code === "ER_DUP_ENTRY" ||
        error.errno === 1062
      ) {
        return res.status(409).json({
          code: "EMAIL_UNAVAILABLE",
          message: "Alamat email tidak dapat digunakan",
        });
      }

      throw error;
    }

    if (!verified) {
      return res.status(400).json({
        code: "INVALID_VERIFICATION_TOKEN",
        message: "Token verifikasi tidak valid atau kedaluwarsa",
      });
    }

    return res.status(200).json({
      status: "success",
      message: "Email berhasil diverifikasi. Silakan login.",
    });
  } catch (error) {
    next(error);
  }
};

const resendVerification = async (req, res, next) => {
  try {
    const { email, password } = req.body ?? {};

    res.set("Cache-Control", "no-store");

    if (
      typeof email !== "string" ||
      !isValidEmail(email.trim().toLowerCase()) ||
      typeof password !== "string" ||
      !password ||
      Buffer.byteLength(password, "utf8") > 72
    ) {
      return res.status(400).json({
        message: "Email dan password wajib diisi dengan benar",
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    scheduleBackgroundTask(
      "resend-verification",
      async () => {
        const user =
          await userModel.findUserByEmail(cleanEmail);

        if (!user) return;

        const passwordValid = await bcrypt.compare(
          password,
          user.password,
        );

        if (
          !passwordValid ||
          !requiresVerification(user)
        ) {
          return;
        }

        const { token, tokenHash } =
          await createVerificationToken();

        getVerificationUrl(token);

        const rotated =
          await userModel.rotateEmailVerificationToken(
            user.id,
            user.email,
            tokenHash,
          );

        if (!rotated) return;

        await deliverVerification(user.email, token);
      },
    );

    return res.status(200).json({
      status: "success",
      message:
        "Jika data akun sesuai dan verifikasi diperlukan, email akan dikirim.",
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  verifyEmail,
  resendVerification,
  register,
  login,
  getProfile,
  updateProfile,
  changePassword,
  uploadProfileImage,
};
