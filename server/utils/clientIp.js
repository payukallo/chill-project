const { isIP } = require("node:net");

function normalizeIp(value) {
  if (typeof value !== "string") return null;

  const ip = value.trim().toLowerCase();

  // Normalisasi IPv4-mapped IPv6.
  if (
    ip.startsWith("::ffff:") &&
    isIP(ip.slice(7)) === 4
  ) {
    return ip.slice(7);
  }

  // Tolak hostname, port, zone ID,
  // dan daftar alamat IP.
  if (ip.includes("%") || !isIP(ip)) {
    return null;
  }

  if (isIP(ip) === 6) {
    const canonical = new URL(
      `http://[${ip}]/`
    ).hostname.slice(1, -1);

    const mapped = /^::ffff:([0-9a-f]+):([0-9a-f]+)$/
      .exec(canonical);

    if (mapped) {
      const high = parseInt(mapped[1], 16);
      const low = parseInt(mapped[2], 16);

      return [
        high >> 8,
        high & 255,
        low >> 8,
        low & 255,
      ].join(".");
    }

    return canonical;
  }

  return ip;
}

function getClientIp(req) {
  if (process.env.VERCEL === "1") {
    // Hanya percaya header yang dikelola
    // platform Vercel.
    return normalizeIp(
      req.headers?.["x-vercel-forwarded-for"],
    );
  }

  // Local Node.js mengabaikan seluruh
  // forwarded IP headers.
  return normalizeIp(
    req.socket?.remoteAddress,
  );
}

module.exports = {
  getClientIp,
};
