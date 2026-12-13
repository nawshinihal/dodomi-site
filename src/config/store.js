"use strict";

const { query } = require("./db");
const { CATALOG_TAXONOMY } = require("./catalogTaxonomy");

const DELIVERY_ZONES = {
  inside_rajshahi: {
    id: "inside_rajshahi",
    label: "Inside Rajshahi",
    fee: 70
  },
  outside_rajshahi: {
    id: "outside_rajshahi",
    label: "Outside Rajshahi",
    fee: 130
  }
};

const PAYMENT_METHODS = ["cod", "bkash"];

function normalizePhone(raw) {
  const digits = String(raw || "").replace(/[^\d]/g, "");
  if (digits.startsWith("8801") && digits.length === 13) {
    return digits.slice(2);
  }
  if (digits.startsWith("88001") && digits.length === 14) {
    return digits.slice(3);
  }
  if (digits.startsWith("881") && digits.length === 12) {
    return "0" + digits.slice(2);
  }
  if (digits.startsWith("1") && digits.length === 10) {
    return "0" + digits;
  }
  return digits;
}

/**
 * Validates that a bKash number is a real 11-digit Bangladeshi mobile number
 * (013–019 prefix) and not an undecided placeholder like 01XXXXXXXXX.
 * Returns the normalized 11-digit number if valid, or "" otherwise.
 */
function parseValidBkashNumber(raw) {
  const text = String(raw || "").trim();
  if (!text || /x/i.test(text)) return "";
  const normalized = normalizePhone(text);
  if (!/^01[3-9]\d{8}$/.test(normalized)) return "";
  if (/^01[3-9](\d)\1{7}$/.test(normalized)) return "";
  return normalized;
}

function getBkashConfig() {
  const envNumber = parseValidBkashNumber(process.env.BKASH_NUMBER);
  const accountType = (process.env.BKASH_ACCOUNT_TYPE || "Personal (Send Money)").trim();
  return {
    number: envNumber,
    isConfigured: Boolean(envNumber),
    accountType,
    source: envNumber ? "env" : "none"
  };
}

async function getBkashConfigAsync() {
  const envConfig = getBkashConfig();

  try {
    const res = await query(
      `SELECT key, value FROM site_settings WHERE key IN ('bkash_number', 'bkash_account_type')`
    );
    const map = new Map(res.rows.map((r) => [r.key, r.value]));
    const accountType =
      (map.has("bkash_account_type") && String(map.get("bkash_account_type") || "").trim()) ||
      envConfig.accountType;

    if (map.has("bkash_number")) {
      const dbRaw = String(map.get("bkash_number") || "").trim();
      const dbValid = parseValidBkashNumber(dbRaw);
      return {
        number: dbValid,
        isConfigured: Boolean(dbValid),
        accountType,
        source: "database",
        envFallbackConfigured: envConfig.isConfigured
      };
    }

    return {
      ...envConfig,
      accountType,
      envFallbackConfigured: envConfig.isConfigured
    };
  } catch (err) {
    return {
      ...envConfig,
      envFallbackConfigured: envConfig.isConfigured
    };
  }
}

function buildPublicConfig(bkash) {
  const paymentMethods = [
    {
      id: "cod",
      label: "Cash on Delivery (COD)",
      description: "Pay in cash when your order arrives at your doorstep."
    }
  ];

  if (bkash.isConfigured) {
    paymentMethods.push({
      id: "bkash",
      label: "bKash Send Money",
      description: "Send exact order total via bKash and submit your TrxID for verification."
    });
  }

  return {
    storeName: "DODOMI VENTURES LIMITED",
    storeSubtitle: "LABS & GOODS",
    currency: "BDT",
    currencySymbol: "৳",
    deliveryZones: Object.values(DELIVERY_ZONES),
    paymentMethods,
    bkashNumber: bkash.isConfigured ? bkash.number : "",
    bkashAccountType: bkash.accountType,
    bkashConfigured: Boolean(bkash.isConfigured),
    bkashEnabled: Boolean(bkash.isConfigured),
    serverFormspreeConfigured: Boolean(String(process.env.FORMSPREE_ENDPOINT || "").trim()),
    catalogTaxonomy: CATALOG_TAXONOMY,
    contact: {
      email: "dodomi.ltd@gmail.com",
      phone: "+8801585933836"
    }
  };
}

function getPublicConfig() {
  return buildPublicConfig(getBkashConfig());
}

async function getPublicConfigAsync() {
  const bkash = await getBkashConfigAsync();
  return buildPublicConfig(bkash);
}

module.exports = {
  DELIVERY_ZONES,
  PAYMENT_METHODS,
  parseValidBkashNumber,
  getBkashConfig,
  getBkashConfigAsync,
  getPublicConfig,
  getPublicConfigAsync,
  normalizePhone
};
