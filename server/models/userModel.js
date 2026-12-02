const db = require("../db");

const createUser = async (
  username,
  email,
  password,
  fullname,
  tokenHash,
) => {
  if (!/^[0-9a-f]{64}$/.test(tokenHash ?? "")) {
    throw new Error("Invalid verification token hash");
  }

  const [result] = await db.execute(
    `INSERT INTO users (
       username,
       email,
       password,
       fullname,
       email_verification_required,
       email_verified_at,
       email_verification_token_hash,
       email_verification_expires_at
     )
     VALUES (?, ?, ?, ?, 1, NULL, ?,
       DATE_ADD(UTC_TIMESTAMP(), INTERVAL 24 HOUR))`,
    [username, email, password, fullname, tokenHash],
  );

  return result;
};

const findUserByUsername = async (username) => {
  const [rows] = await db.execute("SELECT * FROM users WHERE username = ?", [
    username,
  ]);

  return rows[0];
};

const findUserByEmail = async (email) => {
  const [rows] = await db.execute(
    "SELECT * FROM users WHERE email = ?",
    [email],
  );

  return rows[0];
};

const findUserById = async (id) => {
  const [rows] = await db.execute(
    `SELECT id, username, fullname, email, avatar_url, role,
            created_at, email_verified_at,
            email_verification_required, pending_email
     FROM users
     WHERE id = ?`,
    [id],
  );

  return rows[0];
};

const findUserWithPassword = async (id) => {
  const [rows] = await db.execute(
    `SELECT id, password
     FROM users
     WHERE id = ?`,
    [id],
  );

  return rows[0];
};

const updateUser = async (
  id,
  username,
  email,
  fullname = null,
  sessionVersion,
) => {
  const [result] = await db.execute(
    `UPDATE users
     SET username = ?,
         fullname = COALESCE(?, fullname)
     WHERE id = ?
       AND email = ?
       AND session_version = ?
       AND (
         email_verification_required = 0
         OR email_verified_at IS NOT NULL
       )`,
    [username, fullname, id, email, sessionVersion],
  );

  return result;
};

const updatePassword = async (
  id,
  hashedPassword,
  expectedPasswordHash,
  sessionVersion,
) => {
  const [result] = await db.execute(
    `UPDATE users
     SET password = ?,
         password_reset_token_hash = NULL,
         password_reset_expires_at = NULL,
         email_verification_token_hash =
           CASE WHEN pending_email IS NOT NULL
                THEN NULL
                ELSE email_verification_token_hash
           END,
         email_verification_expires_at =
           CASE WHEN pending_email IS NOT NULL
                THEN NULL
                ELSE email_verification_expires_at
           END,
         pending_email = NULL
     WHERE id = ?
       AND BINARY password = BINARY ?
       AND session_version = ?
       AND (
         email_verification_required = 0
         OR email_verified_at IS NOT NULL
       )`,
    [
      hashedPassword,
      id,
      expectedPasswordHash,
      sessionVersion,
    ],
  );

  return result;
};

// UPDATE AVATAR URL
const updateAvatarUrl = async (id, avatarUrl) => {
  const [result] = await db.execute(
    `UPDATE users
     SET avatar_url = ?
     WHERE id = ?`,
    [avatarUrl, id],
  );

  return result;
};

// Ganti avatar hanya jika referensi sebelumnya belum berubah.
const compareAndSwapAvatarUrl = async (id, previousUrl, newUrl) => {
  const [result] = await db.execute(
    `UPDATE users
     SET avatar_url = ?
     WHERE id = ?
       AND (BINARY avatar_url <=> BINARY ?)`,
    [newUrl, id, previousUrl],
  );

  return result.affectedRows === 1;
};

const isAvatarUrlReferenced = async (avatarUrl) => {
  const [rows] = await db.execute(
    `SELECT 1
     FROM users
     WHERE BINARY avatar_url = BINARY ?
     LIMIT 1`,
    [avatarUrl],
  );

  return rows.length > 0;
};

const incrementSessionVersion = async (
  userId,
  expectedPasswordHash,
  expectedEmail,
  expectedUsername,
) => {
  const connection = await db.getConnection();

  try {
    await connection.beginTransaction();

    const [result] = await connection.execute(
      `UPDATE users
       SET session_version = session_version + 1,
           last_login_at = CURRENT_TIMESTAMP
       WHERE id = ?
         AND BINARY password = BINARY ?
         AND BINARY email = BINARY ?
         AND BINARY username = BINARY ?
         AND (
           email_verification_required = 0
           OR email_verified_at IS NOT NULL
         )`,
      [
        userId,
        expectedPasswordHash,
        expectedEmail,
        expectedUsername,
      ],
    );

    if (result.affectedRows !== 1) {
      await connection.rollback();
      return null;
    }

    const [rows] = await connection.execute(
      `SELECT session_version
       FROM users
       WHERE id = ?`,
      [userId],
    );

    await connection.commit();

    return rows[0].session_version;
  } catch (error) {
    await connection.rollback();
    throw error;
  } finally {
    connection.release();
  }
};

// Token dikonsumsi secara atomik dan hanya sekali.
const verifyEmailToken = async (tokenHash) => {
  const [result] = await db.execute(
    `UPDATE users
     SET session_version = session_version +
           CASE WHEN pending_email IS NOT NULL
                THEN 1 ELSE 0 END,
         password_reset_token_hash =
           CASE WHEN pending_email IS NOT NULL
                THEN NULL
                ELSE password_reset_token_hash
           END,
         password_reset_expires_at =
           CASE WHEN pending_email IS NOT NULL
                THEN NULL
                ELSE password_reset_expires_at
           END,
         email = COALESCE(pending_email, email),
         email_verification_required = 1,
         email_verified_at = UTC_TIMESTAMP(),
         email_verification_token_hash = NULL,
         email_verification_expires_at = NULL,
         pending_email = NULL
     WHERE BINARY email_verification_token_hash = BINARY ?
       AND email_verification_expires_at > UTC_TIMESTAMP()
       AND (
         pending_email IS NOT NULL
         OR (
           email_verification_required = 1
           AND email_verified_at IS NULL
         )
       )`,
    [tokenHash],
  );

  return result.affectedRows === 1;
};

// Rotasi token dan cooldown resend 60 detik per akun.
const rotateEmailVerificationToken = async (
  userId,
  email,
  tokenHash,
) => {
  const [result] = await db.execute(
    `UPDATE users
     SET email_verification_token_hash = ?,
         email_verification_expires_at =
           DATE_ADD(UTC_TIMESTAMP(), INTERVAL 24 HOUR)
     WHERE id = ?
       AND email = ?
       AND email_verification_required = 1
       AND email_verified_at IS NULL
       AND pending_email IS NULL
       AND (
         email_verification_expires_at IS NULL
         OR email_verification_expires_at <=
           DATE_ADD(
             UTC_TIMESTAMP(),
             INTERVAL 86340 SECOND
           )
       )`,
    [tokenHash, userId, email],
  );

  return result.affectedRows === 1;
};

// Ajukan email baru tanpa mengubah email resmi atau sesi.
const changeEmailForVerification = async ({
  userId,
  username,
  fullname,
  previousEmail,
  newEmail,
  passwordHash,
  sessionVersion,
  tokenHash,
}) => {
  const [result] = await db.execute(
    `UPDATE users
     SET username = ?,
         fullname = COALESCE(?, fullname),
         pending_email = ?,
         email_verification_token_hash = ?,
         email_verification_expires_at =
           DATE_ADD(UTC_TIMESTAMP(), INTERVAL 24 HOUR)
     WHERE id = ?
       AND BINARY email = BINARY ?
       AND email <> ?
       AND BINARY password = BINARY ?
       AND session_version = ?
       AND (
         email_verification_required = 0
         OR email_verified_at IS NOT NULL
       )
       AND (
         pending_email IS NULL
         OR pending_email <> ?
         OR email_verification_expires_at IS NULL
         OR email_verification_expires_at <=
           DATE_ADD(
             UTC_TIMESTAMP(),
             INTERVAL 86340 SECOND
           )
       )`,
    [
      username,
      fullname,
      newEmail,
      tokenHash,
      userId,
      previousEmail,
      newEmail,
      passwordHash,
      sessionVersion,
      newEmail,
    ],
  );

  return result.affectedRows === 1;
};

// Pembatalan pengajuan tidak mengubah email resmi.
const cancelPendingEmail = async ({
  userId,
  passwordHash,
  sessionVersion,
  expectedPendingEmail,
}) => {
  const [result] = await db.execute(
    `UPDATE users
     SET pending_email = NULL,
         email_verification_token_hash = NULL,
         email_verification_expires_at = NULL
     WHERE id = ?
       AND BINARY pending_email = BINARY ?
       AND BINARY password = BINARY ?
       AND session_version = ?
       AND (
         email_verification_required = 0
         OR email_verified_at IS NOT NULL
       )`,
    [
      userId,
      expectedPendingEmail,
      passwordHash,
      sessionVersion,
    ],
  );

  return result.affectedRows === 1;
};

// Simpan token reset dengan masa berlaku 15 menit.
const storePasswordResetToken = async ({
  userId,
  email,
  passwordHash,
  tokenHash,
}) => {
  if (!/^[0-9a-f]{64}$/.test(tokenHash ?? "")) {
    throw new Error("Invalid password reset token hash");
  }

  const [result] = await db.execute(
    `UPDATE users
     SET password_reset_token_hash = ?,
         password_reset_expires_at =
           DATE_ADD(UTC_TIMESTAMP(), INTERVAL 15 MINUTE)
     WHERE id = ?
       AND BINARY email = BINARY ?
       AND BINARY password = BINARY ?
       AND (
         email_verification_required = 0
         OR email_verified_at IS NOT NULL
       )
       AND (
         password_reset_expires_at IS NULL
         OR password_reset_expires_at <=
           DATE_ADD(
             UTC_TIMESTAMP(),
             INTERVAL 840 SECOND
           )
       )`,
    [
      tokenHash,
      userId,
      email,
      passwordHash,
    ],
  );

  return result.affectedRows === 1;
};

// Pemeriksaan awal sebelum melakukan bcrypt.
const isPasswordResetTokenActive = async (tokenHash) => {
  const [rows] = await db.execute(
    `SELECT id
     FROM users
     WHERE BINARY password_reset_token_hash = BINARY ?
       AND password_reset_expires_at > UTC_TIMESTAMP()
       AND (
         email_verification_required = 0
         OR email_verified_at IS NOT NULL
       )
     LIMIT 1`,
    [tokenHash],
  );

  return rows.length === 1;
};

// Konsumsi token dan reset password secara atomik.
// Pemeriksaan token diulang dalam UPDATE untuk
// mencegah race condition dan token replay.
const consumePasswordResetToken = async (
  tokenHash,
  newPasswordHash,
) => {
  if (!/^[0-9a-f]{64}$/.test(tokenHash ?? "")) {
    throw new Error("Invalid password reset token hash");
  }

  const [result] = await db.execute(
    `UPDATE users
     SET password = ?,
         session_version = session_version + 1,

         password_reset_token_hash = NULL,
         password_reset_expires_at = NULL,

         email_verification_token_hash =
           CASE WHEN pending_email IS NOT NULL
                THEN NULL
                ELSE email_verification_token_hash
           END,

         email_verification_expires_at =
           CASE WHEN pending_email IS NOT NULL
                THEN NULL
                ELSE email_verification_expires_at
           END,

         pending_email = NULL

     WHERE BINARY password_reset_token_hash = BINARY ?
       AND password_reset_expires_at > UTC_TIMESTAMP()
       AND (
         email_verification_required = 0
         OR email_verified_at IS NOT NULL
       )`,
    [
      newPasswordHash,
      tokenHash,
    ],
  );

  return result.affectedRows === 1;
};

module.exports = {
  storePasswordResetToken,
  isPasswordResetTokenActive,
  consumePasswordResetToken,
  cancelPendingEmail,
  verifyEmailToken,
  rotateEmailVerificationToken,
  changeEmailForVerification,
  createUser,
  findUserByUsername,
  findUserByEmail,
  findUserById,
  findUserWithPassword,
  updateUser,
  updatePassword,
  updateAvatarUrl,
  compareAndSwapAvatarUrl,
  isAvatarUrlReferenced,
  incrementSessionVersion,
};
