const AppError = require("../utils/AppError");

const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return next(
        new AppError("Autentikasi diperlukan", 401),
      );
    }

    if (!roles.includes(req.user.role)) {
      return next(
        new AppError(
          "Kamu tidak memiliki izin untuk melakukan tindakan ini",
          403,
        ),
      );
    }

    next();
  };
};

module.exports = restrictTo;
