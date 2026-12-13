"use strict";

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

function getBkashConfig() {
  const number = (process.env.BKASH_NUMBER || "").trim();
  const accountType = (process.env.BKASH_ACCOUNT_TYPE || "Personal (Send Money)").trim();
  return {
    number: number || "01XXXXXXXXX (Set BKASH_NUMBER)",
    isConfigured: Boolean(number),
    accountType
  };
}

function getPublicConfig() {
  const bkash = getBkashConfig();
  return {
    storeName: "DODOMI VENTURES LIMITED",
    storeSubtitle: "LABS & GOODS",
    currency: "BDT",
    currencySymbol: "৳",
    deliveryZones: Object.values(DELIVERY_ZONES),
    paymentMethods: [
      {
        id: "cod",
        label: "Cash on Delivery (COD)",
        description: "Pay in cash when your order arrives at your doorstep."
      },
      {
        id: "bkash",
        label: "bKash Send Money",
        description: "Send exact order total via bKash and submit your TrxID for verification."
      }
    ],
    bkashNumber: bkash.number,
    bkashAccountType: bkash.accountType,
    bkashConfigured: bkash.isConfigured,
    catalogTaxonomy: CATALOG_TAXONOMY,
    contact: {
      email: "dodomi.ltd@gmail.com",
      phone: "+8801585933836"
    }
  };
}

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

module.exports = {
  DELIVERY_ZONES,
  PAYMENT_METHODS,
  getBkashConfig,
  getPublicConfig,
  normalizePhone
};
