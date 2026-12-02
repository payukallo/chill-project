const express = require("express");
const router = express.Router();
const restrictTo = require("../middlewares/roleMiddleware");
const protect = require("../middlewares/authMiddleware");
const uploadAvatar = require("../middlewares/uploadAvatar");
const {
  loginLimiter,
  registerLimiter,
  verifyEmailLimiter,
  resendVerificationLimiter,
  changeEmailLimiter,
  forgotPasswordLimiter,
  resetPasswordLimiter,
  loginIdentityLimiter,
  forgotEmailLimiter,
  resendEmailLimiter,
  changeEmailAccountLimiter,
  changePasswordAccountLimiter,
} = require("../middlewares/authRateLimiter");

const {
  forgotPassword,
  resetPassword,
} = require("../controllers/passwordResetController");

const {
  register,
  login,
  getProfile,
  updateProfile,
  changePassword,
  uploadProfileImage,
  verifyEmail,
  resendVerification,
} = require("../controllers/userController");

router.post("/register", registerLimiter, register);
router.post(
  "/login",
  loginLimiter,
  loginIdentityLimiter,
  login,
);

router.post(
  "/forgot-password",
  forgotPasswordLimiter,
  forgotEmailLimiter,
  forgotPassword,
);

router.post(
  "/reset-password",
  resetPasswordLimiter,
  resetPassword,
);

router.post(
  "/verify-email",
  verifyEmailLimiter,
  verifyEmail,
);

router.post(
  "/resend-verification",
  resendVerificationLimiter,
  resendEmailLimiter,
  resendVerification,
);

router.get("/profile", protect, getProfile);
router.patch(
  "/profile",
  protect,
  (req, res, next) => {
    if (req.body?.currentPassword !== undefined) {
      return changeEmailLimiter(
        req,
        res,
        () => changeEmailAccountLimiter(req, res, next),
      );
    }
    return next();
  },
  updateProfile,
);
router.patch(
  "/change-password",
  protect,
  changePasswordAccountLimiter,
  changePassword,
);

// Upload foto profil
router.patch("/profile/avatar", protect, uploadAvatar, uploadProfileImage);

router.get("/admin-test", protect, restrictTo("admin"), (req, res) => {
  res.status(200).json({
    message: "Selamat datang, Admin!",
    user: req.user,
  });
});

module.exports = router;
