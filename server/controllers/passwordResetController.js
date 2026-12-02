const bcrypt = require("bcrypt");

const {
  scheduleBackgroundTask,
} = require("../utils/backgroundTask");
const userModel = require("../models/userModel");

const {
  createResetToken,
  hashResetToken,
  isValidResetToken,
  getResetPasswordUrl,
  sendPasswordResetEmail,
} = require("../services/passwordResetService");

const isValidEmail = (email) =>
  typeof email === "string" &&
  email.length <= 255 &&
  /^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9-]+(?:\.[a-z0-9-]+)+$/i
    .test(email);

const isValidPassword = (password) =>
  typeof password === "string" &&
  password.length >= 8 &&
  Buffer.byteLength(password, "utf8") <= 72 &&
  /[A-Z]/.test(password) &&
  /[a-z]/.test(password) &&
  /[0-9]/.test(password) &&
  /[^A-Za-z0-9\s]/.test(password);

const forgotPassword = async (req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");

    const { email } = req.body ?? {};

    if (
      typeof email !== "string" ||
      !isValidEmail(email.trim().toLowerCase())
    ) {
      return res.status(400).json({
        message: "Format email tidak valid",
      });
    }

    const cleanEmail = email.trim().toLowerCase();

    const genericResponse = () =>
      res.status(200).json({
        status: "success",
        message:
          "Jika email terdaftar dan memenuhi syarat, link reset kata sandi akan dikirim.",
      });

    scheduleBackgroundTask(
      "forgot-password",
      async () => {
        const user =
          await userModel.findUserByEmail(cleanEmail);

        if (!user) return;

        if (
          Number(user.email_verification_required) === 1 &&
          !user.email_verified_at
        ) {
          return;
        }

        const { token, tokenHash } =
          await createResetToken();

        getResetPasswordUrl(token);

        const stored =
          await userModel.storePasswordResetToken({
            userId: user.id,
            email: user.email,
            passwordHash: user.password,
            tokenHash,
          });

        if (!stored) return;

        await sendPasswordResetEmail(
          user.email,
          token,
        );
      },
    );

    return genericResponse();

  } catch (error) {
    next(error);
  }
};

const resetPassword = async (req, res, next) => {
  try {
    res.set("Cache-Control", "no-store");

    const { token, newPassword } = req.body ?? {};

    const invalidToken = () =>
      res.status(400).json({
        code: "INVALID_RESET_TOKEN",
        message:
          "Link reset kata sandi tidak valid atau kedaluwarsa",
      });

    if (!isValidResetToken(token)) {
      return invalidToken();
    }

    if (!isValidPassword(newPassword)) {
      return res.status(400).json({
        code: "INVALID_NEW_PASSWORD",
        message:
          "Kata sandi minimal 8 karakter, maksimal 72 bytes, serta mengandung huruf besar, huruf kecil, angka, dan simbol",
      });
    }

    const tokenHash = hashResetToken(token);

    const active =
      await userModel.isPasswordResetTokenActive(
        tokenHash,
      );

    if (!active) {
      return invalidToken();
    }

    const passwordHash = await bcrypt.hash(
      newPassword,
      12,
    );

    // Token diperiksa kembali dan dikonsumsi
    // secara atomik di database.
    const reset =
      await userModel.consumePasswordResetToken(
        tokenHash,
        passwordHash,
      );

    if (!reset) {
      return invalidToken();
    }

    return res.status(200).json({
      status: "success",
      message:
        "Kata sandi berhasil direset. Silakan login kembali.",
    });

  } catch (error) {
    next(error);
  }
};

module.exports = {
  forgotPassword,
  resetPassword,
};
