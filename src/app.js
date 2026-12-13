"use strict";

const path = require("path");
const express = require("express");
const helmet = require("helmet");

const healthRoutes = require("./routes/health");
const configRoutes = require("./routes/config");
const { router: productsRoutes } = require("./routes/products");
const { router: promosRoutes } = require("./routes/promos");
const ordersRoutesObj = require("./routes/orders");
const ordersRoutes = ordersRoutesObj.router;
const paymentsRoutes = require("./routes/payments");
const inquiriesRoutes = require("./routes/inquiries");
const adminRoutes = require("./routes/admin");
const { errorHandler } = require("./middleware/errorHandler");

const app = express();
const PUBLIC_DIR = path.join(__dirname, "..", "public");

// Railway runs behind a reverse proxy; trust the first proxy for accurate client IP rate limiting
app.set("trust proxy", 1);

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'", "https://fonts.googleapis.com"],
        fontSrc: ["'self'", "https://fonts.gstatic.com", "data:"],
        imgSrc: ["'self'", "data:", "https:"],
        connectSrc: ["'self'", "https://formspree.io"],
        formAction: ["'self'", "https://formspree.io"]
      }
    },
    crossOriginEmbedderPolicy: false
  })
);

app.use(express.json({ limit: "100kb" }));
app.use(express.urlencoded({ extended: false, limit: "50kb" }));

// API Routes
app.use("/api/health", healthRoutes);
app.use("/api/config", configRoutes);
app.use("/api/products", productsRoutes);
app.use("/api/promos", promosRoutes);
app.use("/api/orders", ordersRoutes);
app.use("/api/orders", paymentsRoutes);
app.use("/api/inquiries", inquiriesRoutes);
app.use("/api/admin", adminRoutes);

// Return JSON 404 for unknown API paths
app.use("/api", (req, res) => {
  res.status(404).json({ error: "API endpoint not found." });
});

// Dedicated division & policy page routes
app.get(["/labs", "/labs/"], (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "labs", "index.html"));
});

app.get(["/shop", "/shop/"], (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "shop", "index.html"));
});

app.get(["/returns", "/returns/"], (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "policies", "returns.html"));
});

app.get(["/privacy", "/privacy/"], (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "policies", "privacy.html"));
});

app.get(["/terms", "/terms/"], (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "policies", "terms.html"));
});

// Clean /admin shortcut to admin dashboard
app.get(["/admin", "/admin/"], (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "admin.html"));
});

// Serve static frontend files in production & development
app.use(
  express.static(PUBLIC_DIR, {
    extensions: ["html"],
    maxAge: process.env.NODE_ENV === "production" ? "1d" : 0
  })
);

// Fallback for non-API GET routes
app.get("*", (req, res) => {
  res.sendFile(path.join(PUBLIC_DIR, "index.html"));
});

app.use(errorHandler);

module.exports = app;
