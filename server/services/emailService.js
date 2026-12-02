const nodemailer = require("nodemailer");

let transporter;

function getTransporter() {
  if (transporter) return transporter;

  const required = [
    "SMTP_HOST",
    "SMTP_PORT",
    "SMTP_SECURE",
    "SMTP_USER",
    "SMTP_PASS",
    "SMTP_FROM_EMAIL",
    "SMTP_FROM_NAME",
  ];

  for (const name of required) {
    if (!process.env[name]?.trim()) {
      throw new Error(`Missing SMTP configuration: ${name}`);
    }
  }

  transporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT),
    secure: process.env.SMTP_SECURE === "true",
    requireTLS: true,

    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },

    tls: {
      minVersion: "TLSv1.2",
      rejectUnauthorized: true,
    },

    connectionTimeout: 10000,
    greetingTimeout: 10000,
    socketTimeout: 20000,

    disableFileAccess: true,
    disableUrlAccess: true,
    logger: false,
    debug: false,
  });

  return transporter;
}

async function verifyConnection() {
  return getTransporter().verify();
}

async function sendEmail({ to, subject, text, html }) {
  return getTransporter().sendMail({
    from: {
      name: process.env.SMTP_FROM_NAME,
      address: process.env.SMTP_FROM_EMAIL,
    },
    to,
    subject,
    text,
    html,
  });
}

module.exports = {
  verifyConnection,
  sendEmail,
};
