const { createHash } = require("node:crypto");
const { sendEmail } = require("./emailService");

const RESET_TOKEN_TTL_SECONDS = 15 * 60;
const RESET_COOLDOWN_SECONDS = 60;

const TOKEN_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function isValidResetToken(token) {
  return (
    typeof token === "string" &&
    token.length === 36 &&
    TOKEN_PATTERN.test(token)
  );
}

function hashResetToken(token) {
  if (!isValidResetToken(token)) {
    throw new Error("Invalid password reset token");
  }

  return createHash("sha256")
    .update(
      `chill:password-reset:v1:${token.toLowerCase()}`,
      "utf8",
    )
    .digest("hex");
}

async function createResetToken() {
  const { v4: uuidv4 } = await import("uuid");

  const token = uuidv4();

  return {
    token,
    tokenHash: hashResetToken(token),
  };
}

function getResetPasswordUrl(token) {
  if (!isValidResetToken(token)) {
    throw new Error("Invalid password reset token");
  }

  const configuredOrigin =
    process.env.EMAIL_VERIFICATION_ORIGIN;

  if (!configuredOrigin) {
    throw new Error("Missing password reset origin");
  }

  const origin = new URL(configuredOrigin);

  const isLocal =
    origin.hostname === "localhost" ||
    origin.hostname === "127.0.0.1";

  if (
    (
      origin.protocol !== "https:" &&
      !(isLocal && origin.protocol === "http:")
    ) ||
    origin.username ||
    origin.password ||
    origin.pathname !== "/" ||
    origin.search ||
    origin.hash
  ) {
    throw new Error("Invalid password reset origin");
  }

  const url = new URL(
    "/reset-password",
    origin.origin,
  );

  url.hash = new URLSearchParams({
    token,
  }).toString();

  return url.toString();
}

function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    })[char],
  );
}

async function sendPasswordResetEmail(email, token) {
  const url = getResetPasswordUrl(token);
  const safeUrl = escapeHtml(url);

  const result = await sendEmail({
    to: email,

    subject: "Chill Project - Reset Kata Sandi",

    text: [
      "Reset Kata Sandi Chill",
      "",
      "Kami menerima permintaan reset kata sandi.",
      "",
      "Gunakan link berikut untuk membuat kata sandi baru:",
      url,
      "",
      "Link berlaku selama 15 menit dan hanya dapat digunakan sekali.",
      "",
      "Jika kamu tidak meminta reset kata sandi, abaikan email ini.",
      "Kata sandi tidak berubah sampai reset berhasil.",
    ].join("\n"),

    html: `
      <div style="
        background:#181a1c;
        color:#ffffff;
        padding:32px;
        font-family:Arial,sans-serif;
        border-radius:12px;
        max-width:560px;
        margin:auto
      ">
        <h1 style="margin-bottom:32px">CHILL</h1>

        <h2>Reset Kata Sandi</h2>

        <p>
          Kami menerima permintaan reset kata sandi
          untuk akun Chill kamu.
        </p>

        <p>
          Klik tombol berikut untuk membuat
          kata sandi baru.
        </p>

        <a
          href="${safeUrl}"
          style="
            display:inline-block;
            background:#3254ff;
            color:#ffffff;
            padding:14px 24px;
            border-radius:24px;
            text-decoration:none;
            font-weight:bold;
            margin:20px 0
          "
        >
          Reset Kata Sandi
        </a>

        <p style="color:#c1c2c4;font-size:14px">
          Link berlaku selama 15 menit
          dan hanya dapat digunakan sekali.
        </p>

        <p style="color:#c1c2c4;font-size:14px">
          Jika kamu tidak meminta reset kata sandi,
          abaikan email ini.
          Kata sandi tidak berubah sampai reset berhasil.
        </p>

        <hr style="border-color:#414449">

        <small>Chill Project</small>
      </div>
    `,
  });

  if (
    result.accepted?.length !== 1 ||
    result.rejected?.length !== 0
  ) {
    throw new Error("Password reset email not accepted");
  }

  return true;
}

module.exports = {
  RESET_TOKEN_TTL_SECONDS,
  RESET_COOLDOWN_SECONDS,
  isValidResetToken,
  hashResetToken,
  createResetToken,
  getResetPasswordUrl,
  sendPasswordResetEmail,
};
