"use strict";

const RESEND_ENDPOINT = "https://api.resend.com/emails";
const DEFAULT_COMPANY_EMAIL = "dodomi.ltd@gmail.com";
const DEFAULT_FROM_EMAIL = "Dodomi Ventures <onboarding@resend.dev>";
const REQUEST_TIMEOUT_MS = 10000;

function escapeHtml(str) {
  return String(str == null ? "" : str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatBDT(amount) {
  return `৳${Number(amount || 0).toLocaleString("en-BD")}`;
}

function getEmailConfig() {
  const apiKey = String(process.env.RESEND_API_KEY || "").trim();
  const rawTo = String(process.env.COMPANY_EMAIL || DEFAULT_COMPANY_EMAIL).trim();
  const to = rawTo
    .split(",")
    .map((addr) => addr.trim())
    .filter(Boolean);
  const from = String(process.env.FROM_EMAIL || DEFAULT_FROM_EMAIL).trim() || DEFAULT_FROM_EMAIL;

  return {
    apiKey,
    to: to.length > 0 ? to : [DEFAULT_COMPANY_EMAIL],
    from,
    isConfigured: Boolean(apiKey)
  };
}

function getFormspreeEndpoint() {
  return String(process.env.FORMSPREE_ENDPOINT || "").trim();
}

/**
 * Forwards structured order or inquiry data asynchronously to FORMSPREE_ENDPOINT
 * (when configured in env) with Accept: application/json. Never throws.
 */
async function forwardToFormspree(payload, label) {
  const endpoint = getFormspreeEndpoint();
  if (!endpoint) {
    return { sent: false, skipped: true, reason: "missing_formspree_endpoint" };
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(endpoint, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    if (!response.ok) {
      const bodyText = await response.text().catch(() => "");
      console.error(
        `[formspree] Error forwarding ${label} (HTTP ${response.status}): ${bodyText || response.statusText}`
      );
      return { sent: false, status: response.status, error: bodyText || response.statusText };
    }

    console.log(`[formspree] Forwarded ${label} successfully.`);
    return { sent: true };
  } catch (err) {
    const reason = err && err.name === "AbortError" ? "Request timed out" : err.message;
    console.error(`[formspree] Failed forwarding ${label}: ${reason}`);
    return { sent: false, error: reason };
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Sends an email via the Resend HTTP API (https://api.resend.com/emails).
 * Safe to invoke fire-and-forget: never throws unhandled errors and logs clearly.
 */
async function sendResendEmail({ subject, html, text, replyTo, to: overrideTo }) {
  const cfg = getEmailConfig();
  const recipients =
    Array.isArray(overrideTo) && overrideTo.length > 0
      ? overrideTo
      : typeof overrideTo === "string" && overrideTo.trim()
        ? [overrideTo.trim()]
        : cfg.to;

  if (!cfg.apiKey) {
    console.warn(
      `[email] Skipped "${subject}" — RESEND_API_KEY is not set. Configure RESEND_API_KEY, COMPANY_EMAIL, and FROM_EMAIL in Railway.`
    );
    return { sent: false, skipped: true, reason: "missing_api_key" };
  }

  const payload = {
    from: cfg.from,
    to: recipients,
    subject,
    html,
    text
  };

  if (replyTo && String(replyTo).trim()) {
    payload.reply_to = String(replyTo).trim();
  }

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(RESEND_ENDPOINT, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cfg.apiKey}`,
        "Content-Type": "application/json",
        Accept: "application/json"
      },
      body: JSON.stringify(payload),
      signal: controller.signal
    });

    const rawBody = await response.text();
    let parsed = null;
    try {
      parsed = rawBody ? JSON.parse(rawBody) : null;
    } catch (_) {
      parsed = null;
    }

    if (!response.ok) {
      const detail = (parsed && (parsed.message || parsed.error)) || rawBody || response.statusText;
      console.error(
        `[email] Resend API error (HTTP ${response.status}) for "${subject}": ${detail}`
      );
      return { sent: false, status: response.status, error: detail };
    }

    const emailId = parsed && parsed.id ? parsed.id : "unknown";
    console.log(
      `[email] Sent "${subject}" to ${recipients.join(", ")} (Resend ID: ${emailId})`
    );
    return { sent: true, id: emailId, to: recipients };
  } catch (err) {
    const reason = err && err.name === "AbortError" ? "Request timed out" : err.message;
    console.error(`[email] Failed to send "${subject}": ${reason}`);
    return { sent: false, error: reason };
  } finally {
    clearTimeout(timer);
  }
}

function buildOrderEmailContent(order) {
  const paymentLabel =
    order.paymentMethod === "bkash" ? "bKash Send Money" : "Cash on Delivery (COD)";
  const zoneLabel = order.deliveryZoneLabel || order.deliveryZone || "Standard";
  const items = Array.isArray(order.items) ? order.items : [];
  const createdText = order.createdAt
    ? new Date(order.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" }) + " (BST)"
    : new Date().toLocaleString("en-GB", { timeZone: "Asia/Dhaka" }) + " (BST)";

  const subject = `[New Order ${order.orderNumber}] ${formatBDT(order.totalAmount)} — ${order.customerName} (${paymentLabel})`;

  const itemRowsHtml = items
    .map(
      (item) => `
      <tr>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e0dd;font-family:monospace;font-size:12px;">${escapeHtml(item.sku)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e0dd;">${escapeHtml(item.name)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e0dd;text-align:right;">${formatBDT(item.unitPrice)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e0dd;text-align:center;">${Number(item.quantity || 0)}</td>
        <td style="padding:8px 10px;border-bottom:1px solid #e5e0dd;text-align:right;font-weight:600;">${formatBDT(item.lineTotal)}</td>
      </tr>`
    )
    .join("");

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:640px;margin:0 auto;color:#1b1415;background:#ffffff;border:1px solid #e5e0dd;border-radius:6px;overflow:hidden;">
      <div style="background:#403030;color:#faf5f2;padding:18px 24px;">
        <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#ffdfd1;">DODOMI VENTURES LIMITED · GOODS ORDER ALERT</div>
        <h2 style="margin:6px 0 0;font-size:20px;font-weight:600;color:#faf5f2;">New Order ${escapeHtml(order.orderNumber)}</h2>
      </div>
      <div style="padding:22px 24px;font-size:14px;line-height:1.6;">
        <table style="width:100%;border-collapse:collapse;margin-bottom:18px;">
          <tr><td style="padding:4px 0;color:#6c5c58;width:150px;">Order Number</td><td style="padding:4px 0;font-weight:600;font-family:monospace;">${escapeHtml(order.orderNumber)}</td></tr>
          <tr><td style="padding:4px 0;color:#6c5c58;">Placed At</td><td style="padding:4px 0;">${escapeHtml(createdText)}</td></tr>
          <tr><td style="padding:4px 0;color:#6c5c58;">Customer Name</td><td style="padding:4px 0;font-weight:600;">${escapeHtml(order.customerName)}</td></tr>
          <tr><td style="padding:4px 0;color:#6c5c58;">Phone</td><td style="padding:4px 0;"><a href="tel:${escapeHtml(order.customerPhone)}" style="color:#403030;">${escapeHtml(order.customerPhone)}</a></td></tr>
          <tr><td style="padding:4px 0;color:#6c5c58;">Email</td><td style="padding:4px 0;">${order.customerEmail ? escapeHtml(order.customerEmail) : "Not provided"}</td></tr>
          <tr><td style="padding:4px 0;color:#6c5c58;">Delivery Zone</td><td style="padding:4px 0;">${escapeHtml(zoneLabel)} (${formatBDT(order.deliveryFee)})</td></tr>
          <tr><td style="padding:4px 0;color:#6c5c58;vertical-align:top;">Shipping Address</td><td style="padding:4px 0;">${escapeHtml(order.shippingAddress)}</td></tr>
          ${order.notes ? `<tr><td style="padding:4px 0;color:#6c5c58;vertical-align:top;">Delivery Note</td><td style="padding:4px 0;">${escapeHtml(order.notes)}</td></tr>` : ""}
          <tr><td style="padding:4px 0;color:#6c5c58;">Payment Method</td><td style="padding:4px 0;font-weight:600;">${escapeHtml(paymentLabel)} (${escapeHtml(String(order.paymentStatus || "").toUpperCase())})</td></tr>
        </table>

        <h3 style="margin:18px 0 8px;font-size:13px;letter-spacing:0.1em;text-transform:uppercase;color:#403030;">Order Items</h3>
        <table style="width:100%;border-collapse:collapse;font-size:13px;margin-bottom:16px;">
          <thead>
            <tr style="background:#f7f3f1;text-align:left;">
              <th style="padding:8px 10px;border-bottom:1px solid #d9d0cc;">SKU</th>
              <th style="padding:8px 10px;border-bottom:1px solid #d9d0cc;">Product</th>
              <th style="padding:8px 10px;border-bottom:1px solid #d9d0cc;text-align:right;">Price</th>
              <th style="padding:8px 10px;border-bottom:1px solid #d9d0cc;text-align:center;">Qty</th>
              <th style="padding:8px 10px;border-bottom:1px solid #d9d0cc;text-align:right;">Total</th>
            </tr>
          </thead>
          <tbody>
            ${itemRowsHtml}
          </tbody>
        </table>

        <table style="width:100%;max-width:280px;margin-left:auto;border-collapse:collapse;font-size:14px;">
          <tr><td style="padding:4px 0;color:#6c5c58;">Subtotal</td><td style="padding:4px 0;text-align:right;">${formatBDT(order.subtotal)}</td></tr>
          ${
            order.discountAmount > 0
              ? `<tr><td style="padding:4px 0;color:#403030;font-weight:600;">Discount${order.promoCode ? ` (${escapeHtml(order.promoCode)})` : ""}</td><td style="padding:4px 0;text-align:right;color:#403030;font-weight:600;">-${formatBDT(order.discountAmount)}</td></tr>`
              : ""
          }
          <tr><td style="padding:4px 0;color:#6c5c58;">Delivery (${escapeHtml(zoneLabel)})</td><td style="padding:4px 0;text-align:right;">${formatBDT(order.deliveryFee)}</td></tr>
          <tr><td style="padding:8px 0 0;border-top:2px solid #403030;font-weight:700;">Grand Total</td><td style="padding:8px 0 0;border-top:2px solid #403030;text-align:right;font-weight:700;font-size:16px;">${formatBDT(order.totalAmount)}</td></tr>
        </table>
      </div>
    </div>
  `;

  const itemsText = items
    .map(
      (i) => `- [${i.sku}] ${i.name} x ${i.quantity} @ ${formatBDT(i.unitPrice)} = ${formatBDT(i.lineTotal)}`
    )
    .join("\n");

  const text = [
    `DODOMI VENTURES LIMITED — NEW GOODS ORDER`,
    `Order Number: ${order.orderNumber}`,
    `Placed At: ${createdText}`,
    `Customer: ${order.customerName}`,
    `Phone: ${order.customerPhone}`,
    `Email: ${order.customerEmail || "Not provided"}`,
    `Delivery Zone: ${zoneLabel} (${formatBDT(order.deliveryFee)})`,
    `Address: ${order.shippingAddress}`,
    order.notes ? `Note: ${order.notes}` : null,
    `Payment Method: ${paymentLabel} (${String(order.paymentStatus || "").toUpperCase()})`,
    ``,
    `Items:`,
    itemsText,
    ``,
    `Subtotal: ${formatBDT(order.subtotal)}`,
    order.discountAmount > 0
      ? `Discount${order.promoCode ? ` (${order.promoCode})` : ""}: -${formatBDT(order.discountAmount)}`
      : null,
    `Delivery Fee: ${formatBDT(order.deliveryFee)}`,
    `Grand Total: ${formatBDT(order.totalAmount)}`
  ]
    .filter((line) => line !== null)
    .join("\n");

  return { subject, html, text, replyTo: order.customerEmail || undefined };
}

function buildInquiryEmailContent(inquiry) {
  const isLabs = inquiry.inquiryType === "software_solution";
  const divisionBadge = isLabs
    ? "DODOMI LABS · SOFTWARE QUOTE REQUEST"
    : "DODOMI GOODS · GENERAL HELP & SUPPORT";
  const heading = isLabs ? "New Software Quote Request" : "New General Help Inquiry";
  const subjectSuffix = isLabs
    ? inquiry.businessName
      ? ` — ${inquiry.businessName}`
      : ""
    : inquiry.orderNumber
      ? ` — ${inquiry.orderNumber}`
      : "";
  const subject = isLabs
    ? `[Labs Quote Request] ${inquiry.serviceCategory}${subjectSuffix}`
    : `[General Help] ${inquiry.serviceCategory}${subjectSuffix}`;

  const createdText = inquiry.createdAt
    ? new Date(inquiry.createdAt).toLocaleString("en-GB", { timeZone: "Asia/Dhaka" }) + " (BST)"
    : new Date().toLocaleString("en-GB", { timeZone: "Asia/Dhaka" }) + " (BST)";

  const rows = [
    ["Inquiry Type", isLabs ? "Software Solutions (Request a Quote)" : "General Help & Support"],
    [isLabs ? "Software Service" : "Help Topic", inquiry.serviceCategory],
    isLabs && inquiry.businessName ? ["Business / Brand", inquiry.businessName] : null,
    !isLabs && inquiry.orderNumber ? ["Order Number", inquiry.orderNumber] : null,
    inquiry.name ? ["Name", inquiry.name] : null,
    ["Email", inquiry.email],
    ["Phone / WhatsApp", inquiry.phone || "Not provided"],
    ["Submitted At", createdText]
  ].filter(Boolean);

  const rowsHtml = rows
    .map(
      ([label, val]) =>
        `<tr><td style="padding:5px 0;color:#6c5c58;width:160px;">${escapeHtml(label)}</td><td style="padding:5px 0;font-weight:500;">${escapeHtml(val)}</td></tr>`
    )
    .join("");

  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:640px;margin:0 auto;color:#1b1415;background:#ffffff;border:1px solid #e5e0dd;border-radius:6px;overflow:hidden;">
      <div style="background:#403030;color:#faf5f2;padding:18px 24px;">
        <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#ffdfd1;">${escapeHtml(divisionBadge)}</div>
        <h2 style="margin:6px 0 0;font-size:20px;font-weight:600;color:#faf5f2;">${escapeHtml(heading)}</h2>
      </div>
      <div style="padding:22px 24px;font-size:14px;line-height:1.6;">
        <table style="width:100%;border-collapse:collapse;margin-bottom:18px;">
          ${rowsHtml}
        </table>
        <div style="padding:14px 16px;background:#f7f3f1;border-left:3px solid #403030;border-radius:4px;">
          <div style="font-size:11px;letter-spacing:0.1em;text-transform:uppercase;color:#6c5c58;margin-bottom:6px;">Message</div>
          <div style="white-space:pre-wrap;">${escapeHtml(inquiry.message)}</div>
        </div>
      </div>
    </div>
  `;

  const text = [
    divisionBadge,
    ...rows.map(([label, val]) => `${label}: ${val}`),
    ``,
    `Message:`,
    inquiry.message
  ].join("\n");

  return { subject, html, text, replyTo: inquiry.email };
}

async function notifyNewOrder(order) {
  const email = buildOrderEmailContent(order);
  const itemsList = (Array.isArray(order.items) ? order.items : [])
    .map((i) => `${i.sku} ${i.name} x${i.quantity} (${formatBDT(i.lineTotal)})`)
    .join("; ");

  const formspreePayload = {
    type: "goods_order",
    _subject: email.subject,
    order_number: order.orderNumber,
    customer_name: order.customerName,
    customer_phone: order.customerPhone,
    email: order.customerEmail || "no-reply@dodomi.local",
    delivery_zone: order.deliveryZoneLabel || order.deliveryZone,
    shipping_address: order.shippingAddress,
    notes: order.notes || "",
    payment_method: order.paymentMethod === "bkash" ? "bKash Send Money" : "Cash on Delivery (COD)",
    subtotal: formatBDT(order.subtotal),
    promo_code: order.promoCode || "",
    discount: order.discountAmount > 0 ? `-${formatBDT(order.discountAmount)}` : "৳0",
    delivery_fee: formatBDT(order.deliveryFee),
    grand_total: formatBDT(order.totalAmount),
    items: itemsList
  };

  const [resendRes, formspreeRes] = await Promise.all([
    sendResendEmail(email),
    forwardToFormspree(formspreePayload, `order ${order.orderNumber}`)
  ]);
  return { ...resendRes, formspree: formspreeRes };
}

async function notifyNewInquiry(inquiry) {
  const email = buildInquiryEmailContent(inquiry);
  const formspreePayload = {
    inquiry_type: inquiry.inquiryType,
    _subject: email.subject,
    category: inquiry.serviceCategory,
    business_name: inquiry.businessName || "",
    order_number: inquiry.orderNumber || "",
    name: inquiry.name || "",
    email: inquiry.email,
    phone: inquiry.phone || "",
    message: inquiry.message
  };

  const [resendRes, formspreeRes] = await Promise.all([
    sendResendEmail(email),
    forwardToFormspree(formspreePayload, `${inquiry.inquiryType} inquiry #${inquiry.id || ""}`)
  ]);
  return { ...resendRes, formspree: formspreeRes };
}

async function notifyBkashVerification(data) {
  const subject = `[bKash TrxID Submitted] ${data.orderNumber} — ${data.transactionId} (${formatBDT(data.paidAmount)})`;
  const amountMatches = Number(data.paidAmount) === Number(data.orderTotal);
  const html = `
    <div style="font-family:Inter,Arial,sans-serif;max-width:600px;margin:0 auto;color:#1b1415;background:#ffffff;border:1px solid #e5e0dd;border-radius:6px;overflow:hidden;">
      <div style="background:#403030;color:#faf5f2;padding:18px 24px;">
        <div style="font-size:11px;letter-spacing:0.14em;text-transform:uppercase;color:#ffdfd1;">DODOMI GOODS · BKASH VERIFICATION</div>
        <h2 style="margin:6px 0 0;font-size:19px;font-weight:600;color:#faf5f2;">TrxID Submitted for ${escapeHtml(data.orderNumber)}</h2>
      </div>
      <div style="padding:20px 24px;font-size:14px;line-height:1.6;">
        <p style="margin:0 0 12px;">A customer submitted a bKash Send Money Transaction ID for review in Admin Console:</p>
        <table style="width:100%;border-collapse:collapse;">
          <tr><td style="padding:4px 0;color:#6c5c58;width:150px;">Order Number</td><td style="padding:4px 0;font-family:monospace;font-weight:600;">${escapeHtml(data.orderNumber)}</td></tr>
          <tr><td style="padding:4px 0;color:#6c5c58;">Customer</td><td style="padding:4px 0;">${escapeHtml(data.customerName)} (${escapeHtml(data.customerPhone)})</td></tr>
          <tr><td style="padding:4px 0;color:#6c5c58;">Sender bKash</td><td style="padding:4px 0;font-family:monospace;">${escapeHtml(data.senderNumber)}</td></tr>
          <tr><td style="padding:4px 0;color:#6c5c58;">Transaction ID</td><td style="padding:4px 0;font-family:monospace;font-weight:700;">${escapeHtml(data.transactionId)}</td></tr>
          <tr><td style="padding:4px 0;color:#6c5c58;">Paid vs Total</td><td style="padding:4px 0;font-weight:600;">${formatBDT(data.paidAmount)} / ${formatBDT(data.orderTotal)} (${amountMatches ? "Exact Match" : "Amount Mismatch"})</td></tr>
        </table>
      </div>
    </div>
  `;
  const text = [
    `bKash TrxID Submitted for ${data.orderNumber}`,
    `Customer: ${data.customerName} (${data.customerPhone})`,
    `Sender bKash: ${data.senderNumber}`,
    `TrxID: ${data.transactionId}`,
    `Paid: ${formatBDT(data.paidAmount)} vs Order Total: ${formatBDT(data.orderTotal)} (${amountMatches ? "Exact Match" : "Amount Mismatch"})`
  ].join("\n");

  return sendResendEmail({ subject, html, text });
}

module.exports = {
  getEmailConfig,
  getFormspreeEndpoint,
  forwardToFormspree,
  sendResendEmail,
  buildOrderEmailContent,
  buildInquiryEmailContent,
  notifyNewOrder,
  notifyNewInquiry,
  notifyBkashVerification
};
