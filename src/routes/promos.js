"use strict";

const express = require("express");
const { query } = require("../config/db");
const { AppError } = require("../middleware/errorHandler");
const { createRateLimiter } = require("../middleware/rateLimit");

const router = express.Router();

const promoLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 40,
  message: "Too many promo code attempts. Please wait a moment."
});

function normalizePromoCode(raw) {
  return String(raw || "")
    .trim()
    .toUpperCase()
    .replace(/\s+/g, "");
}

function formatPromo(row) {
  return {
    id: row.id,
    code: row.code,
    discountType: row.discount_type,
    discountValue: row.discount_value,
    minSubtotal: row.min_subtotal,
    isActive: row.is_active,
    usageCount: row.usage_count,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  };
}

/**
 * Computes integer BDT discount for a promo_codes row and order subtotal.
 * Throws AppError(400) if promo is inactive or min_subtotal isn't met.
 */
function calculatePromoDiscount(promoRow, subtotal) {
  const safeSubtotal = Math.max(0, Number.parseInt(subtotal, 10) || 0);
  if (!promoRow || !promoRow.is_active) {
    throw new AppError(400, "This promo code is invalid or no longer active.");
  }

  if (promoRow.min_subtotal > 0 && safeSubtotal < promoRow.min_subtotal) {
    throw new AppError(
      400,
      `Code ${promoRow.code} requires a minimum subtotal of ৳${Number(
        promoRow.min_subtotal
      ).toLocaleString("en-BD")}.`
    );
  }

  let discount = 0;
  if (promoRow.discount_type === "percent") {
    const pct = Math.min(100, Math.max(1, Number(promoRow.discount_value) || 0));
    discount = Math.round((safeSubtotal * pct) / 100);
  } else {
    discount = Number(promoRow.discount_value) || 0;
  }

  discount = Math.max(0, Math.min(safeSubtotal, Math.floor(discount)));
  return discount;
}

// POST /api/promos/validate — Public checkout validation for a promo/sale code
router.post("/validate", promoLimiter, async (req, res, next) => {
  const body = req.body || {};
  const code = normalizePromoCode(body.code);
  const subtotal = Number.parseInt(body.subtotal, 10);

  try {
    if (!code) {
      throw new AppError(400, "Please enter a promo or sale code.");
    }
    if (!Number.isInteger(subtotal) || subtotal <= 0) {
      throw new AppError(400, "Add items to your cart before applying a promo code.");
    }

    const result = await query(
      `SELECT * FROM promo_codes WHERE UPPER(code) = $1 LIMIT 1`,
      [code]
    );

    if (result.rows.length === 0) {
      throw new AppError(404, "Promo code not found. Please check the spelling and try again.");
    }

    const promoRow = result.rows[0];
    const discountAmount = calculatePromoDiscount(promoRow, subtotal);

    return res.json({
      valid: true,
      promo: formatPromo(promoRow),
      discountAmount
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = {
  router,
  normalizePromoCode,
  formatPromo,
  calculatePromoDiscount
};
