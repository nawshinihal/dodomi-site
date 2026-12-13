"use strict";

require("dotenv").config();

const fs = require("fs");
const path = require("path");
const { pool } = require("../src/config/db");
const { validateTaxonomy, inferTaxonomyFromLegacy } = require("../src/config/catalogTaxonomy");

async function initDatabase() {
  const schemaSql = fs.readFileSync(path.join(__dirname, "schema.sql"), "utf8");
  const seedSql = fs.readFileSync(path.join(__dirname, "seed.sql"), "utf8");

  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await client.query(schemaSql);
    await client.query(seedSql);

    // Safely migrate legacy inquiries status constraint ('reviewed' -> 'contacted', 'resolved' -> 'closed')
    await client.query(`ALTER TABLE inquiries DROP CONSTRAINT IF EXISTS inquiries_status_check`);
    await client.query(`UPDATE inquiries SET status = 'contacted' WHERE status = 'reviewed'`);
    await client.query(`UPDATE inquiries SET status = 'closed' WHERE status = 'resolved'`);
    await client.query(
      `ALTER TABLE inquiries ADD CONSTRAINT inquiries_status_check CHECK (status IN ('new', 'contacted', 'closed'))`
    );

    // Ensure every product row conforms to the canonical 2-level taxonomy
    const existingRes = await client.query(
      `SELECT id, sku, slug, group_key, name, category, subcategory, summary FROM products`
    );
    for (const row of existingRes.rows) {
      const valid = validateTaxonomy(row.category, row.subcategory);
      if (!valid || valid.category !== row.category || valid.subcategory !== row.subcategory) {
        const mapped = inferTaxonomyFromLegacy(row);
        await client.query(
          `UPDATE products SET category = $1, subcategory = $2, updated_at = NOW() WHERE id = $3`,
          [mapped.category, mapped.subcategory, row.id]
        );
      }
    }

    await client.query("COMMIT");
    console.log("[db] Schema verified, taxonomy normalized, and initial 6 SKUs seeded.");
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
