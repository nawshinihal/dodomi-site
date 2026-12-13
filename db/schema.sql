-- ==========================================================================
-- DODOMI VENTURES LIMITED (LABS & GOODS) — PostgreSQL Schema
-- ==========================================================================

CREATE TABLE IF NOT EXISTS products (
  id SERIAL PRIMARY KEY,
  sku VARCHAR(32) UNIQUE NOT NULL,
  slug VARCHAR(64) UNIQUE NOT NULL,
  group_key VARCHAR(64) NOT NULL,
  name VARCHAR(140) NOT NULL,
  variant_label VARCHAR(64),
  category VARCHAR(64) NOT NULL DEFAULT 'Pet Supplies',
  subcategory VARCHAR(64) NOT NULL DEFAULT 'Food & Treats',
  size_label VARCHAR(48) NOT NULL,
  price INTEGER NOT NULL CHECK (price >= 0),
  compare_at_price INTEGER CHECK (compare_at_price IS NULL OR compare_at_price >= 0),
  stock_qty INTEGER NOT NULL DEFAULT 0 CHECK (stock_qty >= 0),
  image_url TEXT NOT NULL,
  thumbnail_url TEXT,
  previous_image_url TEXT,
  previous_thumbnail_url TEXT,
  previous_image_transform VARCHAR(24),
  image_transform VARCHAR(24) NOT NULL DEFAULT 'none'
    CHECK (image_transform IN ('none', 'flip-180', 'rotate-90')),
  summary TEXT NOT NULL,
  composition_label VARCHAR(80) NOT NULL DEFAULT 'Product Details',
  composition TEXT NOT NULL DEFAULT '',
  usage_label VARCHAR(80) NOT NULL DEFAULT 'Usage Guide',
  usage_guide TEXT NOT NULL DEFAULT '',
  specs_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  benefits_json JSONB NOT NULL DEFAULT '[]'::jsonb,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  sort_order INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Safe idempotent migrations for existing databases
ALTER TABLE products ADD COLUMN IF NOT EXISTS subcategory VARCHAR(64) NOT NULL DEFAULT 'Food & Treats';
ALTER TABLE products ADD COLUMN IF NOT EXISTS compare_at_price INTEGER;
ALTER TABLE products ADD COLUMN IF NOT EXISTS thumbnail_url TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS previous_image_url TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS previous_thumbnail_url TEXT;
ALTER TABLE products ADD COLUMN IF NOT EXISTS previous_image_transform VARCHAR(24);

CREATE TABLE IF NOT EXISTS orders (
  id SERIAL PRIMARY KEY,
  order_number VARCHAR(32) UNIQUE NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  customer_phone VARCHAR(32) NOT NULL,
  customer_email VARCHAR(160),
  shipping_address TEXT NOT NULL,
  delivery_zone VARCHAR(32) NOT NULL
    CHECK (delivery_zone IN ('inside_rajshahi', 'outside_rajshahi')),
  notes TEXT,
  payment_method VARCHAR(24) NOT NULL
    CHECK (payment_method IN ('cod', 'bkash')),
  payment_status VARCHAR(24) NOT NULL DEFAULT 'pending'
    CHECK (payment_status IN ('pending', 'submitted', 'verified', 'rejected', 'cod_due', 'paid')),
  order_status VARCHAR(24) NOT NULL DEFAULT 'pending'
    CHECK (order_status IN ('pending', 'confirmed', 'packing', 'shipped', 'delivered', 'cancelled')),
  subtotal INTEGER NOT NULL CHECK (subtotal >= 0),
  promo_code VARCHAR(32),
  discount_amount INTEGER NOT NULL DEFAULT 0 CHECK (discount_amount >= 0),
  delivery_fee INTEGER NOT NULL CHECK (delivery_fee >= 0),
  total_amount INTEGER NOT NULL CHECK (total_amount >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE orders ADD COLUMN IF NOT EXISTS promo_code VARCHAR(32);
ALTER TABLE orders ADD COLUMN IF NOT EXISTS discount_amount INTEGER NOT NULL DEFAULT 0;

CREATE TABLE IF NOT EXISTS promo_codes (
  id SERIAL PRIMARY KEY,
  code VARCHAR(32) UNIQUE NOT NULL,
  discount_type VARCHAR(16) NOT NULL
    CHECK (discount_type IN ('percent', 'fixed')),
  discount_value INTEGER NOT NULL CHECK (discount_value > 0),
  min_subtotal INTEGER NOT NULL DEFAULT 0 CHECK (min_subtotal >= 0),
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  usage_count INTEGER NOT NULL DEFAULT 0 CHECK (usage_count >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS order_items (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id INTEGER REFERENCES products(id) ON DELETE SET NULL,
  sku_snapshot VARCHAR(32) NOT NULL,
  product_name_snapshot VARCHAR(160) NOT NULL,
  unit_price INTEGER NOT NULL CHECK (unit_price >= 0),
  quantity INTEGER NOT NULL CHECK (quantity > 0),
  line_total INTEGER NOT NULL CHECK (line_total >= 0)
);

CREATE TABLE IF NOT EXISTS payment_verifications (
  id SERIAL PRIMARY KEY,
  order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  provider VARCHAR(24) NOT NULL DEFAULT 'bkash'
    CHECK (provider IN ('bkash')),
  sender_number VARCHAR(32) NOT NULL,
  transaction_id VARCHAR(64) UNIQUE NOT NULL,
  paid_amount INTEGER NOT NULL CHECK (paid_amount > 0),
  status VARCHAR(24) NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'approved', 'rejected')),
  verified_by VARCHAR(80),
  verification_note TEXT,
  submitted_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  verified_at TIMESTAMPTZ
);

-- Indexes for storefront & admin queries
CREATE INDEX IF NOT EXISTS idx_products_group_active
  ON products (group_key, is_active, sort_order);

CREATE INDEX IF NOT EXISTS idx_products_category_active
  ON products (category, subcategory, is_active, sort_order);

CREATE INDEX IF NOT EXISTS idx_orders_number
  ON orders (order_number);

CREATE INDEX IF NOT EXISTS idx_orders_status_created
  ON orders (order_status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_orders_payment_status
  ON orders (payment_status, created_at DESC);

CREATE INDEX IF NOT EXISTS idx_order_items_order_id
  ON order_items (order_id);

CREATE INDEX IF NOT EXISTS idx_payment_verifications_order_id
  ON payment_verifications (order_id);

CREATE INDEX IF NOT EXISTS idx_payment_verifications_status
  ON payment_verifications (status, submitted_at DESC);

CREATE TABLE IF NOT EXISTS inquiries (
  id SERIAL PRIMARY KEY,
  inquiry_type VARCHAR(32) NOT NULL
    CHECK (inquiry_type IN ('software_solution', 'general_help')),
  service_category VARCHAR(80) NOT NULL,
  name VARCHAR(120),
  email VARCHAR(160) NOT NULL,
  phone VARCHAR(32),
  business_name VARCHAR(140),
  order_number VARCHAR(32),
  message TEXT NOT NULL,
  status VARCHAR(24) NOT NULL DEFAULT 'new'
    CHECK (status IN ('new', 'contacted', 'closed')),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_inquiries_type_created
  ON inquiries (inquiry_type, created_at DESC);

CREATE TABLE IF NOT EXISTS site_settings (
  key VARCHAR(64) PRIMARY KEY,
  value TEXT NOT NULL DEFAULT '',
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
