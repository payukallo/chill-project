const { getClientIp } = require("../utils/clientIp");
const { createHmac } = require("node:crypto");
const { Redis } = require("@upstash/redis");
const { Ratelimit } = require("@upstash/ratelimit");

// Redis menggunakan kredensial dari environment variables.
const redis = Redis.fromEnv();

const loginLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, "15 m"),
  prefix: "chill:ratelimit:login",
});

const registerLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "1 h"),
  prefix: "chill:ratelimit:register",
});

const verifyEmailLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(20, "15 m"),
  prefix: "chill:ratelimit:verify-email",
});

const resendVerificationLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "1 h"),
  prefix: "chill:ratelimit:resend-verification",
});

const changeEmailLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "1 h"),
  prefix: "chill:ratelimit:change-email",
});

const forgotPasswordLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "1 h"),
  prefix: "chill:ratelimit:forgot-password",
});

const resetPasswordLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, "15 m"),
  prefix: "chill:ratelimit:reset-password",
});

const loginIdentityLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(10, "15 m"),
  prefix: "chill:ratelimit:login-identity",
});

const forgotEmailLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "1 h"),
  prefix: "chill:ratelimit:forgot-email",
});

const resendEmailLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "1 h"),
  prefix: "chill:ratelimit:resend-email",
});

const changeEmailAccountLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "1 h"),
  prefix: "chill:ratelimit:change-email-account",
});

const changePasswordAccountLimiter = new Ratelimit({
  redis,
  limiter: Ratelimit.slidingWindow(5, "15 m"),
  prefix: "chill:ratelimit:change-password-account",
});

function hashIdentity(identity) {
  if (!process.env.JWT_SECRET) {
    throw new Error("Rate limit secret unavailable");
  }

  return createHmac(
    "sha256",
    process.env.JWT_SECRET,
  )
    .update(`chill:ratelimit:v1:${identity}`)
    .digest("hex");
}

function normalizeEmail(value) {
  if (typeof value !== "string") return null;

  const email = value.trim().toLowerCase();

  if (
    !email ||
    email.length > 255 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
  ) {
    return null;
  }

  return email;
}

function getEmailIdentity(req) {
  const email = normalizeEmail(req.body?.email);

  return email
    ? hashIdentity(`email:${email}`)
    : null;
}

function getLoginIdentity(req) {
  const { username, email } = req.body ?? {};

  const hasUsername = username !== undefined;
  const hasEmail = email !== undefined;

  if (hasUsername === hasEmail) return null;

  if (hasEmail) {
    return getEmailIdentity(req);
  }

  if (typeof username !== "string") return null;

  const normalized = username.trim().toLowerCase();

  if (!normalized || normalized.length > 50) {
    return null;
  }

  return hashIdentity(`username:${normalized}`);
}

function getAccountIdentity(req) {
  const id = req.user?.id;

  if (!Number.isSafeInteger(id) || id <= 0) {
    return null;
  }

  return hashIdentity(`account:${id}`);
}

const createRateLimitMiddleware = (
  limiter,
  getIdentifier = getClientIp,
  skipInvalidIdentity = false,
) => {
  return async (req, res, next) => {
    try {
      res.set("Cache-Control", "no-store");

      const identifier = getIdentifier(req);

      if (!identifier && skipInvalidIdentity) {
        // Input invalid tetap ditangani controller.
        // IP rate limiter sudah dijalankan sebelumnya.
        return next();
      }

      if (!identifier) {
        return res.status(400).json({
          message: "Identitas pembatasan request tidak tersedia",
        });
      }

      const result = await limiter.limit(identifier);

      // Upstash dapat mengizinkan request ketika timeout.
      // Endpoint autentikasi harus tetap fail-closed.
      if (result.reason === "timeout") {
        console.error("[RateLimiter] Service timeout");

        res.set("Cache-Control", "no-store");

        return res.status(503).json({
          message:
            "Layanan autentikasi sementara tidak tersedia",
        });
      }

      if (!result.success) {
        res.set(
          "Retry-After",
          String(Math.max(1, Math.ceil((result.reset - Date.now()) / 1000))),
        );

        return res.status(429).json({
          message: "Terlalu banyak percobaan. Silakan coba lagi nanti.",
        });
      }

      next();
    } catch {
      console.error("[RateLimiter] Service unavailable");
      return res.status(503).json({
        message: "Layanan autentikasi sementara tidak tersedia",
      });
    }
  };
};

module.exports = {
  loginIdentityLimiter:
    createRateLimitMiddleware(
      loginIdentityLimiter,
      getLoginIdentity,
      true,
    ),

  forgotEmailLimiter:
    createRateLimitMiddleware(
      forgotEmailLimiter,
      getEmailIdentity,
      true,
    ),

  resendEmailLimiter:
    createRateLimitMiddleware(
      resendEmailLimiter,
      getEmailIdentity,
      true,
    ),

  changeEmailAccountLimiter:
    createRateLimitMiddleware(
      changeEmailAccountLimiter,
      getAccountIdentity,
    ),

  changePasswordAccountLimiter:
    createRateLimitMiddleware(
      changePasswordAccountLimiter,
      getAccountIdentity,
    ),
  forgotPasswordLimiter:
    createRateLimitMiddleware(forgotPasswordLimiter),
  resetPasswordLimiter:
    createRateLimitMiddleware(resetPasswordLimiter),
  verifyEmailLimiter:
    createRateLimitMiddleware(verifyEmailLimiter),
  resendVerificationLimiter:
    createRateLimitMiddleware(resendVerificationLimiter),
  changeEmailLimiter:
    createRateLimitMiddleware(changeEmailLimiter),
  loginLimiter: createRateLimitMiddleware(loginLimiter),
  registerLimiter: createRateLimitMiddleware(registerLimiter),
};
