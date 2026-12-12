"use strict";

const path = require("path");
const { Pool } = require("pg");

const connectionString = (process.env.DATABASE_URL || "").trim();

function shouldUseSSL(url) {
  if (process.env.DATABASE_SSL === "true") return true;
  if (process.env.DATABASE_SSL === "false") return false;
  if (!url) return false;
  const isLocal =
    url.includes("localhost") ||
    url.includes("127.0.0.1") ||
    url.includes("@db:") ||
    url.includes("@postgres:");
  return process.env.NODE_ENV === "production" && !isLocal;
}

/**
 * Creates a pg-compatible Pool adapter backed by embedded PostgreSQL (PGlite)
 * when DATABASE_URL is not configured for local development/testing.
 */
function createLocalPglitePool() {
  let PGlite;
  try {
    ({ PGlite } = require("@electric-sql/pglite"));
  } catch (err) {
    throw new Error(
      "DATABASE_URL is not set and @electric-sql/pglite is not installed. " +
        "Set DATABASE_URL to a PostgreSQL instance or install devDependencies."
    );
  }

  const dataDir =
    process.env.LOCAL_PGDATA === "memory"
      ? undefined
      : path.join(__dirname, "..", "..", ".local-pgdata");

  const db = new PGlite(dataDir);
  let txLock = Promise.resolve();

  function runQuery(text, params) {
    if (!params || params.length === 0) {
      // Allow multi-statement SQL scripts (like schema.sql / seed.sql) cleanly
      const trimmed = String(text || "").trim();
      const hasMultiple = trimmed.includes(";") && trimmed.indexOf(";") < trimmed.length - 1;
      if (hasMultiple) {
        return db.exec(text).then((results) => results[results.length - 1] || { rows: [] });
      }
    }
    return db.query(text, params || []);
  }

  return {
    isLocalFallback: true,
    query(text, params) {
      return db.waitReady.then(() => runQuery(text, params));
    },
    connect() {
      let releaseLock;
      const nextLock = new Promise((resolve) => {
        releaseLock = resolve;
      });
      const prevLock = txLock;
      txLock = prevLock.then(() => nextLock);

      return prevLock
        .then(() => db.waitReady)
        .then(() => ({
          query(text, params) {
            return runQuery(text, params);
          },
          release() {
            releaseLock();
          }
        }));
    },
    end() {
      return db.close();
    }
  };
}

let pool;
let usingLocalFallback = false;

if (connectionString) {
  pool = new Pool({
    connectionString,
    ssl: shouldUseSSL(connectionString) ? { rejectUnauthorized: false } : false,
    max: 10,
    idleTimeoutMillis: 30000,
    connectionTimeoutMillis: 10000
  });

  pool.on("error", (err) => {
    console.error("[db] Unexpected idle client error:", err.message);
  });
} else {
  usingLocalFallback = true;
  pool = createLocalPglitePool();
  console.log(
    "[db] DATABASE_URL not set — using local embedded PostgreSQL (PGlite) at .local-pgdata/"
  );
}

function query(text, params) {
  return pool.query(text, params);
}

module.exports = { pool, query, usingLocalFallback };
