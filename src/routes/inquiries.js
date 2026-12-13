"use strict";

const express = require("express");
const { query } = require("../config/db");
const { normalizePhone } = require("../config/store");
const { AppError } = require("../middleware/errorHandler");
const { createRateLimiter } = require("../middleware/rateLimit");
const { notifyNewInquiry } = require("../services/emailNotifier");

const router = express.Router();

const ALLOWED_INQUIRY_TYPES = ["software_solution", "general_help"];
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

const inquiryLimiter = createRateLimiter({
  windowMs: 10 * 60 * 1000,
  max: 20,
  message: "Too many inquiry submissions. Please wait a few minutes and try again."
});

// POST /api/inquiries — Distinctly tagged Software Solutions vs General Help inquiries
router.post("/", inquiryLimiter, async (req, res, next) => {
  const b = req.body || {};

  try {
    const inquiryType = String(b.inquiryType || "").trim().toLowerCase();
    const serviceCategory = String(b.serviceCategory || "").trim().slice(0, 80);
    const name = String(b.name || "").trim().slice(0, 120) || null;
    const email = String(b.email || "").trim().slice(0, 160);
    const rawPhone = String(b.phone || "").trim();
    const phone = rawPhone ? normalizePhone(rawPhone).slice(0, 32) : null;
    const businessName =
      inquiryType === "software_solution"
        ? String(b.businessName || "").trim().slice(0, 140) || null
        : null;
    const orderNumber =
      inquiryType === "general_help"
        ? String(b.orderNumber || "").trim().toUpperCase().slice(0, 32) || null
        : null;
    const message = String(b.message || "").trim().slice(0, 2000);

    if (!ALLOWED_INQUIRY_TYPES.includes(inquiryType)) {
      throw new AppError(
        400,
        "Invalid inquiry type. Expected 'software_solution' or 'general_help'."
      );
    }

    if (!serviceCategory) {
      throw new AppError(400, "Please select a topic or service category.");
    }

    if (!email || !EMAIL_REGEX.test(email)) {
      throw new AppError(400, "Please enter a valid email address.");
    }

    if (inquiryType === "software_solution" && (!phone || phone.length < 10 || phone.length > 15)) {
      throw new AppError(
        400,
        "Please enter a valid Phone / WhatsApp number for your quote request."
      );
    }

    if (message.length < 4) {
      throw new AppError(
        400,
        inquiryType === "software_solution"
          ? "Please share a brief overview of your project requirements."
          : "Please tell us how we can help."
      );
    }

    const result = await query(
      `INSERT INTO inquiries (
         inquiry_type, service_category, name, email, phone,
         business_name, order_number, message
       )
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
       RETURNING id, inquiry_type, service_category, name, email, phone,
                 business_name, order_number, message, status, created_at`,
      [inquiryType, serviceCategory, name, email, phone, businessName, orderNumber, message]
    );

    const row = result.rows[0];
    const inquiry = {
      id: row.id,
      inquiryType: row.inquiry_type,
      serviceCategory: row.service_category,
      name: row.name,
      email: row.email,
      phone: row.phone,
      businessName: row.business_name,
      orderNumber: row.order_number,
      message: row.message,
      status: row.status,
      createdAt: row.created_at
    };

    // Fire-and-forget company email alert via Resend HTTP API (never blocks form confirmation)
    void notifyNewInquiry(inquiry).catch((emailErr) => {
      console.error("[email] Unexpected error notifying inquiry:", emailErr.message);
    });

    return res.status(201).json({ inquiry });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
