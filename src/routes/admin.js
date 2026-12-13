"use strict";

const express = require("express");
const multer = require("multer");
const { pool, query } = require("../config/db");
const { adminAuth } = require("../middleware/adminAuth");
const { AppError } = require("../middleware/errorHandler");
const { createRateLimiter } = require("../middleware/rateLimit");
const { generateWebpPair, sanitizeBaseName } = require("../services/imageOptimizer");
const { deleteProductAssets } = require("../services/storage");
const { formatProduct, SEEDED_DEFAULT_IMAGES } = require("./products");
const { formatOrder } = require("./orders");
const { normalizePromoCode, formatPromo } = require("./promos");
const { validateTaxonomy, getDefaultSubcategory } = require("../config/catalogTaxonomy");
const { getBkashConfigAsync, parseValidBkashNumber } = require("../config/store");

const router = express.Router();

const ALLOWED_IMAGE_MIME = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/avif"
]);

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024
  },
  fileFilter(req, file, cb) {
    if (ALLOWED_IMAGE_MIME.has(String(file.mimetype || "").toLowerCase())) {
      return cb(null, true);
    }
    return cb(new AppError(400, "Only JPG, PNG, WebP, or AVIF image files are allowed."));
  }
});

const ALLOWED_ORDER_STATUSES = [
  "pending",
  "confirmed",
  "packing",
  "shipped",
  "delivered",
  "cancelled"
];

const ALLOWED_PAYMENT_STATUSES = [
  "pending",
  "submitted",
  "verified",
  "rejected",
  "cod_due",
  "paid"
];

const adminLimiter = createRateLimiter({
  windowMs: 5 * 60 * 1000,
  max: 180,
  message: "Too many admin API requests. Please wait a moment."
});

router.use(adminLimiter);
router.use(adminAuth);

// GET /api/admin/orders — List orders with items & payment verifications
router.get("/orders", async (req, res, next) => {
  try {
    const conditions = [];
    const params = [];

    if (req.query.status && ALLOWED_ORDER_STATUSES.includes(String(req.query.status))) {
      params.push(String(req.query.status));
      conditions.push(`order_status = $${params.length}`);
    }

    if (
      req.query.paymentStatus &&
      ALLOWED_PAYMENT_STATUSES.includes(String(req.query.paymentStatus))
    ) {
      params.push(String(req.query.paymentStatus));
      conditions.push(`payment_status = $${params.length}`);
    }

    if (req.query.q) {
      const q = `%${String(req.query.q).trim()}%`;
      params.push(q);
      const idx = params.length;
      conditions.push(
        `(order_number ILIKE $${idx} OR customer_name ILIKE $${idx} OR customer_phone ILIKE $${idx})`
      );
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const ordersRes = await query(
      `SELECT * FROM orders ${whereClause} ORDER BY created_at DESC LIMIT 200`,
      params
    );

    if (ordersRes.rows.length === 0) {
      return res.json({ orders: [] });
    }

    const orderIds = ordersRes.rows.map((o) => o.id);
    const [itemsRes, verificationsRes] = await Promise.all([
      query(
        `SELECT * FROM order_items WHERE order_id = ANY($1::int[]) ORDER BY id ASC`,
        [orderIds]
      ),
      query(
        `SELECT * FROM payment_verifications
         WHERE order_id = ANY($1::int[])
         ORDER BY submitted_at DESC`,
        [orderIds]
      )
    ]);

    const itemsByOrder = new Map();
    for (const item of itemsRes.rows) {
      if (!itemsByOrder.has(item.order_id)) itemsByOrder.set(item.order_id, []);
      itemsByOrder.get(item.order_id).push(item);
    }

    const verifByOrder = new Map();
    for (const v of verificationsRes.rows) {
      if (!verifByOrder.has(v.order_id)) verifByOrder.set(v.order_id, []);
      verifByOrder.get(v.order_id).push(v);
    }

    const orders = ordersRes.rows.map((row) =>
      formatOrder(row, itemsByOrder.get(row.id) || [], verifByOrder.get(row.id) || [])
    );

    return res.json({ orders });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/admin/orders/:id/status — Update order_status & optional payment_status (restores stock on cancel)
router.patch("/orders/:id/status", async (req, res, next) => {
  const orderId = Number.parseInt(req.params.id, 10);
  const body = req.body || {};
  const nextOrderStatus = body.orderStatus ? String(body.orderStatus).trim() : null;
  const nextPaymentStatus = body.paymentStatus ? String(body.paymentStatus).trim() : null;

  try {
    if (!Number.isInteger(orderId) || orderId <= 0) {
      throw new AppError(400, "Invalid order ID.");
    }

    if (!nextOrderStatus && !nextPaymentStatus) {
      throw new AppError(400, "Provide orderStatus and/or paymentStatus to update.");
    }

    if (nextOrderStatus && !ALLOWED_ORDER_STATUSES.includes(nextOrderStatus)) {
      throw new AppError(400, "Invalid order status.");
    }

    if (nextPaymentStatus && !ALLOWED_PAYMENT_STATUSES.includes(nextPaymentStatus)) {
      throw new AppError(400, "Invalid payment status.");
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const currentRes = await client.query(
        `SELECT * FROM orders WHERE id = $1 FOR UPDATE`,
        [orderId]
      );

      if (currentRes.rows.length === 0) {
        throw new AppError(404, "Order not found.");
      }

      const current = currentRes.rows[0];

      if (current.order_status === "cancelled" && nextOrderStatus && nextOrderStatus !== "cancelled") {
        throw new AppError(
          400,
          "Cancelled orders cannot be reopened because stock was already restored."
        );
      }

      const finalOrderStatus = nextOrderStatus || current.order_status;
      let finalPaymentStatus = nextPaymentStatus || current.payment_status;

      // Restore product stock atomically when transitioning into cancelled
      if (current.order_status !== "cancelled" && finalOrderStatus === "cancelled") {
        const itemsRes = await client.query(
          `SELECT product_id, quantity FROM order_items WHERE order_id = $1`,
          [orderId]
        );
        for (const item of itemsRes.rows) {
          if (item.product_id) {
            await client.query(
              `UPDATE products
               SET stock_qty = stock_qty + $1, updated_at = NOW()
               WHERE id = $2`,
              [item.quantity, item.product_id]
            );
          }
        }
      }

      const updatedRes = await client.query(
        `UPDATE orders
         SET order_status = $1, payment_status = $2, updated_at = NOW()
         WHERE id = $3
         RETURNING *`,
        [finalOrderStatus, finalPaymentStatus, orderId]
      );

      const [itemsRes, verifRes] = await Promise.all([
        client.query(`SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC`, [orderId]),
        client.query(
          `SELECT * FROM payment_verifications WHERE order_id = $1 ORDER BY submitted_at DESC`,
          [orderId]
        )
      ]);

      await client.query("COMMIT");

      return res.json({
        order: formatOrder(updatedRes.rows[0], itemsRes.rows, verifRes.rows)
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

// DELETE /api/admin/orders/:orderNumber — Permanently delete an order & its line items
router.delete("/orders/:orderNumber", async (req, res, next) => {
  const rawParam = String(req.params.orderNumber || "").trim();

  try {
    if (!rawParam) {
      throw new AppError(400, "Order number is required.");
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const isNumericId = /^\d+$/.test(rawParam);
      const foundRes = await client.query(
        isNumericId
          ? `SELECT id, order_number FROM orders WHERE UPPER(order_number) = $1 OR id = $2 FOR UPDATE`
          : `SELECT id, order_number FROM orders WHERE UPPER(order_number) = $1 FOR UPDATE`,
        isNumericId ? [rawParam.toUpperCase(), Number.parseInt(rawParam, 10)] : [rawParam.toUpperCase()]
      );

      if (foundRes.rows.length === 0) {
        throw new AppError(404, "Order not found.");
      }

      const target = foundRes.rows[0];
      // order_items and payment_verifications cascade automatically via ON DELETE CASCADE
      await client.query(`DELETE FROM orders WHERE id = $1`, [target.id]);
      await client.query("COMMIT");

      return res.json({
        deleted: true,
        id: target.id,
        orderNumber: target.order_number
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

// GET /api/admin/payment-verifications — Queue of bKash TrxID proofs
router.get("/payment-verifications", async (req, res, next) => {
  try {
    const statusFilter = String(req.query.status || "all").trim();
    const params = [];
    let whereClause = "";

    if (["pending", "approved", "rejected"].includes(statusFilter)) {
      params.push(statusFilter);
      whereClause = `WHERE pv.status = $1`;
    }

    const result = await query(
      `SELECT
         pv.*,
         o.order_number,
         o.customer_name,
         o.customer_phone,
         o.total_amount AS order_total,
         o.order_status,
         o.payment_status
       FROM payment_verifications pv
       JOIN orders o ON o.id = pv.order_id
       ${whereClause}
       ORDER BY
         CASE pv.status WHEN 'pending' THEN 0 WHEN 'rejected' THEN 1 ELSE 2 END,
         pv.submitted_at DESC
       LIMIT 200`,
      params
    );

    const verifications = result.rows.map((row) => ({
      id: row.id,
      orderId: row.order_id,
      orderNumber: row.order_number,
      customerName: row.customer_name,
      customerPhone: row.customer_phone,
      orderTotal: row.order_total,
      orderStatus: row.order_status,
      orderPaymentStatus: row.payment_status,
      provider: row.provider,
      senderNumber: row.sender_number,
      transactionId: row.transaction_id,
      paidAmount: row.paid_amount,
      amountMatches: row.paid_amount === row.order_total,
      status: row.status,
      verifiedBy: row.verified_by,
      verificationNote: row.verification_note,
      submittedAt: row.submitted_at,
      verifiedAt: row.verified_at
    }));

    return res.json({ verifications });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/admin/payment-verifications/:id — Approve or reject a bKash TrxID
router.patch("/payment-verifications/:id", async (req, res, next) => {
  const verificationId = Number.parseInt(req.params.id, 10);
  const body = req.body || {};
  const status = String(body.status || "").trim();
  const note = String(body.note || "").trim().slice(0, 300) || null;
  const verifiedBy = String(body.verifiedBy || "Admin").trim().slice(0, 80);

  try {
    if (!Number.isInteger(verificationId) || verificationId <= 0) {
      throw new AppError(400, "Invalid payment verification ID.");
    }

    if (!["approved", "rejected"].includes(status)) {
      throw new AppError(400, "Status must be 'approved' or 'rejected'.");
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const verifRes = await client.query(
        `SELECT * FROM payment_verifications WHERE id = $1 FOR UPDATE`,
        [verificationId]
      );

      if (verifRes.rows.length === 0) {
        throw new AppError(404, "Payment verification record not found.");
      }

      const verif = verifRes.rows[0];
      const orderRes = await client.query(
        `SELECT * FROM orders WHERE id = $1 FOR UPDATE`,
        [verif.order_id]
      );

      if (orderRes.rows.length === 0) {
        throw new AppError(404, "Linked order not found.");
      }

      const order = orderRes.rows[0];

      const updatedVerifRes = await client.query(
        `UPDATE payment_verifications
         SET status = $1, verified_by = $2, verification_note = $3, verified_at = NOW()
         WHERE id = $4
         RETURNING *`,
        [status, verifiedBy, note, verificationId]
      );

      const nextPaymentStatus = status === "approved" ? "verified" : "rejected";
      const nextOrderStatus =
        status === "approved" && order.order_status === "pending"
          ? "confirmed"
          : order.order_status;

      await client.query(
        `UPDATE orders
         SET payment_status = $1, order_status = $2, updated_at = NOW()
         WHERE id = $3`,
        [nextPaymentStatus, nextOrderStatus, order.id]
      );

      await client.query("COMMIT");

      const updated = updatedVerifRes.rows[0];
      return res.json({
        verification: {
          id: updated.id,
          orderId: updated.order_id,
          orderNumber: order.order_number,
          status: updated.status,
          verifiedBy: updated.verified_by,
          verificationNote: updated.verification_note,
          verifiedAt: updated.verified_at
        },
        orderStatus: nextOrderStatus,
        paymentStatus: nextPaymentStatus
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

// POST /api/admin/upload-image — Accepts an image file and generates optimized WebP thumb + main pair
router.post("/upload-image", (req, res, next) => {
  upload.single("image")(req, res, async (uploadErr) => {
    if (uploadErr) {
      if (uploadErr instanceof multer.MulterError) {
        if (uploadErr.code === "LIMIT_FILE_SIZE") {
          return next(new AppError(400, "Image file is too large (max 10 MB)."));
        }
        return next(new AppError(400, uploadErr.message));
      }
      return next(uploadErr);
    }

    try {
      if (!req.file || !req.file.buffer) {
        throw new AppError(400, "Please attach an image file in the 'image' field.");
      }

      const rawBase =
        (req.body && req.body.baseName) || req.file.originalname || "product-image";
      const uniqueBase = `${sanitizeBaseName(rawBase)}-${Date.now().toString(36)}`;

      const result = await generateWebpPair(req.file.buffer, uniqueBase, {
        autoRotate: true,
        mimeType: req.file.mimetype
      });

      // If a target product sku or productId is supplied, save previous image & apply atomically
      const targetSku = req.body && req.body.sku ? String(req.body.sku).trim().toUpperCase() : null;
      const targetProductId =
        req.body && req.body.productId ? Number.parseInt(req.body.productId, 10) : null;

      let updatedProduct = null;
      if (targetSku || (Number.isInteger(targetProductId) && targetProductId > 0)) {
        const whereCol = targetSku ? "UPPER(sku) = $4" : "id = $4";
        const whereVal = targetSku || targetProductId;
        const upd = await query(
          `UPDATE products
           SET previous_image_url = image_url,
               previous_thumbnail_url = COALESCE(thumbnail_url, image_url),
               previous_image_transform = image_transform,
               image_url = $1,
               thumbnail_url = $2,
               image_transform = $3,
               updated_at = NOW()
           WHERE ${whereCol}
           RETURNING *`,
          [result.imageUrl, result.thumbnailUrl, "none", whereVal]
        );
        if (upd.rows.length > 0) {
          updatedProduct = formatProduct(upd.rows[0]);
        }
      }

      return res.status(201).json({
        imageUrl: result.imageUrl,
        thumbnailUrl: result.thumbnailUrl,
        thumbSizeKb: result.thumbSizeKb,
        mainSizeKb: result.mainSizeKb,
        storage: result.storage,
        product: updatedProduct
      });
    } catch (err) {
      return next(err);
    }
  });
});

// GET /api/admin/products — List all products (including inactive) for inventory management
router.get("/products", async (req, res, next) => {
  try {
    const result = await query(
      `SELECT * FROM products ORDER BY sort_order ASC, id ASC`
    );
    return res.json({ products: result.rows.map(formatProduct) });
  } catch (err) {
    return next(err);
  }
});

// POST /api/admin/products — Create a new product SKU
router.post("/products", async (req, res, next) => {
  const b = req.body || {};
  try {
    const sku = String(b.sku || "").trim().toUpperCase();
    const slug = String(b.slug || "").trim().toLowerCase();
    const groupKey = String(b.groupKey || slug).trim().toLowerCase();
    const name = String(b.name || "").trim();
    const variantLabel = b.variantLabel ? String(b.variantLabel).trim() : null;
    const rawCategory = String(b.category || "Pet Supplies").trim();
    const rawSubcategory = String(
      b.subcategory || getDefaultSubcategory(rawCategory) || ""
    ).trim();
    const validTax = validateTaxonomy(rawCategory, rawSubcategory);
    if (!validTax) {
      throw new AppError(
        400,
        "Please select a valid Category and Subcategory from the Dodomi catalog taxonomy."
      );
    }
    const category = validTax.category;
    const subcategory = validTax.subcategory;
    const sizeLabel = String(b.sizeLabel || "").trim();
    const price = Number.parseInt(b.price, 10);
    const rawCompareAt =
      b.compareAtPrice === undefined || b.compareAtPrice === null || String(b.compareAtPrice).trim() === ""
        ? null
        : Number.parseInt(b.compareAtPrice, 10);
    const stockQty = Number.parseInt(b.stockQty, 10);
    const imageUrl = String(b.imageUrl || "").trim();
    const thumbnailUrl = String(b.thumbnailUrl || imageUrl).trim();
    const imageTransform = ["none", "flip-180", "rotate-90"].includes(b.imageTransform)
      ? b.imageTransform
      : "none";
    const summary = String(b.summary || "").trim();

    if (!sku || !slug || !name || !sizeLabel || !imageUrl || !summary) {
      throw new AppError(400, "Missing required product fields.");
    }
    if (!Number.isInteger(price) || price < 0) {
      throw new AppError(400, "Price must be a non-negative integer in BDT.");
    }
    if (rawCompareAt !== null && (!Number.isInteger(rawCompareAt) || rawCompareAt < 0)) {
      throw new AppError(400, "Regular / compare-at price must be a non-negative integer in BDT.");
    }
    if (!Number.isInteger(stockQty) || stockQty < 0) {
      throw new AppError(400, "Stock quantity must be a non-negative integer.");
    }

    const result = await query(
      `INSERT INTO products (
         sku, slug, group_key, name, variant_label, category, subcategory, size_label,
         price, compare_at_price, stock_qty, image_url, thumbnail_url, image_transform, summary,
         composition_label, composition, usage_label, usage_guide,
         specs_json, benefits_json, is_active, sort_order
       )
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19,$20::jsonb,$21::jsonb,$22,$23)
       RETURNING *`,
      [
        sku,
        slug,
        groupKey,
        name,
        variantLabel,
        category,
        subcategory,
        sizeLabel,
        price,
        rawCompareAt,
        stockQty,
        imageUrl,
        thumbnailUrl,
        imageTransform,
        summary,
        String(b.compositionLabel || "Product Details").trim(),
        String(b.composition || "").trim(),
        String(b.usageLabel || "Usage Guide").trim(),
        String(b.usageGuide || "").trim(),
        JSON.stringify(Array.isArray(b.specs) ? b.specs : []),
        JSON.stringify(Array.isArray(b.benefits) ? b.benefits : []),
        b.isActive !== false,
        Number.parseInt(b.sortOrder, 10) || 100
      ]
    );

    return res.status(201).json({ product: formatProduct(result.rows[0]) });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/admin/products/:id — Update price, stock_qty, is_active, or metadata
router.patch("/products/:id", async (req, res, next) => {
  const productId = Number.parseInt(req.params.id, 10);
  const b = req.body || {};

  try {
    if (!Number.isInteger(productId) || productId <= 0) {
      throw new AppError(400, "Invalid product ID.");
    }

    const updates = [];
    const params = [];

    if (b.price !== undefined) {
      const price = Number.parseInt(b.price, 10);
      if (!Number.isInteger(price) || price < 0) {
        throw new AppError(400, "Price must be a non-negative integer.");
      }
      params.push(price);
      updates.push(`price = $${params.length}`);
    }

    if (b.compareAtPrice !== undefined) {
      if (b.compareAtPrice === null || String(b.compareAtPrice).trim() === "") {
        updates.push(`compare_at_price = NULL`);
      } else {
        const cmp = Number.parseInt(b.compareAtPrice, 10);
        if (!Number.isInteger(cmp) || cmp < 0) {
          throw new AppError(400, "Regular / compare-at price must be a non-negative integer.");
        }
        params.push(cmp);
        updates.push(`compare_at_price = $${params.length}`);
      }
    }

    if (b.stockQty !== undefined) {
      const stockQty = Number.parseInt(b.stockQty, 10);
      if (!Number.isInteger(stockQty) || stockQty < 0) {
        throw new AppError(400, "Stock quantity must be a non-negative integer.");
      }
      params.push(stockQty);
      updates.push(`stock_qty = $${params.length}`);
    }

    if (b.isActive !== undefined) {
      params.push(Boolean(b.isActive));
      updates.push(`is_active = $${params.length}`);
    }

    if (b.name !== undefined && String(b.name).trim()) {
      params.push(String(b.name).trim());
      updates.push(`name = $${params.length}`);
    }

    if (b.category !== undefined || b.subcategory !== undefined) {
      const currentRes = await query(
        `SELECT category, subcategory FROM products WHERE id = $1 LIMIT 1`,
        [productId]
      );
      if (currentRes.rows.length === 0) {
        throw new AppError(404, "Product not found.");
      }
      const nextCat =
        b.category !== undefined ? String(b.category).trim() : currentRes.rows[0].category;
      const nextSub =
        b.subcategory !== undefined
          ? String(b.subcategory).trim()
          : getDefaultSubcategory(nextCat) || currentRes.rows[0].subcategory;
      const validTax = validateTaxonomy(nextCat, nextSub);
      if (!validTax) {
        throw new AppError(
          400,
          "Invalid Category / Subcategory combination for Dodomi catalog taxonomy."
        );
      }
      params.push(validTax.category);
      updates.push(`category = $${params.length}`);
      params.push(validTax.subcategory);
      updates.push(`subcategory = $${params.length}`);
    }

    if (b.sizeLabel !== undefined && String(b.sizeLabel).trim()) {
      params.push(String(b.sizeLabel).trim());
      updates.push(`size_label = $${params.length}`);
    }

    if (b.summary !== undefined && String(b.summary).trim()) {
      params.push(String(b.summary).trim());
      updates.push(`summary = $${params.length}`);
    }

    const isChangingImage =
      (b.imageUrl !== undefined && String(b.imageUrl).trim()) ||
      (b.thumbnailUrl !== undefined && String(b.thumbnailUrl).trim());

    if (isChangingImage) {
      // Save current image, thumbnail, and orientation into previous_* columns before replacing
      updates.push("previous_image_url = image_url");
      updates.push("previous_thumbnail_url = COALESCE(thumbnail_url, image_url)");
      updates.push("previous_image_transform = image_transform");
    }

    if (b.imageUrl !== undefined && String(b.imageUrl).trim()) {
      params.push(String(b.imageUrl).trim());
      updates.push(`image_url = $${params.length}`);
    }

    if (b.thumbnailUrl !== undefined && String(b.thumbnailUrl).trim()) {
      params.push(String(b.thumbnailUrl).trim());
      updates.push(`thumbnail_url = $${params.length}`);
    }

    if (b.imageTransform !== undefined) {
      if (!["none", "flip-180", "rotate-90"].includes(b.imageTransform)) {
        throw new AppError(400, "Invalid imageTransform value.");
      }
      params.push(b.imageTransform);
      updates.push(`image_transform = $${params.length}`);
    }

    if (updates.length === 0) {
      throw new AppError(400, "No valid product fields provided to update.");
    }

    updates.push("updated_at = NOW()");
    params.push(productId);

    const result = await query(
      `UPDATE products
       SET ${updates.join(", ")}
       WHERE id = $${params.length}
       RETURNING *`,
      params
    );

    if (result.rows.length === 0) {
      throw new AppError(404, "Product not found.");
    }

    return res.json({ product: formatProduct(result.rows[0]) });
  } catch (err) {
    return next(err);
  }
});

// POST /api/admin/products/:sku/revert-image — Restore previous image or seeded default
router.post("/products/:sku/revert-image", async (req, res, next) => {
  const sku = String(req.params.sku || "").trim().toUpperCase();

  try {
    if (!sku) {
      throw new AppError(400, "Product SKU is required.");
    }

    const client = await pool.connect();
    try {
      await client.query("BEGIN");

      const currentRes = await client.query(
        `SELECT * FROM products WHERE UPPER(sku) = $1 FOR UPDATE`,
        [sku]
      );

      if (currentRes.rows.length === 0) {
        throw new AppError(404, "Product not found.");
      }

      const current = currentRes.rows[0];
      const seededDefault = SEEDED_DEFAULT_IMAGES[sku] || null;

      let targetImageUrl = null;
      let targetThumbUrl = null;
      let targetTransform = "none";
      let revertedTo = null;

      if (current.previous_image_url) {
        targetImageUrl = current.previous_image_url;
        targetThumbUrl = current.previous_thumbnail_url || current.previous_image_url;
        targetTransform =
          current.previous_image_transform ||
          (seededDefault && targetImageUrl === seededDefault.imageUrl
            ? seededDefault.imageTransform
            : "none");
        revertedTo = "previous";
      } else if (seededDefault) {
        targetImageUrl = seededDefault.imageUrl;
        targetThumbUrl = seededDefault.thumbnailUrl;
        targetTransform = seededDefault.imageTransform;
        revertedTo = "default";
      } else {
        throw new AppError(400, "No previous or default image is available for this product.");
      }

      const updatedRes = await client.query(
        `UPDATE products
         SET image_url = $1,
             thumbnail_url = $2,
             image_transform = $3,
             previous_image_url = NULL,
             previous_thumbnail_url = NULL,
             previous_image_transform = NULL,
             updated_at = NOW()
         WHERE id = $4
         RETURNING *`,
        [targetImageUrl, targetThumbUrl, targetTransform, current.id]
      );

      await client.query("COMMIT");

      return res.json({
        product: formatProduct(updatedRes.rows[0]),
        revertedTo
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

// DELETE /api/admin/products/:id — Delete product from PostgreSQL & remove R2 images
router.delete("/products/:id", async (req, res, next) => {
  const productId = Number.parseInt(req.params.id, 10);

  try {
    if (!Number.isInteger(productId) || productId <= 0) {
      throw new AppError(400, "Invalid product ID.");
    }

    const client = await pool.connect();
    let deletedRow = null;
    try {
      await client.query("BEGIN");

      const existingRes = await client.query(
        `SELECT * FROM products WHERE id = $1 FOR UPDATE`,
        [productId]
      );

      if (existingRes.rows.length === 0) {
        throw new AppError(404, "Product not found.");
      }

      deletedRow = existingRes.rows[0];

      // Preserve historical order_items snapshots while detaching FK reference cleanly
      await client.query(
        `UPDATE order_items SET product_id = NULL WHERE product_id = $1`,
        [productId]
      );

      await client.query(`DELETE FROM products WHERE id = $1`, [productId]);
      await client.query("COMMIT");
    } catch (err) {
      await client.query("ROLLBACK");
      throw err;
    } finally {
      client.release();
    }

    // Remove associated -main.webp and -thumb.webp objects from R2 (and non-seeded local files)
    const cleanup = await deleteProductAssets([
      deletedRow.image_url,
      deletedRow.thumbnail_url,
      deletedRow.previous_image_url,
      deletedRow.previous_thumbnail_url
    ]);

    return res.json({
      deleted: true,
      id: deletedRow.id,
      sku: deletedRow.sku,
      name: deletedRow.name,
      deletedAssets: cleanup
    });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/inquiries — View tagged Software Solutions & General Help submissions
router.get("/inquiries", async (req, res, next) => {
  try {
    const typeFilter = String(req.query.type || "").trim().toLowerCase();
    const statusFilter = String(req.query.status || "").trim().toLowerCase();
    const conditions = [];
    const params = [];

    if (["software_solution", "general_help"].includes(typeFilter)) {
      params.push(typeFilter);
      conditions.push(`inquiry_type = $${params.length}`);
    }

    if (["new", "contacted", "closed"].includes(statusFilter)) {
      params.push(statusFilter);
      conditions.push(`status = $${params.length}`);
    }

    const where = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
    const result = await query(
      `SELECT * FROM inquiries ${where} ORDER BY created_at DESC LIMIT 200`,
      params
    );

    const inquiries = result.rows.map((row) => ({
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
    }));

    return res.json({ inquiries });
  } catch (err) {
    return next(err);
  }
});

// PATCH /api/admin/inquiries/:id/status — Update status (new, contacted, closed)
router.patch("/inquiries/:id/status", async (req, res, next) => {
  const inquiryId = Number.parseInt(req.params.id, 10);
  const status = String((req.body && req.body.status) || "").trim().toLowerCase();

  try {
    if (!Number.isInteger(inquiryId) || inquiryId <= 0) {
      throw new AppError(400, "Invalid inquiry ID.");
    }
    if (!["new", "contacted", "closed"].includes(status)) {
      throw new AppError(400, "Status must be 'new', 'contacted', or 'closed'.");
    }

    const result = await query(
      `UPDATE inquiries SET status = $1 WHERE id = $2 RETURNING *`,
      [status, inquiryId]
    );

    if (result.rows.length === 0) {
      throw new AppError(404, "Inquiry not found.");
    }

    const row = result.rows[0];
    return res.json({
      inquiry: {
        id: row.id,
        inquiryType: row.inquiry_type,
        serviceCategory: row.service_category,
        email: row.email,
        status: row.status
      }
    });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/admin/inquiries/:id — Permanently remove an inquiry / quote record
router.delete("/inquiries/:id", async (req, res, next) => {
  const inquiryId = Number.parseInt(req.params.id, 10);

  try {
    if (!Number.isInteger(inquiryId) || inquiryId <= 0) {
      throw new AppError(400, "Invalid inquiry ID.");
    }

    const result = await query(`DELETE FROM inquiries WHERE id = $1 RETURNING id`, [inquiryId]);
    if (result.rows.length === 0) {
      throw new AppError(404, "Inquiry not found.");
    }

    return res.json({ deleted: true, id: inquiryId });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/promos — List all promo / sale codes
router.get("/promos", async (req, res, next) => {
  try {
    const result = await query(
      `SELECT * FROM promo_codes ORDER BY is_active DESC, created_at DESC LIMIT 100`
    );
    return res.json({ promos: result.rows.map(formatPromo) });
  } catch (err) {
    return next(err);
  }
});

// POST /api/admin/promos — Create a new promo / sale code
router.post("/promos", async (req, res, next) => {
  const b = req.body || {};
  try {
    const code = normalizePromoCode(b.code);
    const discountType = String(b.discountType || "percent").trim().toLowerCase();
    const discountValue = Number.parseInt(b.discountValue, 10);
    const minSubtotal =
      b.minSubtotal === undefined || b.minSubtotal === null || String(b.minSubtotal).trim() === ""
        ? 0
        : Number.parseInt(b.minSubtotal, 10);
    const isActive = b.isActive !== false;

    if (!code || !/^[A-Z0-9_-]{2,32}$/.test(code)) {
      throw new AppError(
        400,
        "Promo code must be 2–32 letters, numbers, hyphens, or underscores (no spaces)."
      );
    }
    if (!["percent", "fixed"].includes(discountType)) {
      throw new AppError(400, "Discount type must be 'percent' or 'fixed'.");
    }
    if (!Number.isInteger(discountValue) || discountValue <= 0) {
      throw new AppError(400, "Discount value must be a positive whole number.");
    }
    if (discountType === "percent" && discountValue > 100) {
      throw new AppError(400, "Percentage discount cannot exceed 100%.");
    }
    if (!Number.isInteger(minSubtotal) || minSubtotal < 0) {
      throw new AppError(400, "Minimum subtotal must be 0 or a positive integer in BDT.");
    }

    const result = await query(
      `INSERT INTO promo_codes (code, discount_type, discount_value, min_subtotal, is_active)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING *`,
      [code, discountType, discountValue, minSubtotal, isActive]
    );

    return res.status(201).json({ promo: formatPromo(result.rows[0]) });
  } catch (err) {
    if (err && err.code === "23505") {
      return next(new AppError(409, "A promo code with that name already exists."));
    }
    return next(err);
  }
});

// PATCH /api/admin/promos/:id — Toggle active/inactive or update discount value
router.patch("/promos/:id", async (req, res, next) => {
  const promoId = Number.parseInt(req.params.id, 10);
  const b = req.body || {};

  try {
    if (!Number.isInteger(promoId) || promoId <= 0) {
      throw new AppError(400, "Invalid promo code ID.");
    }

    const updates = [];
    const params = [];

    if (b.isActive !== undefined) {
      params.push(Boolean(b.isActive));
      updates.push(`is_active = $${params.length}`);
    }
    if (b.discountValue !== undefined) {
      const val = Number.parseInt(b.discountValue, 10);
      if (!Number.isInteger(val) || val <= 0) {
        throw new AppError(400, "Discount value must be a positive integer.");
      }
      params.push(val);
      updates.push(`discount_value = $${params.length}`);
    }
    if (b.minSubtotal !== undefined) {
      const minSub = Number.parseInt(b.minSubtotal, 10);
      if (!Number.isInteger(minSub) || minSub < 0) {
        throw new AppError(400, "Minimum subtotal must be 0 or greater.");
      }
      params.push(minSub);
      updates.push(`min_subtotal = $${params.length}`);
    }

    if (updates.length === 0) {
      throw new AppError(400, "No valid fields provided to update promo code.");
    }

    updates.push("updated_at = NOW()");
    params.push(promoId);

    const result = await query(
      `UPDATE promo_codes SET ${updates.join(", ")} WHERE id = $${params.length} RETURNING *`,
      params
    );

    if (result.rows.length === 0) {
      throw new AppError(404, "Promo code not found.");
    }

    return res.json({ promo: formatPromo(result.rows[0]) });
  } catch (err) {
    return next(err);
  }
});

// DELETE /api/admin/promos/:id — Permanently delete a promo code
router.delete("/promos/:id", async (req, res, next) => {
  const promoId = Number.parseInt(req.params.id, 10);

  try {
    if (!Number.isInteger(promoId) || promoId <= 0) {
      throw new AppError(400, "Invalid promo code ID.");
    }

    const result = await query(
      `DELETE FROM promo_codes WHERE id = $1 RETURNING id, code`,
      [promoId]
    );
    if (result.rows.length === 0) {
      throw new AppError(404, "Promo code not found.");
    }

    return res.json({ deleted: true, id: result.rows[0].id, code: result.rows[0].code });
  } catch (err) {
    return next(err);
  }
});

// GET /api/admin/settings/payment — Read live bKash Send Money configuration
router.get("/settings/payment", async (req, res, next) => {
  try {
    const bkash = await getBkashConfigAsync();
    return res.json({
      bkashNumber: bkash.number,
      bkashAccountType: bkash.accountType,
      bkashConfigured: bkash.isConfigured,
      source: bkash.source,
      envFallbackConfigured: Boolean(bkash.envFallbackConfigured)
    });
  } catch (err) {
    return next(err);
  }
});

// PUT /api/admin/settings/payment — Save or clear the bKash Send Money number in DB
router.put("/settings/payment", async (req, res, next) => {
  const body = req.body || {};
  const rawNumber = String(body.bkashNumber || "").trim();
  const accountType =
    String(body.bkashAccountType || "Personal (Send Money)").trim().slice(0, 80) ||
    "Personal (Send Money)";

  try {
    let numberToStore = "";
    if (rawNumber) {
      const validNumber = parseValidBkashNumber(rawNumber);
      if (!validNumber) {
        throw new AppError(
          400,
          "Enter a valid 11-digit Bangladesh bKash number (e.g. 01712345678), or leave blank to hide bKash at checkout."
        );
      }
      numberToStore = validNumber;
    }

    await query(
      `INSERT INTO site_settings (key, value, updated_at)
       VALUES ('bkash_number', $1, NOW())
       ON CONFLICT (key) DO UPDATE
       SET value = EXCLUDED.value, updated_at = NOW()`,
      [numberToStore]
    );

    await query(
      `INSERT INTO site_settings (key, value, updated_at)
       VALUES ('bkash_account_type', $1, NOW())
       ON CONFLICT (key) DO UPDATE
       SET value = EXCLUDED.value, updated_at = NOW()`,
      [accountType]
    );

    const updated = await getBkashConfigAsync();
    return res.json({
      bkashNumber: updated.number,
      bkashAccountType: updated.accountType,
      bkashConfigured: updated.isConfigured,
      source: updated.source
    });
  } catch (err) {
    return next(err);
  }
});

module.exports = router;
