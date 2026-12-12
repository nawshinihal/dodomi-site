"use strict";

const { LOCAL_IMAGES_DIR, saveImageAsset } = require("./storage");

const IMAGES_DIR = LOCAL_IMAGES_DIR;

let sharpInstance = null;
let sharpLoadAttempted = false;
let sharpLoadError = null;

function getSharp() {
  if (!sharpLoadAttempted) {
    sharpLoadAttempted = true;
    try {
      sharpInstance = require("sharp");
    } catch (err) {
      sharpInstance = null;
      sharpLoadError = err;
      console.warn(
        "[imageOptimizer] sharp failed to load; falling back to direct image saving:",
        err && err.message ? err.message : err
      );
    }
  }
  return sharpInstance;
}

function sanitizeBaseName(name) {
  const cleaned = String(name || "product")
    .toLowerCase()
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return cleaned || "product";
}

function detectFormat(mimeType, buffer) {
  const mime = String(mimeType || "").toLowerCase();
  if (mime.includes("webp")) return { ext: ".webp", contentType: "image/webp" };
  if (mime.includes("png")) return { ext: ".png", contentType: "image/png" };
  if (mime.includes("avif")) return { ext: ".avif", contentType: "image/avif" };
  if (mime.includes("jpeg") || mime.includes("jpg")) {
    return { ext: ".jpg", contentType: "image/jpeg" };
  }

  if (Buffer.isBuffer(buffer) && buffer.length >= 12) {
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
      return { ext: ".png", contentType: "image/png" };
    }
    if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") {
      return { ext: ".webp", contentType: "image/webp" };
    }
  }
  return { ext: ".jpg", contentType: "image/jpeg" };
}

/**
 * Encodes an image buffer to WebP at a target max width, gently stepping down
 * quality if needed to stay under maxBytes while preserving sharp visual detail.
 */
async function encodeWebpTarget(
  sharp,
  inputBuffer,
  { width, initialQuality, minQuality, maxBytes, autoRotate = true }
) {
  let quality = initialQuality;
  let lastBuffer = null;

  while (quality >= minQuality) {
    let pipeline = sharp(inputBuffer);
    if (autoRotate) {
      pipeline = pipeline.rotate();
    }
    const out = await pipeline
      .resize({
        width,
        withoutEnlargement: true
      })
      .webp({
        quality,
        effort: 5
      })
      .toBuffer();

    lastBuffer = out;
    if (out.length <= maxBytes) {
      return { buffer: out, quality };
    }
    quality -= 6;
  }

  return { buffer: lastBuffer, quality: minQuality };
}

/**
 * Generates an optimized WebP pair and stores it in Cloudflare R2 (or local
 * public/images/ when R2 env vars are missing or options.forceLocal is true):
 *   - <baseName>-thumb.webp (~450px wide, targeting <= 60 KB)
 *   - <baseName>-main.webp  (~1400px wide, targeting <= 400 KB)
 * Falls back cleanly to saving the original uploaded file if sharp is unavailable.
 */
async function generateWebpPair(inputBuffer, baseName, options = {}) {
  const autoRotate = options.autoRotate !== false;
  const forceLocal = Boolean(options.forceLocal);
  const safeBase = sanitizeBaseName(baseName);
  const sharp = getSharp();

  if (!sharp) {
    const fmt = detectFormat(options.mimeType, inputBuffer);
    const filename = `${safeBase}${fmt.ext}`;
    const saved = await saveImageAsset(filename, inputBuffer, fmt.contentType, { forceLocal });
    const sizeKb = Math.round((inputBuffer.length / 1024) * 10) / 10;
    return {
      thumbnailUrl: saved.url,
      imageUrl: saved.url,
      thumbFilename: filename,
      mainFilename: filename,
      thumbSizeKb: sizeKb,
      mainSizeKb: sizeKb,
      storage: saved.storage,
      fallback: true,
      fallbackReason: sharpLoadError ? sharpLoadError.message : "sharp unavailable"
    };
  }

  const thumbFilename = `${safeBase}-thumb.webp`;
  const mainFilename = `${safeBase}-main.webp`;

  const [thumbResult, mainResult] = await Promise.all([
    encodeWebpTarget(sharp, inputBuffer, {
      width: 450,
      initialQuality: 80,
      minQuality: 50,
      maxBytes: 60 * 1024,
      autoRotate
    }),
    encodeWebpTarget(sharp, inputBuffer, {
      width: 1400,
      initialQuality: 84,
      minQuality: 60,
      maxBytes: 400 * 1024,
      autoRotate
    })
  ]);

  const [savedThumb, savedMain] = await Promise.all([
    saveImageAsset(thumbFilename, thumbResult.buffer, "image/webp", { forceLocal }),
    saveImageAsset(mainFilename, mainResult.buffer, "image/webp", { forceLocal })
  ]);

  return {
    thumbnailUrl: savedThumb.url,
    imageUrl: savedMain.url,
    thumbFilename,
    mainFilename,
    thumbSizeKb: Math.round((thumbResult.buffer.length / 1024) * 10) / 10,
    mainSizeKb: Math.round((mainResult.buffer.length / 1024) * 10) / 10,
    thumbQuality: thumbResult.quality,
    mainQuality: mainResult.quality,
    storage: savedMain.storage,
    fallback: false
  };
}

module.exports = {
  IMAGES_DIR,
  sanitizeBaseName,
  generateWebpPair,
  isSharpAvailable: () => Boolean(getSharp())
};
