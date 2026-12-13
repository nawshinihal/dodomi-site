"use strict";

const crypto = require("crypto");
const express = require("express");
const { pool, query } = require("../config/db");
const {
  DELIVERY_ZONES,
  PAYMENT_METHODS,
  getBkashConfigAsync,
  normalizePhone
} = require("../config/store");
const { AppError } = require("../middleware/errorHandler");
const { createRateLimiter } = require("../middleware/rateLimit");
const { notifyNewOrder } = require("../services/emailNotifier");
const { normalizePromoCode, calculatePromoDiscount } = require("./promos");

const router = express.Router();

const orderWriteLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 25,
  message: "Too many checkout requests from this IP. Please try again in a few minutes."
});

function generateOrderNumber() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, "0");
  const d = String(now.getUTCDate()).padStart(2, "0");
  const suffix = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `DVL-${y}${m}${d}-${suffix}`;
}

function formatOrder(row, items = [], verifications = []) {
  const zone = DELIVERY_ZONES[row.delivery_zone] || {
    id: row.delivery_zone,
    label: row.delivery_zone,
    fee: row.delivery_fee
  };
  return {
    id: row.id,
    orderNumber: row.order_number,
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    customerEmail: row.customer_email,
    shippingAddress: row.shipping_address,
    deliveryZone: row.delivery_zone,
    deliveryZoneLabel: zone.label,
    notes: row.notes,
    paymentMethod: row.payment_method,
    paymentStatus: row.payment_status,
    orderStatus: row.order_status,
    subtotal: row.subtotal,
    promoCode: row.promo_code || null,
    discountAmount: Number(row.discount_amount || 0),
    deliveryFee: row.delivery_fee,
    totalAmount: row.total_amount,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    items: items.map((item) => ({
      id: item.id,
      productId: item.product_id,
      sku: item.sku_snapshot,
      name: item.product_name_snapshot,
      unitPrice: item.unit_price,
      quantity: item.quantity,
      lineTotal: item.line_total
    })),
    paymentVerifications: verifications.map((v) => ({
      id: v.id,
      provider: v.provider,
      senderNumber: v.sender_number,
      transactionId: v.transaction_id,
      paidAmount: v.paid_amount,
      status: v.status,
      verificationNote: v.verification_note,
      submittedAt: v.submitted_at,
      verifiedAt: v.verified_at
    }))
  };
}

// POST /api/orders — Transactional order creation with server-side prices & atomic stock deduction
router.post("/", orderWriteLimiter, async (req, res, next) => {
  const body = req.body || {};

  const customerName = String(body.customerName || "").trim();
  const customerPhoneRaw = String(body.customerPhone || "").trim();
  const customerEmail = String(body.customerEmail || "").trim() || null;
  const shippingAddress = String(body.shippingAddress || "").trim();
  const deliveryZone = String(body.deliveryZone || "").trim();
  const paymentMethod = String(body.paymentMethod || "").trim().toLowerCase();
  const rawPromoCode = normalizePromoCode(body.promoCode);
  const notes = String(body.notes || "").trim().slice(0, 500) || null;
  const rawItems = Array.isArray(body.items) ? body.items : [];

  try {
    if (customerName.length < 2 || customerName.length > 120) {
      throw new AppError(400, "Please enter a valid customer name (2–120 characters).");
    }

    const normalizedPhone = normalizePhone(customerPhoneRaw);
    if (normalizedPhone.length < 10 || normalizedPhone.length > 15) {
      throw new AppError(400, "Please enter a valid phone number.");
    }

    if (customerEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(customerEmail)) {
      throw new AppError(400, "Please enter a valid email address or leave it blank.");
    }

    if (shippingAddress.length < 6 || shippingAddress.length > 500) {
      throw new AppError(400, "Please enter a complete delivery address.");
    }

    const zoneConfig = DELIVERY_ZONES[deliveryZone];
    if (!zoneConfig) {
      throw new AppError(
        400,
        "Please select a valid delivery zone (Inside Rajshahi or Outside Rajshahi)."
      );
    }

    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      throw new AppError(400, "Payment method must be Cash on Delivery (cod) or bKash (bkash).");
    }

    let bkashConfig = null;
    if (paymentMethod === "bkash") {
      bkashConfig = await getBkashConfigAsync();
      if (!bkashConfig.isConfigured) {
        throw new AppError(
          400,
          "bKash Send Money is currently unavailable. Please choose Cash on Delivery (COD)."
        );
      }
    }

    if (rawItems.length === 0) {
      throw new AppError(400, "Your cart is empty. Add at least one product before ordering.");
    }

    // Merge duplicate productIds and validate quantities
    const qtyByProductId = new Map();
    for (const item of rawItems) {
      const productId = Number.parseInt(item && item.productId, 10);
      const quantity = Number.parseInt(item && item.quantity, 10);
      if (!Number.isInteger(productId) || productId <= 0) {
        throw new AppError(400, "Invalid product ID in cart.");
      }
      if (!Number.isInteger(quantity) || quantity <= 0 || quantity > 50) {
        throw new AppError(400, "Item quantity must be between 1 and 50.");
      }
      qtyByProductId.set(productId, (qtyByProductId.get(productId) || 0) + quantity);
    }

    const productIds = Array.from(qtyByProductId.keys()).sort((a, b) => a - b);

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      // Lock requested products in deterministic ID order to avoid deadlocks
      const productsResult = await client.query(
        `SELECT id, sku, name, variant_label, size_label, price, stock_qty, is_active
         FROM products
         WHERE id = ANY($1::int[])
         ORDER BY id ASC
         FOR UPDATE`,
        [productIds]
      );

      const productMap = new Map(productsResult.rows.map((p) => [p.id, p]));
      const lineItems = [];
      let subtotal = 0;

      for (const productId of productIds) {
        const product = productMap.get(productId);
        const qty = qtyByProductId.get(productId);

        if (!product || !product.is_active) {
          throw new AppError(400, "One or more selected products are no longer available.");
        }

        if (product.stock_qty < qty) {
          const displayName = product.variant_label
            ? `${product.name} (${product.variant_label})`
            : product.name;
          throw new AppError(
            409,
            `Insufficient stock for ${displayName}. Only ${product.stock_qty} left.`
          );
        }

        const displayName = product.variant_label
          ? `${product.name} — ${product.variant_label} (${product.size_label})`
          : `${product.name} (${product.size_label})`;
        const lineTotal = product.price * qty;
        subtotal += lineTotal;

        lineItems.push({
          productId: product.id,
          sku: product.sku,
          name: displayName,
          unitPrice: product.price,
          quantity: qty,
          lineTotal
        });
      }

      let appliedPromoCode = null;
      let appliedPromoId = null;
      let discountAmount = 0;

      if (rawPromoCode) {
        const promoRes = await client.query(
          `SELECT * FROM promo_codes WHERE UPPER(code) = $1 FOR UPDATE`,
          [rawPromoCode]
        );
        if (promoRes.rows.length === 0) {
          throw new AppError(400, `Promo code "${rawPromoCode}" is invalid.`);
        }
        const promoRow = promoRes.rows[0];
        discountAmount = calculatePromoDiscount(promoRow, subtotal);
        appliedPromoCode = promoRow.code;
        appliedPromoId = promoRow.id;
      }

      const deliveryFee = zoneConfig.fee;
      const totalAmount = Math.max(0, subtotal - discountAmount) + deliveryFee;
      const paymentStatus = paymentMethod === "cod" ? "cod_due" : "pending";

      // Generate collision-safe order_number
      let orderRow = null;
      for (let attempt = 0; attempt < 5; attempt++) {
        const candidate = generateOrderNumber();
        try {
          const insertOrder = await client.query(
            `INSERT INTO orders (
               order_number, customer_name, customer_phone, customer_email,
               shipping_address, delivery_zone, notes,
               payment_method, payment_status, order_status,
               subtotal, promo_code, discount_amount, delivery_fee, total_amount
             )
             VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending', $10, $11, $12, $13, $14)
             RETURNING *`,
            [
              candidate,
              customerName,
              normalizedPhone,
              customerEmail,
              shippingAddress,
              deliveryZone,
              notes,
              paymentMethod,
              paymentStatus,
              subtotal,
              appliedPromoCode,
              discountAmount,
              deliveryFee,
              totalAmount
            ]
          );
          orderRow = insertOrder.rows[0];
          break;
        } catch (err) {
          if (err.code === "23505" && attempt < 4) {
            continue;
          }
          throw err;
        }
      }

      if (appliedPromoId) {
        await client.query(
          `UPDATE promo_codes
           SET usage_count = usage_count + 1, updated_at = NOW()
           WHERE id = $1`,
          [appliedPromoId]
        );
      }

      const insertedItems = [];
      for (const item of lineItems) {
        const itemRes = await client.query(
          `INSERT INTO order_items (
             order_id, product_id, sku_snapshot, product_name_snapshot,
             unit_price, quantity, line_total
           )
           VALUES ($1, $2, $3, $4, $5, $6, $7)
           RETURNING *`,
          [
            orderRow.id,
            item.productId,
            item.sku,
            item.name,
            item.unitPrice,
            item.quantity,
            item.lineTotal
          ]
        );
        insertedItems.push(itemRes.rows[0]);

        await client.query(
          `UPDATE products
           SET stock_qty = stock_qty - $1, updated_at = NOW()
           WHERE id = $2`,
          [item.quantity, item.productId]
        );
      }

      await client.query("COMMIT");

      const formattedOrder = formatOrder(orderRow, insertedItems, []);

      // Fire-and-forget company email alert via Resend HTTP API (never blocks customer checkout)
      void notifyNewOrder(formattedOrder).catch((emailErr) => {
        console.error("[email] Unexpected error notifying new order:", emailErr.message);
      });

      const responsePayload = {
        order: formattedOrder
      };

      if (paymentMethod === "bkash" && bkashConfig && bkashConfig.isConfigured) {
        responsePayload.bkash = bkashConfig;
      }

      return res.status(201).json(responsePayload);
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }
  } catch (err) {
    return next(err);
  }
});

// GET /api/orders/:orderNumber?phone=... — Customer order lookup & invoice data
router.get("/:orderNumber", async (req, res, next) => {
  try {
    const orderNumber = String(req.params.orderNumber || "").trim().toUpperCase();
    const phoneParam = String(req.query.phone || "").trim();

    if (!orderNumber) {
      throw new AppError(400, "Order number is required.");
    }

    if (!phoneParam) {
      throw new AppError(400, "Phone number is required to track your order.");
    }

    const orderResult = await query(
      `SELECT * FROM orders WHERE UPPER(order_number) = $1 LIMIT 1`,
      [orderNumber]
    );

    if (orderResult.rows.length === 0) {
      throw new AppError(404, "Order not found. Please check your Order Number and Phone.");
    }

    const orderRow = orderResult.rows[0];
    const queryPhoneNormalized = normalizePhone(phoneParam);
    const storedPhoneNormalized = normalizePhone(orderRow.customer_phone);

    if (!queryPhoneNormalized || storedPhoneNormalized !== queryPhoneNormalized) {
      throw new AppError(404, "Order not found. Please check your Order Number and Phone.");
    }

    const [itemsResult, verificationsResult] = await Promise.all([
      query(`SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC`, [orderRow.id]),
      query(
        `SELECT * FROM payment_verifications WHERE order_id = $1 ORDER BY submitted_at DESC`,
        [orderRow.id]
      )
    ]);

    const payload = {
      order: formatOrder(orderRow, itemsResult.rows, verificationsResult.rows)
    };

    if (orderRow.payment_method === "bkash") {
      const bkashCfg = await getBkashConfigAsync();
      if (bkashCfg.isConfigured) {
        payload.bkash = bkashCfg;
      }
    }

    return res.json(payload);
  } catch (err) {
    return next(err);
  }
});

module.exports = { router, formatOrder };
