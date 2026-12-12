"use strict";

require("dotenv").config();

const app = require("./app");
const { pool } = require("./config/db");
const { initDatabase } = require("../db/init");

const PORT = Number.parseInt(process.env.PORT, 10) || 3000;
const HOST = "0.0.0.0";

async function start() {
  if (process.env.AUTO_INIT_DB !== "false") {
    try {
      await initDatabase();
    } catch (err) {
      console.error("[server] Database auto-init failed:", err.message);
      if (process.env.NODE_ENV === "production") {
        process.exit(1);
      }
    }
  }

  const server = app.listen(PORT, HOST, () => {
    console.log(`[server] DODOMI VENTURES LIMITED store listening on http://${HOST}:${PORT}`);
  });

  function shutdown(signal) {
    console.log(`[server] Received ${signal}. Shutting down gracefully...`);
    server.close(async () => {
      try {
        await pool.end();
      } catch (err) {
        console.error("[server] Error closing DB pool:", err.message);
      }
      process.exit(0);
    });
  }

  process.on("SIGTERM", () => shutdown("SIGTERM"));
  process.on("SIGINT", () => shutdown("SIGINT"));
}

start();
