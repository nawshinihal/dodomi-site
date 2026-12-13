"use strict";

const express = require("express");
const { query } = require("../config/db");
const { AppError } = require("../middleware/errorHandler");

const router = express.Router();

const SEEDED_DEFAULT_IMAGES = {
  "DGD-001": {
    imageUrl: "/images/cat-litter-main.webp",
    thumbnailUrl: "/images/cat-litter-thumb.webp",
    imageTransform: "none"
  },
  "DGD-002-TUNA": {
    imageUrl: "/images/cat-treats-tuna-main.webp",
    thumbnailUrl: "/images/cat-treats-tuna-thumb.webp",
    imageTransform: "flip-180"
  },
  "DGD-002-CHICKEN": {
    imageUrl: "/images/cat-treats-chicken-main.webp",
    thumbnailUrl: "/images/cat-treats-chicken-thumb.webp",
    imageTransform: "none"
  },
  "DGD-002-SALMON": {
    imageUrl: "/images/cat-treats-salmon-main.webp",
    thumbnailUrl: "/images/cat-treats-salmon-thumb.webp",
    imageTransform: "none"
  },
  "DGD-003": {
    imageUrl: "/images/cat-wet-food-main.webp",
    thumbnailUrl: "/images/cat-wet-food-thumb.webp",
    imageTransform: "rotate-90"
  },
  "DGD-004": {
    imageUrl: "/images/cat-wet-snack-main.webp",
    thumbnailUrl: "/images/cat-wet-snack-thumb.webp",
    imageTransform: "rotate-90"
  }
};

function formatProduct(row) {
  const defaultImg = SEEDED_DEFAULT_IMAGES[String(row.sku || "").toUpperCase()] || null;
  const hasPrevious = Boolean(row.previous_image_url);
  const canRevertImage = Boolean(hasPrevious || defaultImg);

  return {
    id: row.id,
    sku: row.sku,
    slug: row.slug,
    groupKey: row.group_key,
    name: row.name,
    variantLabel: row.variant_label,
    category: row.category,
    subcategory: row.subcategory,
    sizeLabel: row.size_label,
    price: row.price,
    compareAtPrice:
      row.compare_at_price !== null && row.compare_at_price !== undefined
        ? Number(row.compare_at_price)
        : null,
    stockQty: row.stock_qty,
    imageUrl: row.image_url,
    thumbnailUrl: row.thumbnail_url || row.image_url,
    previousImageUrl: row.previous_image_url || null,
    previousThumbnailUrl: row.previous_thumbnail_url || null,
    canRevertImage,
    isUsingDefaultImage: Boolean(
      defaultImg &&
        !hasPrevious &&
        row.image_url === defaultImg.imageUrl &&
        (row.thumbnail_url || row.image_url) === defaultImg.thumbnailUrl
    ),
    imageTransform: row.image_transform,
    summary: row.summary,
    compositionLabel: row.composition_label,
    composition: row.composition,
    usageLabel: row.usage_label,
    usageGuide: row.usage_guide,
    specs: Array.isArray(row.specs_json) ? row.specs_json : [],
    benefits: Array.isArray(row.benefits_json) ? row.benefits_json : [],
    isActive: row.is_active,
    sortOrder: row.sort_order
  };
}

// GET /api/products — List active products (supports ?group=, ?category=, and ?subcategory=)
router.get("/", async (req, res, next) => {
  try {
    const conditions = ["is_active = TRUE"];
    const params = [];

    if (req.query.group) {
      params.push(String(req.query.group).trim());
      conditions.push(`group_key = $${params.length}`);
    }

    if (req.query.category) {
      params.push(String(req.query.category).trim().toLowerCase());
      conditions.push(`LOWER(category) = $${params.length}`);
    }

    if (req.query.subcategory) {
      params.push(String(req.query.subcategory).trim().toLowerCase());
      conditions.push(`LOWER(subcategory) = $${params.length}`);
    }

    const result = await query(
      `SELECT *
       FROM products
       WHERE ${conditions.join(" AND ")}
       ORDER BY sort_order ASC, id ASC`,
      params
    );

    res.json({
      products: result.rows.map(formatProduct)
    });
  } catch (err) {
    next(err);
  }
});

// GET /api/products/:slug — Get a product + any sibling variants in the same group
router.get("/:slug", async (req, res, next) => {
  try {
    const slug = String(req.params.slug || "").trim();
    const result = await query(
      `SELECT * FROM products WHERE slug = $1 AND is_active = TRUE LIMIT 1`,
      [slug]
    );

    if (result.rows.length === 0) {
      throw new AppError(404, "Product not found.");
    }

    const product = formatProduct(result.rows[0]);
    const siblingsResult = await query(
      `SELECT *
       FROM products
       WHERE group_key = $1 AND is_active = TRUE
       ORDER BY sort_order ASC, id ASC`,
      [product.groupKey]
    );

    res.json({
      product,
      variants: siblingsResult.rows.map(formatProduct)
    });
  } catch (err) {
    next(err);
  }
});

module.exports = { router, formatProduct, SEEDED_DEFAULT_IMAGES };
