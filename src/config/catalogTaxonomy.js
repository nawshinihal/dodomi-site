"use strict";

/**
 * Canonical 2-level Category -> Subcategory taxonomy for Dodomi Goods.
 * Shared across DB migrations, API validation, Admin Console, and Storefront.
 */
const CATALOG_TAXONOMY = [
  {
    name: "Pet Supplies",
    subcategories: [
      { name: "Food & Treats", hint: "Dry food, wet food, treats, snacks" },
      { name: "Litter & Hygiene", hint: "Cat litter, grooming" },
      { name: "Toys & Apparel", hint: "Toys, pet clothes, collars & accessories" },
      { name: "Health & Wellness", hint: "Pet medicine, supplements" }
    ]
  },
  {
    name: "Apparel",
    subcategories: [
      { name: "Men", hint: "Tops & Shirts, Bottoms & Pants, Footwear" },
      { name: "Women", hint: "Tops & Shirts, Bottoms & Pants, Footwear" },
      { name: "Kids", hint: "Clothing, Footwear" }
    ]
  },
  {
    name: "Accessories",
    subcategories: [
      { name: "Watches & Eyewear", hint: "Watches, Sunglasses" },
      { name: "Belts & Small Goods", hint: "Belts, Wallets" },
      { name: "Seasonal & Everyday", hint: "Socks, Gloves, Scarves" }
    ]
  },
  {
    name: "Tech & Gadgets",
    subcategories: [
      { name: "Mobile & Audio", hint: "Chargers, Earbuds, Cases" },
      { name: "Smart & Desk Gear", hint: "Smartwatches, Desk Accessories" }
    ]
  }
];

const CATEGORY_MAP = new Map();
CATALOG_TAXONOMY.forEach((cat) => {
  const subMap = new Map();
  cat.subcategories.forEach((sub) => {
    subMap.set(sub.name.toLowerCase(), sub);
  });
  CATEGORY_MAP.set(cat.name.toLowerCase(), {
    name: cat.name,
    subcategories: cat.subcategories,
    subMap
  });
});

function validateTaxonomy(category, subcategory) {
  const catKey = String(category || "").trim().toLowerCase();
  const subKey = String(subcategory || "").trim().toLowerCase();
  const catEntry = CATEGORY_MAP.get(catKey);
  if (!catEntry) return null;

  const subEntry = catEntry.subMap.get(subKey);
  if (!subEntry) return null;

  return {
    category: catEntry.name,
    subcategory: subEntry.name
  };
}

function getDefaultSubcategory(category) {
  const catKey = String(category || "").trim().toLowerCase();
  const catEntry = CATEGORY_MAP.get(catKey);
  if (!catEntry || catEntry.subcategories.length === 0) return null;
  return catEntry.subcategories[0].name;
}

/**
 * Automatically maps legacy product rows (e.g., CAT LITTER, LICKABLE CAT TREATS,
 * DAILY WET FOOD, WET SNACK REWARD, multivitamins, etc.) into the canonical
 * 2-level Category -> Subcategory hierarchy.
 */
function inferTaxonomyFromLegacy(row) {
  const existing = validateTaxonomy(row.category, row.subcategory);
  if (existing) return existing;

  const haystack = [
    row.sku,
    row.slug,
    row.group_key,
    row.name,
    row.category,
    row.subcategory,
    row.summary
  ]
    .filter(Boolean)
    .join(" ")
    .toLowerCase();

  // Pet Supplies subcategories
  if (/(litter|bentonite|hygiene|groom|shampoo|brush|deodoriz)/.test(haystack)) {
    return { category: "Pet Supplies", subcategory: "Litter & Hygiene" };
  }
  if (/(vitamin|multivitamin|supplement|medicine|health|wellness|deworm|probiotic)/.test(haystack)) {
    return { category: "Pet Supplies", subcategory: "Health & Wellness" };
  }
  if (/(toy|collar|harness|leash|scratcher|pet cloth|pet apparel)/.test(haystack)) {
    return { category: "Pet Supplies", subcategory: "Toys & Apparel" };
  }
  if (/(wet food|dry food|treat|snack|kibble|pouch|sachet|tuna|chicken|salmon|\bcat\b|\bcats\b|\bpet\b|\bpets\b)/.test(haystack)) {
    return { category: "Pet Supplies", subcategory: "Food & Treats" };
  }

  // Apparel subcategories
  if (/\b(women|womens|ladies|dress|saree)\b/.test(haystack)) {
    return { category: "Apparel", subcategory: "Women" };
  }
  if (/\b(kids|kid|child|children|junior|baby)\b/.test(haystack)) {
    return { category: "Apparel", subcategory: "Kids" };
  }
  if (/(shirt|t-shirt|hoodie|pant|trouser|jeans|shoe|sneaker|footwear|apparel|\bmen\b|\bmens\b|\btee\b)/.test(haystack)) {
    return { category: "Apparel", subcategory: "Men" };
  }

  // Accessories subcategories
  if (/(watch|sunglass|eyewear|glasses)/.test(haystack)) {
    return { category: "Accessories", subcategory: "Watches & Eyewear" };
  }
  if (/(belt|wallet|cardholder)/.test(haystack)) {
    return { category: "Accessories", subcategory: "Belts & Small Goods" };
  }
  if (/(sock|glove|scarf|scarves|\bcap\b|beanie)/.test(haystack)) {
    return { category: "Accessories", subcategory: "Seasonal & Everyday" };
  }

  // Tech & Gadgets subcategories
  if (/(smartwatch|desk|keyboard|mouse|stand|hub|lamp|mat)/.test(haystack)) {
    return { category: "Tech & Gadgets", subcategory: "Smart & Desk Gear" };
  }
  if (/(charger|earbud|headphone|airpod|case|cable|powerbank|audio|mobile|tech|gadget)/.test(haystack)) {
    return { category: "Tech & Gadgets", subcategory: "Mobile & Audio" };
  }

  return { category: "Pet Supplies", subcategory: "Food & Treats" };
}

module.exports = {
  CATALOG_TAXONOMY,
  validateTaxonomy,
  getDefaultSubcategory,
  inferTaxonomyFromLegacy
};
