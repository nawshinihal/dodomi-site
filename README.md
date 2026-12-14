# Dodomi Ventures Limited (`dodomi-site`)

Official e-commerce storefront and admin console for **Dodomi LABS & GOODS**, built with a lightweight full-stack Node.js, PostgreSQL, and Cloudflare R2 architecture.

**Live Site:** [https://dodomiltd.com](https://dodomiltd.com)

## Features

- **Storefront & Catalog:** Responsive product catalog with category filtering, promo discounts, and compare-at pricing.
- **Admin Dashboard (`/admin`):** Full inventory management, order tracking, order deletion, and WebP image uploads.
- **Media Storage:** Direct image upload integration backed by Cloudflare R2 object storage.
- **Policies & Legal:** Unified Terms and Privacy Policy pages (`/terms`, `/privacy`).

## Tech Stack

- **Backend:** Node.js, Express
- **Frontend:** Vanilla HTML, CSS, JavaScript
- **Database:** PostgreSQL (`db/`)
- **Object Storage:** Cloudflare R2
- **Hosting & DNS:** Railway + Porkbun (`dodomiltd.com`)

## Project Structure

```text
├── db/             # Database schema and SQL queries
├── public/         # Static frontend assets (HTML, CSS, JS, icons)
├── scripts/        # Utility and asset scripts
├── src/            # Server routes, API controllers, and R2 upload logic
├── .env.example    # Environment variable template
└── package.json    # Dependencies and start scripts
