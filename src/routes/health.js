"use strict";

const express = require("express");
const { query, usingLocalFallback } = require("../config/db");

const router = express.Router();

router.get("/", async (req, res, next) => {
  try {
    await query("SELECT 1");
    res.json({
      ok: true,
      service: "dodomi-ventures-store",
      database: usingLocalFallback ? "connected (local-pglite)" : "connected (postgresql)",
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(503).json({
      ok: false,
      service: "dodomi-ventures-store",
      database: "disconnected",
      error: process.env.NODE_ENV === "production" ? "Database unavailable" : err.message
    });
  }
});

module.exports = router;
