"use strict";

const fs = require("fs");
const path = require("path");

const IMAGES_DIR = path.join(__dirname, "..", "..", "public", "images");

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

function detectExtension(mimeType, buffer) {
  const mime = String(mimeType || "").toLowerCase();
  if (mime.includes("webp")) return ".webp";
  if (mime.includes("png")) return ".png";
  if (mime.includes("avif")) return ".avif";
  if (mime.includes("jpeg") || mime.includes("jpg")) return ".jpg";

  if (Buffer.isBuffer(buffer) && buffer.length >= 12) {
    if (buffer[0] === 0x89 && buffer[1] === 0x50 && buffer[2] === 0x4e && buffer[3] === 0x47) {
      return ".png";
    }
    if (buffer.toString("ascii", 0, 4) === "RIFF" && buffer.toString("ascii", 8, 12) === "WEBP") {
      return ".webp";
    }
  }
  return ".jpg";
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
 * Generates an optimized WebP pair in public/images/:
 *   - <baseName>-thumb.webp (~450px wide, targeting <= 60 KB)
 *   - <baseName>-main.webp  (~1400px wide, targeting <= 400 KB)
 * Falls back cleanly to saving the original uploaded file if sharp is unavailable.
 */
async function generateWebpPair(inputBuffer, baseName, options = {}) {
  const autoRotate = options.autoRotate !== false;
  if (!fs.existsSync(IMAGES_DIR)) {
    fs.mkdirSync(IMAGES_DIR, { recursive: true });
  }

  const safeBase = sanitizeBaseName(baseName);
  const sharp = getSharp();

  if (!sharp) {
    const ext = detectExtension(options.mimeType, inputBuffer);
    const filename = `${safeBase}${ext}`;
    await fs.promises.writeFile(path.join(IMAGES_DIR, filename), inputBuffer);
    const sizeKb = Math.round((inputBuffer.length / 1024) * 10) / 10;
    return {
      thumbnailUrl: `/images/${filename}`,
      imageUrl: `/images/${filename}`,
      thumbFilename: filename,
      mainFilename: filename,
      thumbSizeKb: sizeKb,
      mainSizeKb: sizeKb,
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

  await Promise.all([
    fs.promises.writeFile(path.join(IMAGES_DIR, thumbFilename), thumbResult.buffer),
    fs.promises.writeFile(path.join(IMAGES_DIR, mainFilename), mainResult.buffer)
  ]);

  return {
    thumbnailUrl: `/images/${thumbFilename}`,
    imageUrl: `/images/${mainFilename}`,
    thumbFilename,
    mainFilename,
    thumbSizeKb: Math.round((thumbResult.buffer.length / 1024) * 10) / 10,
    mainSizeKb: Math.round((mainResult.buffer.length / 1024) * 10) / 10,
    thumbQuality: thumbResult.quality,
    mainQuality: mainResult.quality,
    fallback: false
  };
}

module.exports = {
  IMAGES_DIR,
  sanitizeBaseName,
  generateWebpPair,
  isSharpAvailable: () => Boolean(getSharp())
};
