"use strict";

const fs = require("fs");
const path = require("path");
const { S3Client, PutObjectCommand, DeleteObjectCommand } = require("@aws-sdk/client-s3");

const LOCAL_IMAGES_DIR = path.join(__dirname, "..", "..", "public", "images");

// Protect repository-shipped default/brand files from local deletion
const PROTECTED_LOCAL_FILES = new Set([
  "logoN.jpg",
  "Cat L.jpg",
  "T 1.jpg",
  "T 2.jpg",
  "T 3.jpg",
  "Wet F.jpg",
  "Wet S.jpg",
  "cat-litter-main.webp",
  "cat-litter-thumb.webp",
  "cat-treats-tuna-main.webp",
  "cat-treats-tuna-thumb.webp",
  "cat-treats-chicken-main.webp",
  "cat-treats-chicken-thumb.webp",
  "cat-treats-salmon-main.webp",
  "cat-treats-salmon-thumb.webp",
  "cat-wet-food-main.webp",
  "cat-wet-food-thumb.webp",
  "cat-wet-snack-main.webp",
  "cat-wet-snack-thumb.webp"
]);

let cachedClient = null;
let cachedConfigKey = null;

function normalizeEndpoint(raw) {
  const trimmed = String(raw || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  try {
    const parsed = new URL(trimmed);
    if (parsed.pathname && parsed.pathname !== "/") {
      console.warn(
        `[storage] R2_ENDPOINT included path "${parsed.pathname}"; using origin "${parsed.origin}" instead.`
      );
    }
    return parsed.origin;
  } catch (err) {
    return trimmed;
  }
}

function getR2Config() {
  const endpoint = normalizeEndpoint(process.env.R2_ENDPOINT);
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
      forcePathStyle: true,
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
    const putInput = {
      Bucket: r2Config.bucketName,
      Key: filename,
      Body: buffer,
      ContentType: contentType || "application/octet-stream"
    };

    try {
      await client.send(new PutObjectCommand(putInput));
    } catch (err) {
      console.error("[storage] Cloudflare R2 PutObject failed:", {
        endpoint: r2Config.endpoint,
        input: {
          Bucket: putInput.Bucket,
          Key: putInput.Key,
          ContentType: putInput.ContentType,
          BodyBytes: Buffer.isBuffer(putInput.Body) ? putInput.Body.length : null
        },
        errorName: err && err.name,
        errorCode: err && (err.Code || err.code),
        errorMessage: err && err.message,
        httpStatusCode: err && err.$metadata ? err.$metadata.httpStatusCode : undefined,
        requestId: err && err.$metadata ? err.$metadata.requestId : undefined
      });
      throw err;
    }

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

/**
 * Given a list of product image URLs (image_url, thumbnail_url, previous_*),
 * removes any associated -main.webp and -thumb.webp objects from Cloudflare R2
 * (or non-seeded local uploaded files).
 */
async function deleteProductAssets(urls = []) {
  const r2Config = getR2Config();
  const r2Keys = new Set();
  const localFiles = new Set();

  function addWithWebpPair(targetSet, filename) {
    if (!filename) return;
    targetSet.add(filename);
    if (filename.endsWith("-main.webp")) {
      targetSet.add(filename.replace(/-main\.webp$/, "-thumb.webp"));
    } else if (filename.endsWith("-thumb.webp")) {
      targetSet.add(filename.replace(/-thumb\.webp$/, "-main.webp"));
    }
  }

  for (const rawUrl of urls) {
    const url = String(rawUrl || "").trim();
    if (!url) continue;

    if (r2Config && url.startsWith(r2Config.publicUrl + "/")) {
      const key = decodeURIComponent(
        url.slice(r2Config.publicUrl.length + 1).split("?")[0]
      ).replace(/^\/+/, "");
      addWithWebpPair(r2Keys, key);
    } else if (url.startsWith("/images/")) {
      const file = path.basename(decodeURIComponent(url.slice("/images/".length).split("?")[0]));
      addWithWebpPair(localFiles, file);
    }
  }

  const deletedR2 = [];
  const deletedLocal = [];

  if (r2Config && r2Keys.size > 0) {
    const client = getS3Client(r2Config);
    for (const key of r2Keys) {
      try {
        await client.send(
          new DeleteObjectCommand({
            Bucket: r2Config.bucketName,
            Key: key
          })
        );
        deletedR2.push(key);
      } catch (err) {
        console.error("[storage] Cloudflare R2 DeleteObject failed:", {
          bucket: r2Config.bucketName,
          key,
          errorName: err && err.name,
          errorMessage: err && err.message
        });
      }
    }
  }

  for (const file of localFiles) {
    if (PROTECTED_LOCAL_FILES.has(file)) continue;
    const fullPath = path.join(LOCAL_IMAGES_DIR, file);
    try {
      if (fs.existsSync(fullPath)) {
        await fs.promises.unlink(fullPath);
        deletedLocal.push(file);
      }
    } catch (err) {
      console.error("[storage] Local image cleanup failed:", fullPath, err.message);
    }
  }

  return { deletedR2, deletedLocal };
}

module.exports = {
  LOCAL_IMAGES_DIR,
  getR2Config,
  isR2Configured,
  saveImageAsset,
  deleteProductAssets
};
