"use strict";

const express = require("express");
const { pool } = require("../config/db");
const { normalizePhone } = require("../config/store");
const { AppError } = require("../middleware/errorHandler");
const { createRateLimiter } = require("../middleware/rateLimit");
const { notifyBkashVerification } = require("../services/emailNotifier");

const router = express.Router();

const paymentLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 20,
  message: "Too many payment verification attempts. Please wait a few minutes and try again."
});

// POST /api/orders/:orderNumber/payment-verification
router.post("/:orderNumber/payment-verification", paymentLimiter, async (req, res, next) => {
  const orderNumber = String(req.params.orderNumber || "").trim().toUpperCase();
  const body = req.body || {};

  const phone = normalizePhone(body.phone);
  const senderNumber = normalizePhone(body.senderNumber);
  const transactionId = String(body.transactionId || "").trim().toUpperCase();
  const paidAmount = Number.parseInt(body.paidAmount, 10);

  try {
    if (!orderNumber) {
      throw new AppError(400, "Order number is required.");
    }

    if (phone.length < 10) {
      throw new AppError(400, "Order phone number is required for verification.");
    }

    if (senderNumber.length < 10 || senderNumber.length > 15) {
      throw new AppError(400, "Please enter a valid bKash sender phone number.");
    }

    if (!/^[A-Z0-9-]{5,40}$/.test(transactionId)) {
      throw new AppError(
        400,
        "Please enter a valid bKash Transaction ID (TrxID), 5–40 letters/numbers."
      );
    }

    if (!Number.isInteger(paidAmount) || paidAmount <= 0) {
      throw new AppError(400, "Please enter a valid paid amount in BDT.");
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const orderRes = await client.query(
        `SELECT * FROM orders WHERE UPPER(order_number) = $1 FOR UPDATE`,
        [orderNumber]
      );

      if (orderRes.rows.length === 0) {
        throw new AppError(404, "Order not found. Check your order number and phone.");
      }

      const order = orderRes.rows[0];
      if (!phone || normalizePhone(order.customer_phone) !== phone) {
        throw new AppError(404, "Order not found. Check your order number and phone.");
      }

      if (order.order_status === "cancelled") {
        throw new AppError(400, "Cannot submit payment verification for a cancelled order.");
      }

      if (order.payment_method !== "bkash") {
        throw new AppError(400, "Payment verification is only required for bKash orders.");
      }

      if (order.payment_status === "verified" || order.payment_status === "paid") {
        throw new AppError(409, "Payment for this order has already been verified.");
      }

      const pendingCheck = await client.query(
        `SELECT id FROM payment_verifications
         WHERE order_id = $1 AND status = 'pending'
         LIMIT 1`,
        [order.id]
      );

      if (pendingCheck.rows.length > 0) {
        throw new AppError(
          409,
          "A bKash TrxID is already pending review for this order. We will verify it shortly."
        );
      }

      const insertRes = await client.query(
        `INSERT INTO payment_verifications (
           order_id, provider, sender_number, transaction_id, paid_amount, status
         )
         VALUES ($1, 'bkash', $2, $3, $4, 'pending')
         RETURNING *`,
        [order.id, senderNumber, transactionId, paidAmount]
      );

      await client.query(
        `UPDATE orders
         SET payment_status = 'submitted', updated_at = NOW()
         WHERE id = $1`,
        [order.id]
      );

      await client.query("COMMIT");

      const row = insertRes.rows[0];

      // Fire-and-forget company alert when customer submits a bKash TrxID
      void notifyBkashVerification({
        orderNumber: order.order_number,
        customerName: order.customer_name,
        customerPhone: order.customer_phone,
        orderTotal: order.total_amount,
        senderNumber: row.sender_number,
        transactionId: row.transaction_id,
        paidAmount: row.paid_amount
      }).catch((emailErr) => {
        console.error("[email] Unexpected error notifying bKash verification:", emailErr.message);
      });

      return res.status(201).json({
        verification: {
          id: row.id,
          orderId: row.order_id,
          orderNumber: order.order_number,
          provider: row.provider,
          senderNumber: row.sender_number,
          transactionId: row.transaction_id,
          paidAmount: row.paid_amount,
          status: row.status,
          submittedAt: row.submitted_at
        },
        paymentStatus: "submitted"
      });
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

module.exports = router;
