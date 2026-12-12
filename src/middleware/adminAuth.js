"use strict";

const crypto = require("crypto");

function adminAuth(req, res, next) {
  const expectedKey = (process.env.ADMIN_API_KEY || "").trim();
  if (!expectedKey) {
    return res.status(503).json({
      error: "Admin API is not configured. Set ADMIN_API_KEY in environment variables."
    });
  }

  let providedKey = req.get("X-Admin-Key") || "";
  if (!providedKey) {
    const authHeader = req.get("Authorization") || "";
    if (authHeader.toLowerCase().startsWith("bearer ")) {
      providedKey = authHeader.slice(7).trim();
    }
  }

  const expectedBuf = Buffer.from(expectedKey, "utf8");
  const providedBuf = Buffer.from(providedKey, "utf8");

  if (
    providedBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(providedBuf, expectedBuf)
  ) {
    return res.status(401).json({ error: "Invalid or missing admin API key." });
  }

  return next();
}

module.exports = { adminAuth };
