"use strict";

const fs = require("fs");
const path = require("path");
const { S3Client, PutObjectCommand } = require("@aws-sdk/client-s3");

const LOCAL_IMAGES_DIR = path.join(__dirname, "..", "..", "public", "images");

let cachedClient = null;
let cachedConfigKey = null;

function getR2Config() {
  const endpoint = (process.env.R2_ENDPOINT || "").trim().replace(/\/+$/, "");
  const accessKeyId = (process.env.R2_ACCESS_KEY_ID || "").trim();
  const secretAccessKey = (process.env.R2_SECRET_ACCESS_KEY || "").trim();
  const bucketName = (process.env.R2_BUCKET_NAME || "").trim();
  const publicUrl = (process.env.R2_PUBLIC_URL || "").trim().replace(/\/+$/, "");

  if (!endpoint || !accessKeyId || !secretAccessKey || !bucketName || !publicUrl) {
    return null;
  }

  return {
    endpoint,
    accessKeyId,
    secretAccessKey,
    bucketName,
    publicUrl
  };
}

function isR2Configured() {
  return Boolean(getR2Config());
}

function getS3Client(config) {
  const key = `${config.endpoint}|${config.accessKeyId}|${config.bucketName}`;
  if (!cachedClient || cachedConfigKey !== key) {
    cachedClient = new S3Client({
      region: "auto",
      endpoint: config.endpoint,
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
      credentials: {
        accessKeyId: config.accessKeyId,
        secretAccessKey: config.secretAccessKey
      }
    });
    cachedConfigKey = key;
  }
  return cachedClient;
}

/**
 * Stores an image buffer in Cloudflare R2 when all R2_* env vars are set,
 * or falls back cleanly to local disk (public/images/) when R2 is not configured.
 */
async function saveImageAsset(filename, buffer, contentType, options = {}) {
  const forceLocal = Boolean(options.forceLocal);
  const r2Config = forceLocal ? null : getR2Config();

  if (r2Config) {
    const client = getS3Client(r2Config);
    await client.send(
      new PutObjectCommand({
        Bucket: r2Config.bucketName,
        Key: filename,
        Body: buffer,
        ContentType: contentType || "application/octet-stream",
        CacheControl: "public, max-age=31536000, immutable"
      })
    );

    return {
      url: `${r2Config.publicUrl}/${filename}`,
      storage: "r2"
    };
  }

  if (!fs.existsSync(LOCAL_IMAGES_DIR)) {
    fs.mkdirSync(LOCAL_IMAGES_DIR, { recursive: true });
  }
  await fs.promises.writeFile(path.join(LOCAL_IMAGES_DIR, filename), buffer);

  return {
    url: `/images/${filename}`,
    storage: "local"
  };
}

module.exports = {
  LOCAL_IMAGES_DIR,
  getR2Config,
  isR2Configured,
  saveImageAsset
};
