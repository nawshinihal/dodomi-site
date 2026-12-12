"use strict";

const fs = require("fs");
const path = require("path");
const sharp = require("sharp");

const IMAGES_DIR = path.join(__dirname, "..", "..", "public", "images");

function sanitizeBaseName(name) {
  const cleaned = String(name || "product")
    .toLowerCase()
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 48);
  return cleaned || "product";
}

/**
 * Encodes an image buffer to WebP at a target max width, gently stepping down
 * quality if needed to stay under maxBytes while preserving sharp visual detail.
 */
async function encodeWebpTarget(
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
 */
async function generateWebpPair(inputBuffer, baseName, options = {}) {
  const autoRotate = options.autoRotate !== false;
  if (!fs.existsSync(IMAGES_DIR)) {
    fs.mkdirSync(IMAGES_DIR, { recursive: true });
  }

  const safeBase = sanitizeBaseName(baseName);
  const thumbFilename = `${safeBase}-thumb.webp`;
  const mainFilename = `${safeBase}-main.webp`;

  const [thumbResult, mainResult] = await Promise.all([
    encodeWebpTarget(inputBuffer, {
      width: 450,
      initialQuality: 80,
      minQuality: 50,
      maxBytes: 60 * 1024,
      autoRotate
    }),
    encodeWebpTarget(inputBuffer, {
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
    mainQuality: mainResult.quality
  };
}

module.exports = {
  IMAGES_DIR,
  sanitizeBaseName,
  generateWebpPair
};
