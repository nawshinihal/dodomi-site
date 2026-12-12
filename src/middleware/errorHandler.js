"use strict";

class AppError extends Error {
  constructor(statusCode, message) {
    super(message);
    this.statusCode = statusCode;
  }
}

function errorHandler(err, req, res, next) {
  if (res.headersSent) {
    return next(err);
  }

  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  if (err && err.type === "entity.parse.failed") {
    return res.status(400).json({ error: "Invalid JSON payload." });
  }

  // PostgreSQL specific error mappings
  if (err && err.code === "23505") {
    if (err.constraint && err.constraint.includes("transaction_id")) {
      return res.status(409).json({
        error: "This bKash Transaction ID (TrxID) has already been submitted."
      });
    }
    return res.status(409).json({ error: "A record with this unique value already exists." });
  }

  if (err && (err.code === "23514" || err.code === "22P02")) {
    return res.status(400).json({ error: "Invalid field value provided." });
  }

  console.error("[api] Unhandled error:", err);
  return res.status(500).json({
    error: "An unexpected server error occurred. Please try again shortly."
  });
}

module.exports = { AppError, errorHandler };
