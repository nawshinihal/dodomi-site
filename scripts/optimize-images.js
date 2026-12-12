"use strict";

const fs = require("fs");
const path = require("path");
const { IMAGES_DIR, generateWebpPair } = require("../src/services/imageOptimizer");

const EXISTING_PRODUCTS = [
  { source: "Cat L.jpg", baseName: "cat-litter" },
  { source: "T 1.jpg", baseName: "cat-treats-tuna" },
  { source: "T 2.jpg", baseName: "cat-treats-chicken" },
  { source: "T 3.jpg", baseName: "cat-treats-salmon" },
  { source: "Wet F.jpg", baseName: "cat-wet-food" },
  { source: "Wet S.jpg", baseName: "cat-wet-snack" }
];

async function run() {
  for (const item of EXISTING_PRODUCTS) {
    const srcPath = path.join(IMAGES_DIR, item.source);
    if (!fs.existsSync(srcPath)) {
      console.warn(`[optimize] Skipping missing source: ${item.source}`);
      continue;
    }
    const input = await fs.promises.readFile(srcPath);
    const origKb = Math.round((input.length / 1024) * 10) / 10;
    const result = await generateWebpPair(input, item.baseName, {
      autoRotate: false,
      forceLocal: true
    });
    console.log(
      `[optimize] ${item.source} (${origKb} KB) -> ` +
        `${result.thumbFilename} (${result.thumbSizeKb} KB, q=${result.thumbQuality}) | ` +
        `${result.mainFilename} (${result.mainSizeKb} KB, q=${result.mainQuality})`
    );
  }
}

run().catch((err) => {
  console.error("[optimize] Failed:", err);
  process.exit(1);
});
