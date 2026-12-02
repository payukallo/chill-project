const { createHash } = require("node:crypto");
const { sendEmail } = require("./emailService");

const TOKEN_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function hashToken(token) {
  return createHash("sha256").update(token.toLowerCase(), "utf8").digest("hex");
}

function isValidToken(token) {
  return typeof token === "string" && TOKEN_PATTERN.test(token);
}

async function createVerificationToken() {
  const { v4: uuidv4 } = await import("uuid");

  const token = uuidv4();

  return {
    token,
    tokenHash: hashToken(token),
  };
}

function getVerificationUrl(token) {
  if (!isValidToken(token)) {
    throw new Error("Invalid verification token");
  }

  const configuredOrigin = process.env.EMAIL_VERIFICATION_ORIGIN;

  if (!configuredOrigin) {
    throw new Error("Missing verification origin");
  }

  const origin = new URL(configuredOrigin);

  const isLocal =
    origin.hostname === "localhost" || origin.hostname === "127.0.0.1";

  if (
    (origin.protocol !== "https:" &&
      !(isLocal && origin.protocol === "http:")) ||
    origin.username ||
    origin.password ||
    origin.pathname !== "/" ||
    origin.search ||
    origin.hash
  ) {
    throw new Error("Invalid verification origin");
  }

  const url = new URL("/verify-email", origin.origin);

  url.hash = new URLSearchParams({ token }).toString();

  return url.toString();
}

function escapeHtml(value) {
  return String(value).replace(
    /[&<>"']/g,
    (char) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;",
      })[char],
  );
}

async function sendVerificationEmail(email, token) {
  const url = getVerificationUrl(token);
  const safeUrl = escapeHtml(url);

  const result = await sendEmail({
    to: email,
    subject: "Chill Project - Verifikasi Email",
    text: [
      "Selamat datang di Chill!",
      "",
      "Verifikasi alamat email melalui link berikut:",
      url,
      "",
      "Link berlaku selama 24 jam dan hanya dapat digunakan sekali.",
      "Abaikan email ini jika kamu tidak meminta verifikasi.",
    ].join("\n"),

    html: `
      <div style="background:#181a1c;color:#ffffff;padding:32px;font-family:Arial,sans-serif;border-radius:12px;max-width:560px;margin:auto">
        <h1 style="margin-bottom:32px">CHILL</h1>

        <h2>Verifikasi Email</h2>

        <p>Verifikasi alamat email untuk mengaktifkan akses akun Chill kamu.</p>

        <a href="${safeUrl}"
          style="display:inline-block;background:#3254ff;color:#ffffff;padding:14px 24px;border-radius:24px;text-decoration:none;font-weight:bold;margin:20px 0">
          Verifikasi Email
        </a>

        <p style="color:#c1c2c4;font-size:14px">
          Link berlaku selama 24 jam dan hanya dapat digunakan sekali.
        </p>

        <p style="color:#c1c2c4;font-size:14px">
          Abaikan email ini jika kamu tidak meminta verifikasi.
        </p>

        <hr style="border-color:#414449">

        <small>Chill Project</small>
      </div>
    `,
  });

  if (result.accepted?.length !== 1 || result.rejected?.length !== 0) {
    throw new Error("Verification email not accepted");
  }

  return true;
}

module.exports = {
  createVerificationToken,
  hashToken,
  isValidToken,
  getVerificationUrl,
  sendVerificationEmail,
};
