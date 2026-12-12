"use strict";

require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { pool } = require("../src/config/db");

async function initDatabase() {
  const schemaSql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  const seedSql = fs.readFileSync(path.join(__dirname, "seed.sql"), "utf8");

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(schemaSql);
    await client.query(seedSql);
    await client.query("COMMIT");
    console.log("[db] Schema verified and initial 6 SKUs seeded.");
  } catch (err) {
    await client.query("ROLLBACK");
    throw err;
  } finally {
    client.release();
  }
}

if (require.main === module) {
  initDatabase()
    .then(async () => {
      await pool.end();
      process.exit(0);
    })
    .catch(async (err) => {
      console.error("[db] Initialization failed:", err.message);
      await pool.end();
      process.exit(1);
    });
}

module.exports = { initDatabase };
