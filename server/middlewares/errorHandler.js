const AppError = require("../utils/AppError");

const errorHandler = (err, req, res, next) => {
  if (res.headersSent) {
    return next(err);
  }

  res.set("Cache-Control", "no-store");

  // Username atau email sudah digunakan.
  if (err.code === "ER_DUP_ENTRY") {
    return res.status(409).json({
      status: "error",
      message: "Username atau email sudah digunakan.",
    });
  }

  // Pertahankan kontrak Premium Protection.
  if (
    err.code === "PREMIUM_REQUIRED" &&
    Number(err.statusCode) === 403
  ) {
    return res.status(403).json({
      status: "fail",
      code: "PREMIUM_REQUIRED",
      message: "Konten ini khusus pengguna premium",
    });
  }

  // JSON request tidak valid.
  if (err.type === "entity.parse.failed") {
    return res.status(400).json({
      status: "error",
      message: "Format JSON tidak valid",
    });
  }

  // Request body terlalu besar.
  if (err.type === "entity.too.large") {
    return res.status(413).json({
      status: "error",
      message: "Ukuran request terlalu besar",
    });
  }

  const candidate = Number(
    err.statusCode ?? err.status ?? 500
  );

  const statusCode =
    Number.isInteger(candidate) &&
    candidate >= 400 &&
    candidate <= 599
      ? candidate
      : 500;

  // Jangan mencetak raw error, SQL, stack,
  // request body, header, atau credential.
  if (statusCode >= 500) {
    console.error(
      `[ErrorHandler] Request failed | HTTP ${statusCode}`
    );
  }

  const safeMessages = {
    400: "Permintaan tidak valid",
    401: "Autentikasi diperlukan",
    403: "Akses tidak diizinkan",
    404: "Data tidak ditemukan",
    409: "Terjadi konflik data",
    413: "Ukuran request terlalu besar",
    415: "Format media tidak didukung",
    422: "Data tidak valid",
    429: "Terlalu banyak permintaan",
  };

  // Hanya error aplikasi yang disengaja
  // boleh menggunakan pesan aslinya.
  let message;

  if (statusCode >= 500) {
    message = "Terjadi kesalahan pada server";
  } else if (err instanceof AppError) {
    message = err.message;
  } else if (
    statusCode === 403 &&
    err.message === "Origin tidak diizinkan oleh CORS"
  ) {
    message = "Origin tidak diizinkan oleh CORS";
  } else {
    message =
      safeMessages[statusCode] ||
      "Permintaan tidak dapat diproses";
  }

  return res.status(statusCode).json({
    status: statusCode >= 500
      ? "error"
      : err instanceof AppError && err.status === "fail"
        ? "fail"
        : "error",
    message,
  });
};

module.exports = errorHandler;
