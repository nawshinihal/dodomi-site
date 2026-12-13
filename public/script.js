/* ==========================================================================
   DODOMI VENTURES LIMITED (DVL) — Storefront, Cart, Checkout & Invoice JS
   ========================================================================== */

(function () {
  "use strict";

  /* ------------------------------------------------------------------------
     Fallback Catalog & Store Config (Replaced live by /api/products & /api/config)
     ------------------------------------------------------------------------ */
  var FALLBACK_CONFIG = {
    currency: "BDT",
    currencySymbol: "৳",
    bkashNumber: "",
    bkashAccountType: "Personal (Send Money)",
    bkashConfigured: false,
    bkashEnabled: false,
    deliveryZones: [
      { id: "inside_rajshahi", label: "Inside Rajshahi", fee: 70 },
      { id: "outside_rajshahi", label: "Outside Rajshahi", fee: 130 }
    ],
    catalogTaxonomy: [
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
    ]
  };

  var FALLBACK_PRODUCTS = [
    {
      id: 1,
      sku: "DGD-001",
      slug: "cat-litter",
      groupKey: "cat-litter",
      name: "Dodomi Cat Litter",
      variantLabel: null,
      category: "Pet Supplies",
      subcategory: "Litter & Hygiene",
      sizeLabel: "10L Pack",
      price: 650,
      stockQty: 50,
      imageUrl: "/images/cat-litter-main.webp",
      thumbnailUrl: "/images/cat-litter-thumb.webp",
      imageTransform: "none",
      summary:
        "Premium 10L natural bentonite cat litter engineered for rapid clumping, low airborne dust, and strong everyday odor control.",
      compositionLabel: "Material & Highlights",
      composition:
        "100% natural bentonite clay granules processed for rapid moisture absorption, reduced dust dispersion, antibacterial hygiene, and long-lasting deodorization.",
      usageLabel: "Usage & Care Guide",
      usageGuide:
        "Pour a 6–8 cm layer of Dodomi Cat Litter into a clean, dry litter tray. Scoop solid clumps daily and top up with fresh litter to maintain depth. Refresh the entire tray periodically for best odor control.",
      specs: [
        { label: "Volume", value: "10L Bag" },
        { label: "Material", value: "Natural Bentonite" },
        { label: "Performance", value: "Low Dust" }
      ],
      benefits: [
        "Fast-clumping granules lock moisture quickly for clean, effortless scooping",
        "Low-dust natural bentonite helps keep paws, floors, and airways clean",
        "Strong deodorization and antibacterial formula controls litter box odors"
      ],
      sortOrder: 10
    },
    {
      id: 2,
      sku: "DGD-002-TUNA",
      slug: "cat-treats-tuna",
      groupKey: "cat-treats",
      name: "Dodomi Cat Treats",
      variantLabel: "Tuna",
      category: "Pet Supplies",
      subcategory: "Food & Treats",
      sizeLabel: "15g Sachet",
      price: 180,
      stockQty: 50,
      imageUrl: "/images/cat-treats-tuna-main.webp",
      thumbnailUrl: "/images/cat-treats-tuna-thumb.webp",
      imageTransform: "flip-180",
      summary:
        "Tuna (15g) — High-nutrition creamy lickable cat treat formulated for hair & skin support.",
      compositionLabel: "Flavor Profile & Nutrition",
      composition:
        "Creamy Tuna lickable cat treat (15g) made with savory tuna puree and skin-and-coat supporting nutrients for daily rewarding and bonding.",
      usageLabel: "Feeding Guide",
      usageGuide:
        "Tear open the top of the 15g sachet and squeeze gently to feed directly by hand, serve in a clean dish, or drizzle over dry food.",
      specs: [
        { label: "Flavor", value: "Tuna" },
        { label: "Net Weight", value: "15g Sachet" },
        { label: "Focus", value: "Hair & Skin" }
      ],
      benefits: [
        "High-nutrition tuna recipe loved by picky eaters and indoor cats alike",
        "Formulated to support soft, shiny fur and everyday skin health",
        "Smooth lickable puree helps encourage hydration alongside daily meals"
      ],
      sortOrder: 20
    },
    {
      id: 3,
      sku: "DGD-002-CHICKEN",
      slug: "cat-treats-chicken",
      groupKey: "cat-treats",
      name: "Dodomi Cat Treats",
      variantLabel: "Chicken",
      category: "Pet Supplies",
      subcategory: "Food & Treats",
      sizeLabel: "15g Sachet",
      price: 180,
      stockQty: 50,
      imageUrl: "/images/cat-treats-chicken-main.webp",
      thumbnailUrl: "/images/cat-treats-chicken-thumb.webp",
      imageTransform: "none",
      summary:
        "Chicken (15g) — Digestible protein lickable cat treat crafted for gentle intestinal support.",
      compositionLabel: "Flavor Profile & Nutrition",
      composition:
        "Creamy Chicken lickable cat treat (15g) crafted with tender, digestible chicken protein tailored for gentle intestinal support and high palatability.",
      usageLabel: "Feeding Guide",
      usageGuide:
        "Tear open the 15g stick and serve directly by hand, on a plate, or mixed into regular meals.",
      specs: [
        { label: "Flavor", value: "Chicken" },
        { label: "Net Weight", value: "15g Sachet" },
        { label: "Focus", value: "Digestion" }
      ],
      benefits: [
        "Gentle, easily digestible chicken protein suitable for sensitive stomachs",
        "Formulated to provide everyday intestinal and digestive support",
        "Portion-controlled 15g sachet stays fresh with zero mess"
      ],
      sortOrder: 21
    },
    {
      id: 4,
      sku: "DGD-002-SALMON",
      slug: "cat-treats-salmon",
      groupKey: "cat-treats",
      name: "Dodomi Cat Treats",
      variantLabel: "Salmon",
      category: "Pet Supplies",
      subcategory: "Food & Treats",
      sizeLabel: "15g Sachet",
      price: 180,
      stockQty: 50,
      imageUrl: "/images/cat-treats-salmon-main.webp",
      thumbnailUrl: "/images/cat-treats-salmon-thumb.webp",
      imageTransform: "none",
      summary:
        "Salmon (15g) — Omega-3 rich lickable cat treat formulated for daily immune support.",
      compositionLabel: "Flavor Profile & Nutrition",
      composition:
        "Creamy Salmon lickable cat treat (15g) rich in Omega-3 fatty acids to support natural immunity, healthy skin, and everyday feline energy.",
      usageLabel: "Feeding Guide",
      usageGuide:
        "Open the 15g sachet and squeeze slowly for hand-feeding, or serve over kibble as an appetizing topper.",
      specs: [
        { label: "Flavor", value: "Salmon" },
        { label: "Net Weight", value: "15g Sachet" },
        { label: "Focus", value: "Immune & Omega-3" }
      ],
      benefits: [
        "Naturally rich in Omega-3 fatty acids to support healthy immune function",
        "Creamy salmon taste cats eagerly lick straight from the sachet",
        "Convenient 15g single-serve pack for home or travel"
      ],
      sortOrder: 22
    },
    {
      id: 5,
      sku: "DGD-003",
      slug: "cat-wet-food",
      groupKey: "cat-wet-food",
      name: "Dodomi Cat Wet Food",
      variantLabel: null,
      category: "Pet Supplies",
      subcategory: "Food & Treats",
      sizeLabel: "85g Pouch",
      price: 140,
      stockQty: 50,
      imageUrl: "/images/cat-wet-food-main.webp",
      thumbnailUrl: "/images/cat-wet-food-thumb.webp",
      imageTransform: "rotate-90",
      summary:
        "Moisture-rich, balanced daily wet food made with real fish in savory jelly to keep adult cats hydrated, nourished, and satisfied.",
      compositionLabel: "Nutrition & Highlights",
      composition:
        "Real tuna in tender savory jelly formulated for adult cats to provide complete daily nourishment, essential moisture, and heart and brain support.",
      usageLabel: "Feeding Guide",
      usageGuide:
        "Serve at room temperature straight from the 85g pouch as a complete meal or alongside dry kibble. Refrigerate any unused portion and use within 48 hours.",
      specs: [
        { label: "Net Weight", value: "85g Pouch" },
        { label: "Recipe", value: "Tuna in Jelly" },
        { label: "Life Stage", value: "Adult Cats" }
      ],
      benefits: [
        "Moisture-rich jelly formula helps support healthy daily hydration",
        "Balanced daily nutrition made with real tuna for adult cats",
        "Formulated to support healthy heart function and cognitive wellness"
      ],
      sortOrder: 30
    },
    {
      id: 6,
      sku: "DGD-004",
      slug: "cat-wet-snack",
      groupKey: "cat-wet-snack",
      name: "Dodomi Cat Wet Snack",
      variantLabel: null,
      category: "Pet Supplies",
      subcategory: "Food & Treats",
      sizeLabel: "100g Spout",
      price: 160,
      stockQty: 50,
      imageUrl: "/images/cat-wet-snack-main.webp",
      thumbnailUrl: "/images/cat-wet-snack-thumb.webp",
      imageTransform: "rotate-90",
      summary:
        "Creamy, high-palatability wet snack reward in a convenient resealable 100g spout pouch for effortless hand-feeding, training, or meal topping.",
      compositionLabel: "Snack Profile & Care",
      composition:
        "High-protein 100% natural creamy tuna wet snack (100g) crafted to support digestive comfort, healthy fur, and urinary tract wellness.",
      usageLabel: "Serving & Storage",
      usageGuide:
        "Unscrew the spout cap and squeeze onto a spoon, dish, or directly over meals. Reseal tightly after opening, refrigerate, and consume within 2–3 days.",
      specs: [
        { label: "Net Weight", value: "100g Spout" },
        { label: "Flavor", value: "Tuna" },
        { label: "Formula", value: "High Protein" }
      ],
      benefits: [
        "Rich, creamy tuna texture cats love for bonding and reward moments",
        "High-protein 100% natural recipe supporting coat, digestion & urinary care",
        "Twist-cap spout keeps portions fresh between servings with zero mess"
      ],
      sortOrder: 40
    }
  ];

  /* ------------------------------------------------------------------------
     State
     ------------------------------------------------------------------------ */
  var storeConfig = FALLBACK_CONFIG;
  var productsList = FALLBACK_PRODUCTS.slice();
  var productsById = new Map();
  var groupedProducts = [];
  var selectedVariantByGroup = {};
  var selectedCategory = "ALL";
  var selectedSubcategory = "ALL";
  var appliedPromo = null; // { code, discountType, discountValue, minSubtotal }
  var cart = []; // [{ productId, quantity }]
  var activeInvoiceOrder = null;
  var activeInvoicePhone = "";
  var toastTimer = null;

  var CART_STORAGE_KEY = "dodomi_dvl_cart_v1";

  function formatBDT(amount) {
    return "৳" + Number(amount || 0).toLocaleString("en-BD");
  }

  function normalizeBDPhone(raw) {
    var digits = String(raw || "").replace(/[^\d]/g, "");
    if (digits.indexOf("8801") === 0 && digits.length === 13) {
      return digits.slice(2);
    }
    if (digits.indexOf("88001") === 0 && digits.length === 14) {
      return digits.slice(3);
    }
    if (digits.indexOf("881") === 0 && digits.length === 12) {
      return "0" + digits.slice(2);
    }
    if (digits.indexOf("1") === 0 && digits.length === 10) {
      return "0" + digits;
    }
    return digits;
  }

  function resolveImageUrl(url) {
    if (!url) return "";
    if (window.location.protocol === "file:" && url.startsWith("/")) {
      return url.slice(1);
    }
    return url;
  }

  function applyImageTransform(imgEl, transform) {
    imgEl.classList.remove("is-flipped", "is-rotated-cw");
    if (transform === "flip-180") imgEl.classList.add("is-flipped");
    if (transform === "rotate-90") imgEl.classList.add("is-rotated-cw");
  }

  function formatStockInfo(stockQty) {
    if (stockQty <= 0) return { text: "Out of Stock", cls: "is-out", available: false };
    if (stockQty <= 5) return { text: "Only " + stockQty + " Left", cls: "is-low", available: true };
    return { text: "In Stock (" + stockQty + ")", cls: "is-in", available: true };
  }

  function formatStatusLabel(status) {
    return String(status || "")
      .replace(/_/g, " ")
      .toUpperCase();
  }

  function getDeliveryZone(zoneId) {
    var zones = storeConfig.deliveryZones || FALLBACK_CONFIG.deliveryZones;
    for (var i = 0; i < zones.length; i++) {
      if (zones[i].id === zoneId) return zones[i];
    }
    return zones[0];
  }

  function rebuildProductIndex() {
    productsById = new Map();
    var groupMap = new Map();

    productsList.forEach(function (p) {
      productsById.set(p.id, p);
      if (!groupMap.has(p.groupKey)) {
        groupMap.set(p.groupKey, []);
      }
      groupMap.get(p.groupKey).push(p);
    });

    groupedProducts = Array.from(groupMap.entries()).map(function (entry) {
      var groupKey = entry[0];
      var variants = entry[1];
      if (
        !selectedVariantByGroup[groupKey] ||
        !variants.some(function (v) {
          return v.id === selectedVariantByGroup[groupKey];
        })
      ) {
        selectedVariantByGroup[groupKey] = variants[0].id;
      }
      return { groupKey: groupKey, variants: variants };
    });
  }

  function loadCartFromStorage() {
    try {
      var raw = window.localStorage.getItem(CART_STORAGE_KEY);
      if (!raw) return;
      var parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        cart = parsed.filter(function (item) {
          return (
            item &&
            Number.isInteger(item.productId) &&
            Number.isInteger(item.quantity) &&
            item.quantity > 0
          );
        });
      }
    } catch (e) {
      cart = [];
    }
  }

  function saveCartToStorage() {
    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
    } catch (e) {
      // ignore storage quota issues
    }
  }

  /* ------------------------------------------------------------------------
     Toast Notification
     ------------------------------------------------------------------------ */
  var toastEl = document.getElementById("toast");
  var toastMessageEl = document.getElementById("toast-message");
  var toastCartBtn = document.getElementById("toast-cart-btn");

  function showToast(message, showCartLink) {
    if (!toastEl || !toastMessageEl) return;
    toastMessageEl.textContent = message;
    if (toastCartBtn) {
      toastCartBtn.hidden = showCartLink === false;
    }
    toastEl.hidden = false;
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(function () {
      toastEl.hidden = true;
    }, 3400);
  }

  if (toastCartBtn) {
    toastCartBtn.addEventListener("click", function () {
      if (toastEl) toastEl.hidden = true;
      openCartDrawer("cart");
    });
  }

  /* ------------------------------------------------------------------------
     Mobile Navigation & Active Section Tracking
     ------------------------------------------------------------------------ */
  var navToggle = document.querySelector(".nav-toggle");
  var primaryNav = document.getElementById("primary-nav");
  var navLinks = document.querySelectorAll(".site-nav a.nav-link");

  function setMenuOpen(isOpen) {
    if (!navToggle || !primaryNav) return;
    navToggle.setAttribute("aria-expanded", String(isOpen));
    primaryNav.classList.toggle("is-open", isOpen);
  }

  if (navToggle && primaryNav) {
    navToggle.addEventListener("click", function () {
      var expanded = navToggle.getAttribute("aria-expanded") === "true";
      setMenuOpen(!expanded);
    });

    navLinks.forEach(function (link) {
      link.addEventListener("click", function () {
        setMenuOpen(false);
      });
    });
  }

  var observedSections = ["labs", "goods", "contact"]
    .map(function (id) {
      return document.getElementById(id);
    })
    .filter(Boolean);

  if ("IntersectionObserver" in window && observedSections.length > 0) {
    var observer = new IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          if (!entry.isIntersecting) return;
          var targetId = "#" + entry.target.id;
          navLinks.forEach(function (link) {
            link.classList.toggle("is-active", link.getAttribute("href") === targetId);
          });
        });
      },
      { rootMargin: "-35% 0px -50% 0px", threshold: 0 }
    );
    observedSections.forEach(function (sec) {
      observer.observe(sec);
    });
  }

  /* ------------------------------------------------------------------------
     Dynamic 2-Level Category -> Subcategory Filter Tabs & Dodomi GOODS Grid
     Only Categories & Subcategories containing >= 1 active product are shown.
     ------------------------------------------------------------------------ */
  var goodsGrid = document.getElementById("goods-grid");
  var goodsTaxonomyNav = document.getElementById("goods-taxonomy-nav");
  var goodsCategoryTabs = document.getElementById("goods-category-tabs");
  var goodsSubcategoryTabs = document.getElementById("goods-subcategory-tabs");

  function getTaxonomySchema() {
    if (
      storeConfig &&
      Array.isArray(storeConfig.catalogTaxonomy) &&
      storeConfig.catalogTaxonomy.length > 0
    ) {
      return storeConfig.catalogTaxonomy;
    }
    return FALLBACK_CONFIG.catalogTaxonomy;
  }

  function buildActiveTaxonomyTree() {
    var catCounts = new Map();
    var subCountsByCat = new Map();

    groupedProducts.forEach(function (group) {
      var p = group.variants[0];
      var cat = p.category || "Pet Supplies";
      var sub = p.subcategory || "";

      catCounts.set(cat, (catCounts.get(cat) || 0) + 1);
      if (!subCountsByCat.has(cat)) {
        subCountsByCat.set(cat, new Map());
      }
      if (sub) {
        var subMap = subCountsByCat.get(cat);
        subMap.set(sub, (subMap.get(sub) || 0) + 1);
      }
    });

    var schema = getTaxonomySchema();
    var seenCats = new Set();
    var tree = [];

    schema.forEach(function (catDef) {
      if (!catCounts.has(catDef.name)) return;
      seenCats.add(catDef.name);
      var subMap = subCountsByCat.get(catDef.name) || new Map();
      var seenSubs = new Set();
      var activeSubs = [];

      (catDef.subcategories || []).forEach(function (subDef) {
        if (!subMap.has(subDef.name)) return;
        seenSubs.add(subDef.name);
        activeSubs.push({ name: subDef.name, count: subMap.get(subDef.name) });
      });

      subMap.forEach(function (count, subName) {
        if (!seenSubs.has(subName)) {
          activeSubs.push({ name: subName, count: count });
        }
      });

      tree.push({
        name: catDef.name,
        count: catCounts.get(catDef.name),
        subcategories: activeSubs
      });
    });

    // Include any non-standard active category if present
    catCounts.forEach(function (count, catName) {
      if (seenCats.has(catName)) return;
      var subMap = subCountsByCat.get(catName) || new Map();
      var activeSubs = [];
      subMap.forEach(function (sCount, sName) {
        activeSubs.push({ name: sName, count: sCount });
      });
      tree.push({
        name: catName,
        count: count,
        subcategories: activeSubs
      });
    });

    return tree;
  }

  function renderTaxonomyFilters() {
    if (!goodsTaxonomyNav || !goodsCategoryTabs || !goodsSubcategoryTabs) return;

    var tree = buildActiveTaxonomyTree();
    if (tree.length === 0) {
      goodsTaxonomyNav.hidden = true;
      return;
    }
    goodsTaxonomyNav.hidden = false;

    // If only 1 category has products, focus that category directly (hide future empty divisions)
    if (tree.length === 1) {
      selectedCategory = tree[0].name;
    } else if (
      selectedCategory !== "ALL" &&
      !tree.some(function (c) {
        return c.name === selectedCategory;
      })
    ) {
      selectedCategory = "ALL";
    }

    var activeCatObj =
      tree.find(function (c) {
        return c.name === selectedCategory;
      }) || null;

    if (!activeCatObj) {
      selectedSubcategory = "ALL";
    } else if (activeCatObj.subcategories.length === 1) {
      selectedSubcategory = activeCatObj.subcategories[0].name;
    } else if (
      selectedSubcategory !== "ALL" &&
      !activeCatObj.subcategories.some(function (s) {
        return s.name === selectedSubcategory;
      })
    ) {
      selectedSubcategory = "ALL";
    }

    // Render Category Tabs
    goodsCategoryTabs.textContent = "";

    function appendCategoryTab(value, label, count) {
      var isActive = selectedCategory === value;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "taxonomy-cat-btn" + (isActive ? " is-active" : "");
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(isActive));

      var labelSpan = document.createElement("span");
      labelSpan.textContent = label;
      btn.appendChild(labelSpan);

      if (typeof count === "number") {
        var countSpan = document.createElement("span");
        countSpan.className = "taxonomy-tab-count";
        countSpan.textContent = String(count);
        btn.appendChild(countSpan);
      }

      btn.addEventListener("click", function () {
        if (selectedCategory === value) return;
        selectedCategory = value;
        selectedSubcategory = "ALL";
        renderGoodsGrid();
      });

      goodsCategoryTabs.appendChild(btn);
    }

    if (tree.length > 1) {
      appendCategoryTab("ALL", "All", groupedProducts.length);
    }
    tree.forEach(function (cat) {
      appendCategoryTab(cat.name, cat.name, cat.count);
    });

    // Render Subcategory Tabs for the selected Category
    goodsSubcategoryTabs.textContent = "";
    if (!activeCatObj || activeCatObj.subcategories.length === 0) {
      goodsSubcategoryTabs.hidden = true;
      return;
    }

    goodsSubcategoryTabs.hidden = false;

    function appendSubcategoryTab(value, label) {
      var isActive = selectedSubcategory === value;
      var btn = document.createElement("button");
      btn.type = "button";
      btn.className = "taxonomy-sub-btn" + (isActive ? " is-active" : "");
      btn.setAttribute("role", "tab");
      btn.setAttribute("aria-selected", String(isActive));
      btn.textContent = label;
      btn.addEventListener("click", function () {
        if (selectedSubcategory === value) return;
        selectedSubcategory = value;
        renderGoodsGrid();
      });
      goodsSubcategoryTabs.appendChild(btn);
    }

    if (activeCatObj.subcategories.length > 1) {
      appendSubcategoryTab("ALL", "All " + activeCatObj.name);
    }
    activeCatObj.subcategories.forEach(function (sub) {
      appendSubcategoryTab(sub.name, sub.name);
    });
  }

  function renderGoodsGrid() {
    if (!goodsGrid) return;
    renderTaxonomyFilters();
    goodsGrid.textContent = "";

    var visibleGroups = groupedProducts.filter(function (group) {
      var p = group.variants[0];
      if (selectedCategory !== "ALL" && p.category !== selectedCategory) {
        return false;
      }
      if (selectedSubcategory !== "ALL" && p.subcategory !== selectedSubcategory) {
        return false;
      }
      return true;
    });

    if (visibleGroups.length === 0) {
      var empty = document.createElement("div");
      empty.className = "goods-empty-state";
      empty.textContent = "No products available in this category yet.";
      goodsGrid.appendChild(empty);
      return;
    }

    visibleGroups.forEach(function (group) {
      var activeId = selectedVariantByGroup[group.groupKey];
      var activeProduct =
        group.variants.find(function (v) {
          return v.id === activeId;
        }) || group.variants[0];
      var hasVariants = group.variants.length > 1;
      var stockInfo = formatStockInfo(activeProduct.stockQty);

      var card = document.createElement("article");
      card.className = "product-card";
      card.setAttribute("data-group-key", group.groupKey);

      // Media panel
      var mediaPanel = document.createElement("div");
      mediaPanel.className = "product-media-panel";

      var metaTop = document.createElement("div");
      metaTop.className = "pack-meta-top";
      var skuSpan = document.createElement("span");
      skuSpan.className = "pack-sku";
      skuSpan.textContent = activeProduct.sku;
      var badgeSpan = document.createElement("span");
      badgeSpan.className = "pack-badge";
      badgeSpan.textContent = hasVariants
        ? group.variants.length + " FLAVORS"
        : activeProduct.sizeLabel.toUpperCase();
      metaTop.appendChild(skuSpan);
      metaTop.appendChild(badgeSpan);
      mediaPanel.appendChild(metaTop);

      var stage = document.createElement("div");
      stage.className = "product-photo-stage";
      var img = document.createElement("img");
      img.className = "product-photo";
      img.src = resolveImageUrl(activeProduct.thumbnailUrl || activeProduct.imageUrl);
      img.alt =
        activeProduct.name +
        (activeProduct.variantLabel ? " — " + activeProduct.variantLabel : "");
      img.loading = "lazy";
      applyImageTransform(img, activeProduct.imageTransform);
      stage.appendChild(img);
      mediaPanel.appendChild(stage);

      if (hasVariants) {
        var switcher = document.createElement("div");
        switcher.className = "flavor-switcher";
        switcher.setAttribute("role", "tablist");
        switcher.setAttribute("aria-label", "Select " + activeProduct.name + " flavor");

        group.variants.forEach(function (variant) {
          var isSelected = variant.id === activeProduct.id;
          var tabBtn = document.createElement("button");
          tabBtn.type = "button";
          tabBtn.className = "flavor-tab" + (isSelected ? " is-active" : "");
          tabBtn.setAttribute("role", "tab");
          tabBtn.setAttribute("aria-selected", String(isSelected));

          var thumb = document.createElement("img");
          thumb.src = resolveImageUrl(variant.thumbnailUrl || variant.imageUrl);
          thumb.alt = "";
          thumb.className = "flavor-thumb";
          applyImageTransform(thumb, variant.imageTransform);
          thumb.setAttribute("aria-hidden", "true");

          var label = document.createElement("span");
          label.className = "flavor-tab-name";
          label.textContent = variant.variantLabel || variant.sizeLabel;

          tabBtn.appendChild(thumb);
          tabBtn.appendChild(label);

          tabBtn.addEventListener("click", function () {
            selectedVariantByGroup[group.groupKey] = variant.id;
            renderGoodsGrid();
          });

          switcher.appendChild(tabBtn);
        });

        mediaPanel.appendChild(switcher);
      } else {
        var metaBottom = document.createElement("div");
        metaBottom.className = "pack-meta-bottom";
        var leftMeta = document.createElement("span");
        leftMeta.textContent = activeProduct.subcategory || activeProduct.category;
        var rightMeta = document.createElement("span");
        rightMeta.textContent = activeProduct.sizeLabel.toUpperCase();
        metaBottom.appendChild(leftMeta);
        metaBottom.appendChild(rightMeta);
        mediaPanel.appendChild(metaBottom);
      }

      card.appendChild(mediaPanel);

      // Card body
      var body = document.createElement("div");
      body.className = "product-body";

      var header = document.createElement("div");
      header.className = "product-header";

      var titleWrap = document.createElement("div");
      var typeP = document.createElement("p");
      typeP.className = "product-type";
      typeP.textContent =
        activeProduct.category +
        (activeProduct.subcategory ? " · " + activeProduct.subcategory : "");
      var titleH3 = document.createElement("h3");
      titleH3.className = "product-title";
      titleH3.textContent =
        activeProduct.name +
        (activeProduct.variantLabel ? " — " + activeProduct.variantLabel : "");
      titleWrap.appendChild(typeP);
      titleWrap.appendChild(titleH3);

      var priceBlock = document.createElement("div");
      priceBlock.className = "product-price-block";
      var priceRow = document.createElement("div");
      priceRow.className = "price-inline-row";
      if (activeProduct.compareAtPrice && activeProduct.compareAtPrice > activeProduct.price) {
        var compareS = document.createElement("s");
        compareS.className = "price-compare";
        compareS.textContent = formatBDT(activeProduct.compareAtPrice);
        priceRow.appendChild(compareS);
      }
      var priceSpan = document.createElement("span");
      priceSpan.className = "product-price-bdt";
      priceSpan.textContent = formatBDT(activeProduct.price);
      priceRow.appendChild(priceSpan);
      var stockSpan = document.createElement("span");
      stockSpan.className = "stock-badge " + stockInfo.cls;
      stockSpan.textContent = stockInfo.text;
      priceBlock.appendChild(priceRow);
      priceBlock.appendChild(stockSpan);

      header.appendChild(titleWrap);
      header.appendChild(priceBlock);
      body.appendChild(header);

      var summaryP = document.createElement("p");
      summaryP.className = "product-summary";
      summaryP.textContent = activeProduct.summary;
      body.appendChild(summaryP);

      var ul = document.createElement("ul");
      ul.className = "benefit-list";
      (activeProduct.benefits || []).slice(0, 3).forEach(function (b) {
        var li = document.createElement("li");
        li.textContent = b;
        ul.appendChild(li);
      });
      body.appendChild(ul);

      var actions = document.createElement("div");
      actions.className = "product-actions-dual";

      var addBtn = document.createElement("button");
      addBtn.type = "button";
      addBtn.className = "btn btn-primary";
      addBtn.disabled = !stockInfo.available;
      addBtn.textContent = stockInfo.available ? "Add to Cart" : "Out of Stock";
      addBtn.addEventListener("click", function () {
        addToCart(activeProduct.id, 1);
      });

      var detailsBtn = document.createElement("button");
      detailsBtn.type = "button";
      detailsBtn.className = "btn btn-secondary";
      detailsBtn.textContent = "View Details";
      detailsBtn.addEventListener("click", function () {
        openProductDrawer(group.groupKey, detailsBtn);
      });

      actions.appendChild(addBtn);
      actions.appendChild(detailsBtn);
      body.appendChild(actions);

      card.appendChild(body);
      goodsGrid.appendChild(card);
    });
  }

  /* ------------------------------------------------------------------------
     Product Details Drawer
     ------------------------------------------------------------------------ */
  var productDrawerBackdrop = document.getElementById("product-drawer-backdrop");
  var productDrawer = document.getElementById("product-drawer");
  var productDrawerClose = document.getElementById("drawer-close");
  var drawerPhoto = document.getElementById("drawer-photo");
  var drawerFlavors = document.getElementById("drawer-flavors");
  var drawerSku = document.getElementById("drawer-sku");
  var drawerCategory = document.getElementById("drawer-category");
  var drawerTitle = document.getElementById("drawer-title");
  var drawerPrice = document.getElementById("drawer-price");
  var drawerStock = document.getElementById("drawer-stock");
  var drawerSize = document.getElementById("drawer-size");
  var drawerSubtitle = document.getElementById("drawer-subtitle");
  var drawerSpecs = document.getElementById("drawer-specs");
  var drawerBenefits = document.getElementById("drawer-benefits");
  var drawerCompLabel = document.getElementById("drawer-composition-label");
  var drawerComp = document.getElementById("drawer-composition");
  var drawerUsageLabel = document.getElementById("drawer-usage-label");
  var drawerUsage = document.getElementById("drawer-usage");
  var drawerQtyDec = document.getElementById("drawer-qty-dec");
  var drawerQtyInc = document.getElementById("drawer-qty-inc");
  var drawerQtyVal = document.getElementById("drawer-qty-val");
  var drawerAddCartBtn = document.getElementById("drawer-add-cart-btn");

  var activeDrawerGroupKey = null;
  var activeDrawerProduct = null;
  var drawerQty = 1;
  var lastProductTrigger = null;

  function renderProductDrawer(groupKey) {
    var group = groupedProducts.find(function (g) {
      return g.groupKey === groupKey;
    });
    if (!group) return;

    var activeId = selectedVariantByGroup[groupKey];
    var product =
      group.variants.find(function (v) {
        return v.id === activeId;
      }) || group.variants[0];

    activeDrawerGroupKey = groupKey;
    activeDrawerProduct = product;
    drawerQty = 1;

    var stockInfo = formatStockInfo(product.stockQty);

    drawerSku.textContent = product.sku;
    drawerCategory.textContent =
      product.category + (product.subcategory ? " · " + product.subcategory : "");
    drawerTitle.textContent =
      product.name + (product.variantLabel ? " — " + product.variantLabel : "");
    drawerPrice.textContent = "";
    if (product.compareAtPrice && product.compareAtPrice > product.price) {
      var drawerCmp = document.createElement("s");
      drawerCmp.className = "price-compare";
      drawerCmp.textContent = formatBDT(product.compareAtPrice);
      drawerPrice.appendChild(drawerCmp);
      drawerPrice.appendChild(document.createTextNode(" "));
    }
    drawerPrice.appendChild(document.createTextNode(formatBDT(product.price)));
    drawerSize.textContent = product.sizeLabel;
    drawerStock.textContent = stockInfo.text;
    drawerStock.className = "stock-badge " + stockInfo.cls;
    drawerSubtitle.textContent = product.summary;
    drawerCompLabel.textContent = product.compositionLabel || "Product Details";
    drawerComp.textContent = product.composition || "";
    drawerUsageLabel.textContent = product.usageLabel || "Usage Guide";
    drawerUsage.textContent = product.usageGuide || "";

    drawerPhoto.src = resolveImageUrl(product.imageUrl);
    drawerPhoto.alt = drawerTitle.textContent;
    applyImageTransform(drawerPhoto, product.imageTransform);

    // Flavor switcher if group has multiple variants
    if (group.variants.length > 1) {
      drawerFlavors.hidden = false;
      drawerFlavors.textContent = "";
      var switcher = document.createElement("div");
      switcher.className = "flavor-switcher";
      switcher.setAttribute("role", "tablist");

      group.variants.forEach(function (variant) {
        var isSelected = variant.id === product.id;
        var btn = document.createElement("button");
        btn.type = "button";
        btn.className = "flavor-tab" + (isSelected ? " is-active" : "");
        btn.setAttribute("role", "tab");
        btn.setAttribute("aria-selected", String(isSelected));

        var thumb = document.createElement("img");
        thumb.src = resolveImageUrl(variant.thumbnailUrl || variant.imageUrl);
        thumb.alt = "";
        thumb.className = "flavor-thumb";
        applyImageTransform(thumb, variant.imageTransform);
        thumb.setAttribute("aria-hidden", "true");

        var span = document.createElement("span");
        span.className = "flavor-tab-name";
        span.textContent = variant.variantLabel || variant.sizeLabel;

        btn.appendChild(thumb);
        btn.appendChild(span);

        btn.addEventListener("click", function () {
          selectedVariantByGroup[groupKey] = variant.id;
          renderGoodsGrid();
          renderProductDrawer(groupKey);
        });

        switcher.appendChild(btn);
      });

      drawerFlavors.appendChild(switcher);
    } else {
      drawerFlavors.hidden = true;
      drawerFlavors.textContent = "";
    }

    // Specs bar
    drawerSpecs.textContent = "";
    (product.specs || []).forEach(function (s) {
      var cell = document.createElement("div");
      cell.className = "drawer-spec-cell";
      var l = document.createElement("span");
      l.className = "drawer-spec-label";
      l.textContent = s.label;
      var v = document.createElement("span");
      v.className = "drawer-spec-val";
      v.textContent = s.value;
      cell.appendChild(l);
      cell.appendChild(v);
      drawerSpecs.appendChild(cell);
    });

    // Benefits
    drawerBenefits.textContent = "";
    (product.benefits || []).forEach(function (b) {
      var li = document.createElement("li");
      li.textContent = b;
      drawerBenefits.appendChild(li);
    });

    updateDrawerQtyControls();
  }

  function updateDrawerQtyControls() {
    if (!activeDrawerProduct) return;
    var maxQty = Math.min(50, Math.max(0, activeDrawerProduct.stockQty));
    if (drawerQty > maxQty && maxQty > 0) drawerQty = maxQty;
    if (drawerQty < 1) drawerQty = 1;
    drawerQtyVal.textContent = String(drawerQty);
    drawerQtyDec.disabled = drawerQty <= 1 || maxQty === 0;
    drawerQtyInc.disabled = drawerQty >= maxQty || maxQty === 0;
    drawerAddCartBtn.disabled = maxQty === 0;
    var labelSpan = drawerAddCartBtn.querySelector("span");
    if (labelSpan) {
      labelSpan.textContent =
        maxQty === 0
          ? "Out of Stock"
          : "Add to Cart — " + formatBDT(activeDrawerProduct.price * drawerQty);
    }
  }

  function openProductDrawer(groupKey, triggerEl) {
    lastProductTrigger = triggerEl || null;
    renderProductDrawer(groupKey);
    productDrawerBackdrop.hidden = false;
    productDrawerBackdrop.setAttribute("aria-hidden", "false");
    document.body.classList.add("drawer-open");
    window.requestAnimationFrame(function () {
      productDrawerBackdrop.classList.add("is-open");
      productDrawer.focus();
    });
  }

  function closeProductDrawer(restoreFocus) {
    if (!productDrawerBackdrop || productDrawerBackdrop.hidden) return;
    productDrawerBackdrop.classList.remove("is-open");
    productDrawerBackdrop.setAttribute("aria-hidden", "true");
    document.body.classList.remove("drawer-open");
    window.setTimeout(function () {
      productDrawerBackdrop.hidden = true;
      if (restoreFocus && lastProductTrigger) lastProductTrigger.focus();
    }, 220);
  }

  if (drawerQtyDec) {
    drawerQtyDec.addEventListener("click", function () {
      drawerQty = Math.max(1, drawerQty - 1);
      updateDrawerQtyControls();
    });
  }

  if (drawerQtyInc) {
    drawerQtyInc.addEventListener("click", function () {
      drawerQty += 1;
      updateDrawerQtyControls();
    });
  }

  if (drawerAddCartBtn) {
    drawerAddCartBtn.addEventListener("click", function () {
      if (!activeDrawerProduct) return;
      addToCart(activeDrawerProduct.id, drawerQty);
      closeProductDrawer(false);
    });
  }

  if (productDrawerClose) {
    productDrawerClose.addEventListener("click", function () {
      closeProductDrawer(true);
    });
  }

  if (productDrawerBackdrop) {
    productDrawerBackdrop.addEventListener("click", function (e) {
      if (e.target === productDrawerBackdrop) closeProductDrawer(true);
    });
  }

  /* ------------------------------------------------------------------------
     Cart Logic & Checkout Drawer
     ------------------------------------------------------------------------ */
  var cartCountEl = document.getElementById("cart-count");
  var openCartBtn = document.getElementById("open-cart-btn");
  var cartDrawerBackdrop = document.getElementById("cart-drawer-backdrop");
  var cartDrawer = document.getElementById("cart-drawer");
  var cartDrawerClose = document.getElementById("cart-drawer-close");
  var cartStepBadge = document.getElementById("cart-step-badge");
  var cartDrawerTitle = document.getElementById("cart-drawer-title");
  var cartView = document.getElementById("cart-view");
  var cartViewFooter = document.getElementById("cart-view-footer");
  var checkoutView = document.getElementById("checkout-view");
  var cartItemsList = document.getElementById("cart-items-list");
  var cartEmptyState = document.getElementById("cart-empty-state");
  var cartBrowseBtn = document.getElementById("cart-browse-btn");
  var cartSubtotalEl = document.getElementById("cart-subtotal");
  var proceedCheckoutBtn = document.getElementById("proceed-checkout-btn");
  var backToCartBtn = document.getElementById("back-to-cart-btn");

  var checkoutForm = document.getElementById("checkout-form");
  var coZone = document.getElementById("co-zone");
  var coSubtotal = document.getElementById("co-subtotal");
  var coPromoInput = document.getElementById("co-promo-input");
  var coPromoApplyBtn = document.getElementById("co-promo-apply-btn");
  var coPromoRemoveBtn = document.getElementById("co-promo-remove-btn");
  var coPromoFeedback = document.getElementById("co-promo-feedback");
  var coDiscountRow = document.getElementById("co-discount-row");
  var coDiscountLabel = document.getElementById("co-discount-label");
  var coDiscountAmount = document.getElementById("co-discount-amount");
  var coDeliveryLabel = document.getElementById("co-delivery-label");
  var coDeliveryFee = document.getElementById("co-delivery-fee");
  var coTotal = document.getElementById("co-total");
  var checkoutPaymentOptions = document.getElementById("checkout-payment-options");
  var checkoutBkashBox = document.getElementById("checkout-bkash-box");
  var checkoutBkashNumber = document.getElementById("checkout-bkash-number");
  var checkoutBkashType = document.getElementById("checkout-bkash-type");
  var checkoutBkashTotal = document.getElementById("checkout-bkash-total");
  var copyBkashCheckout = document.getElementById("copy-bkash-checkout");
  var goodsPaymentSubtitle = document.getElementById("goods-payment-subtitle");
  var goodsPaymentMeta = document.getElementById("goods-payment-meta");
  var checkoutError = document.getElementById("checkout-error");
  var placeOrderBtn = document.getElementById("place-order-btn");

  function getCartSubtotal() {
    var total = 0;
    cart.forEach(function (item) {
      var p = productsById.get(item.productId);
      if (p) total += p.price * item.quantity;
    });
    return total;
  }

  function getCartTotalCount() {
    return cart.reduce(function (sum, item) {
      return sum + item.quantity;
    }, 0);
  }

  function updateCartCountBadge() {
    if (cartCountEl) {
      cartCountEl.textContent = String(getCartTotalCount());
    }
  }

  function addToCart(productId, quantity) {
    var product = productsById.get(productId);
    if (!product || product.stockQty <= 0) {
      showToast("This item is currently out of stock.", false);
      return;
    }

    var existing = cart.find(function (item) {
      return item.productId === productId;
    });

    if (existing) {
      var nextQty = Math.min(product.stockQty, Math.min(50, existing.quantity + quantity));
      existing.quantity = nextQty;
    } else {
      cart.push({
        productId: productId,
        quantity: Math.min(product.stockQty, Math.min(50, quantity))
      });
    }

    saveCartToStorage();
    updateCartCountBadge();
    renderCartItems();

    var label = product.name + (product.variantLabel ? " (" + product.variantLabel + ")" : "");
    showToast("Added " + label + " to cart.", true);
  }

  function setCartQuantity(productId, newQty) {
    var product = productsById.get(productId);
    if (!product) return;
    if (newQty <= 0) {
      cart = cart.filter(function (i) {
        return i.productId !== productId;
      });
    } else {
      var item = cart.find(function (i) {
        return i.productId === productId;
      });
      if (item) {
        item.quantity = Math.min(product.stockQty, Math.min(50, newQty));
      }
    }
    saveCartToStorage();
    updateCartCountBadge();
    renderCartItems();
    updateCheckoutTotals();
  }

  function renderCartItems() {
    if (!cartItemsList) return;
    // Remove stale products no longer in catalog
    cart = cart.filter(function (item) {
      return productsById.has(item.productId);
    });

    cartItemsList.textContent = "";
    var isEmpty = cart.length === 0;
    if (cartEmptyState) cartEmptyState.hidden = !isEmpty;
    if (cartViewFooter) cartViewFooter.hidden = isEmpty;

    cart.forEach(function (item) {
      var product = productsById.get(item.productId);
      if (!product) return;

      var row = document.createElement("div");
      row.className = "cart-item";

      var thumbWrap = document.createElement("div");
      thumbWrap.className = "cart-item-thumb-wrap";
      var img = document.createElement("img");
      img.className = "cart-item-thumb";
      img.src = resolveImageUrl(product.thumbnailUrl || product.imageUrl);
      img.alt = product.name;
      applyImageTransform(img, product.imageTransform);
      thumbWrap.appendChild(img);

      var info = document.createElement("div");
      info.className = "cart-item-info";

      var top = document.createElement("div");
      top.className = "cart-item-top";
      var titleDiv = document.createElement("div");
      var h4 = document.createElement("h4");
      h4.className = "cart-item-name";
      h4.textContent =
        product.name + (product.variantLabel ? " — " + product.variantLabel : "");
      var meta = document.createElement("span");
      meta.className = "cart-item-meta";
      meta.textContent = product.sizeLabel + " · " + formatBDT(product.price) + " each";
      titleDiv.appendChild(h4);
      titleDiv.appendChild(meta);

      var removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "cart-item-remove";
      removeBtn.textContent = "Remove";
      removeBtn.addEventListener("click", function () {
        setCartQuantity(product.id, 0);
      });

      top.appendChild(titleDiv);
      top.appendChild(removeBtn);

      var bottom = document.createElement("div");
      bottom.className = "cart-item-bottom";

      var qtyBox = document.createElement("div");
      qtyBox.className = "cart-item-qty";
      var dec = document.createElement("button");
      dec.type = "button";
      dec.textContent = "−";
      dec.setAttribute("aria-label", "Decrease quantity");
      dec.addEventListener("click", function () {
        setCartQuantity(product.id, item.quantity - 1);
      });
      var qtySpan = document.createElement("span");
      qtySpan.textContent = String(item.quantity);
      var inc = document.createElement("button");
      inc.type = "button";
      inc.textContent = "+";
      inc.setAttribute("aria-label", "Increase quantity");
      inc.addEventListener("click", function () {
        setCartQuantity(product.id, item.quantity + 1);
      });
      qtyBox.appendChild(dec);
      qtyBox.appendChild(qtySpan);
      qtyBox.appendChild(inc);

      var lineTotal = document.createElement("span");
      lineTotal.className = "cart-item-line-total";
      lineTotal.textContent = formatBDT(product.price * item.quantity);

      bottom.appendChild(qtyBox);
      bottom.appendChild(lineTotal);

      info.appendChild(top);
      info.appendChild(bottom);

      row.appendChild(thumbWrap);
      row.appendChild(info);
      cartItemsList.appendChild(row);
    });

    if (cartSubtotalEl) {
      cartSubtotalEl.textContent = formatBDT(getCartSubtotal());
    }
  }

  function showCartStep(step) {
    var isCheckout = step === "checkout";
    cartView.hidden = isCheckout;
    cartViewFooter.hidden = isCheckout || cart.length === 0;
    checkoutView.hidden = !isCheckout;
    cartStepBadge.textContent = isCheckout ? "CHECKOUT" : "CART";
    cartDrawerTitle.textContent = isCheckout ? "DELIVERY & PAYMENT" : "YOUR ORDER";
    if (isCheckout) {
      updateCheckoutTotals();
      syncPaymentSelectionUI();
    }
  }

  function openCartDrawer(step) {
    renderCartItems();
    showCartStep(step || "cart");
    cartDrawerBackdrop.hidden = false;
    cartDrawerBackdrop.setAttribute("aria-hidden", "false");
    document.body.classList.add("drawer-open");
    window.requestAnimationFrame(function () {
      cartDrawerBackdrop.classList.add("is-open");
      cartDrawer.focus();
    });
  }

  function closeCartDrawer() {
    if (!cartDrawerBackdrop || cartDrawerBackdrop.hidden) return;
    cartDrawerBackdrop.classList.remove("is-open");
    cartDrawerBackdrop.setAttribute("aria-hidden", "true");
    document.body.classList.remove("drawer-open");
    window.setTimeout(function () {
      cartDrawerBackdrop.hidden = true;
    }, 220);
  }

  function isBkashAvailable() {
    var num = String((storeConfig && storeConfig.bkashNumber) || "").trim();
    return Boolean(storeConfig && storeConfig.bkashConfigured && num && !/x/i.test(num));
  }

  function getSelectedPaymentMethod() {
    if (!isBkashAvailable()) return "cod";
    var checked = checkoutForm
      ? checkoutForm.querySelector('input[name="paymentMethod"]:checked')
      : null;
    return checked && !checked.disabled ? checked.value : "cod";
  }

  function syncPaymentOptionsAvailability() {
    var available = isBkashAvailable();
    var bkashCard = checkoutForm ? checkoutForm.querySelector('[data-pay-card="bkash"]') : null;
    var bkashRadio = checkoutForm
      ? checkoutForm.querySelector('input[name="paymentMethod"][value="bkash"]')
      : null;
    var codRadio = checkoutForm
      ? checkoutForm.querySelector('input[name="paymentMethod"][value="cod"]')
      : null;

    if (bkashCard) bkashCard.hidden = !available;
    if (bkashRadio) {
      bkashRadio.disabled = !available;
      if (!available && bkashRadio.checked && codRadio) {
        codRadio.checked = true;
      }
    }
    if (checkoutPaymentOptions) {
      checkoutPaymentOptions.classList.toggle("is-single-option", !available);
    }

    if (goodsPaymentSubtitle) {
      goodsPaymentSubtitle.textContent = available
        ? "Order online with Cash on Delivery or bKash Send Money. Delivery ৳70 Inside Rajshahi and ৳130 Outside Rajshahi."
        : "Order online with Cash on Delivery. Delivery ৳70 Inside Rajshahi and ৳130 Outside Rajshahi.";
    }
    if (goodsPaymentMeta) {
      goodsPaymentMeta.textContent = available
        ? "Inside Rajshahi ৳70 · Outside Rajshahi ৳130 · Cash on Delivery & bKash"
        : "Inside Rajshahi ৳70 · Outside Rajshahi ৳130 · Cash on Delivery";
    }

    if (checkoutBkashNumber) {
      checkoutBkashNumber.textContent = available ? storeConfig.bkashNumber : "";
    }
    if (checkoutBkashType) {
      checkoutBkashType.textContent =
        (storeConfig && storeConfig.bkashAccountType) || "Personal (Send Money)";
    }

    syncPaymentSelectionUI();
  }

  function setPromoFeedback(msg, type) {
    if (!coPromoFeedback) return;
    coPromoFeedback.className = "promo-feedback" + (type ? " is-" + type : "");
    coPromoFeedback.textContent = msg || "";
  }

  function clearAppliedPromo(feedbackMsg, feedbackType) {
    appliedPromo = null;
    if (coPromoInput) {
      coPromoInput.readOnly = false;
      if (!feedbackMsg) coPromoInput.value = "";
    }
    if (coPromoApplyBtn) coPromoApplyBtn.hidden = false;
    if (coPromoRemoveBtn) coPromoRemoveBtn.hidden = true;
    setPromoFeedback(feedbackMsg || "", feedbackType || "");
  }

  function computeAppliedPromoDiscount(subtotal) {
    if (!appliedPromo) return 0;
    if (appliedPromo.minSubtotal > 0 && subtotal < appliedPromo.minSubtotal) {
      var minText = formatBDT(appliedPromo.minSubtotal);
      var codeText = appliedPromo.code;
      clearAppliedPromo(
        "Removed " + codeText + " (requires minimum subtotal of " + minText + ").",
        "error"
      );
      return 0;
    }
    var disc = 0;
    if (appliedPromo.discountType === "percent") {
      disc = Math.round((subtotal * appliedPromo.discountValue) / 100);
    } else {
      disc = appliedPromo.discountValue;
    }
    return Math.max(0, Math.min(subtotal, Math.floor(disc)));
  }

  function updateCheckoutTotals() {
    var subtotal = getCartSubtotal();
    var discount = computeAppliedPromoDiscount(subtotal);
    var zone = getDeliveryZone(coZone ? coZone.value : "inside_rajshahi");
    var total = Math.max(0, subtotal - discount) + zone.fee;

    if (coSubtotal) coSubtotal.textContent = formatBDT(subtotal);
    if (coDiscountRow) {
      coDiscountRow.hidden = !(appliedPromo && discount > 0);
      if (coDiscountLabel && appliedPromo) {
        coDiscountLabel.textContent = "Discount (" + appliedPromo.code + ")";
      }
      if (coDiscountAmount) {
        coDiscountAmount.textContent = "-" + formatBDT(discount);
      }
    }
    if (coDeliveryLabel) coDeliveryLabel.textContent = "Delivery (" + zone.label + ")";
    if (coDeliveryFee) coDeliveryFee.textContent = formatBDT(zone.fee);
    if (coTotal) coTotal.textContent = formatBDT(total);
    if (checkoutBkashTotal) checkoutBkashTotal.textContent = formatBDT(total);
    if (checkoutBkashNumber) {
      checkoutBkashNumber.textContent = isBkashAvailable() ? storeConfig.bkashNumber : "";
    }
    if (checkoutBkashType) {
      checkoutBkashType.textContent =
        (storeConfig && storeConfig.bkashAccountType) || "Personal (Send Money)";
    }
  }

  function syncPaymentSelectionUI() {
    var available = isBkashAvailable();
    var method = getSelectedPaymentMethod();
    document.querySelectorAll("[data-pay-card]").forEach(function (card) {
      card.classList.toggle("is-selected", card.getAttribute("data-pay-card") === method);
    });
    if (checkoutBkashBox) {
      checkoutBkashBox.hidden = !(available && method === "bkash");
    }
  }

  function copyTextToClipboard(text, btn) {
    var clean = String(text || "").trim();
    if (!clean) return;
    var done = function () {
      if (!btn) return;
      var orig = btn.textContent;
      btn.textContent = "Copied";
      window.setTimeout(function () {
        btn.textContent = orig;
      }, 1500);
    };
    var fallbackCopy = function () {
      try {
        var ta = document.createElement("textarea");
        ta.value = clean;
        ta.setAttribute("readonly", "");
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      } catch (e) {
        // ignore fallback copy errors
      }
      done();
    };
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(clean).then(done).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }
  }

  if (openCartBtn) {
    openCartBtn.addEventListener("click", function () {
      openCartDrawer("cart");
    });
  }

  if (cartDrawerClose) {
    cartDrawerClose.addEventListener("click", closeCartDrawer);
  }

  if (cartDrawerBackdrop) {
    cartDrawerBackdrop.addEventListener("click", function (e) {
      if (e.target === cartDrawerBackdrop) closeCartDrawer();
    });
  }

  if (cartBrowseBtn) {
    cartBrowseBtn.addEventListener("click", function () {
      closeCartDrawer();
      var goodsSec = document.getElementById("goods");
      if (goodsSec) goodsSec.scrollIntoView({ behavior: "smooth" });
    });
  }

  if (proceedCheckoutBtn) {
    proceedCheckoutBtn.addEventListener("click", function () {
      if (cart.length === 0) return;
      showCartStep("checkout");
    });
  }

  if (backToCartBtn) {
    backToCartBtn.addEventListener("click", function () {
      showCartStep("cart");
    });
  }

  if (coZone) {
    coZone.addEventListener("change", updateCheckoutTotals);
  }

  if (coPromoApplyBtn) {
    coPromoApplyBtn.addEventListener("click", function () {
      var rawCode = coPromoInput ? coPromoInput.value.trim().toUpperCase() : "";
      var subtotal = getCartSubtotal();

      if (!rawCode) {
        setPromoFeedback("Enter a promo or sale code first.", "error");
        if (coPromoInput) coPromoInput.focus();
        return;
      }
      if (subtotal <= 0) {
        setPromoFeedback("Add items to your cart first.", "error");
        return;
      }

      coPromoApplyBtn.disabled = true;
      coPromoApplyBtn.textContent = "Checking...";
      setPromoFeedback("", "");

      fetch("/api/promos/validate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify({ code: rawCode, subtotal: subtotal })
      })
        .then(function (res) {
          return res.json().then(function (data) {
            return { ok: res.ok, data: data };
          });
        })
        .then(function (result) {
          if (!result.ok || !result.data || !result.data.promo) {
            setPromoFeedback(
              (result.data && result.data.error) || "Invalid or inactive promo code.",
              "error"
            );
            return;
          }
          appliedPromo = result.data.promo;
          if (coPromoInput) {
            coPromoInput.value = appliedPromo.code;
            coPromoInput.readOnly = true;
          }
          coPromoApplyBtn.hidden = true;
          if (coPromoRemoveBtn) coPromoRemoveBtn.hidden = false;
          var savedText = formatBDT(result.data.discountAmount);
          setPromoFeedback("Code " + appliedPromo.code + " applied — saving " + savedText + ".", "success");
          updateCheckoutTotals();
        })
        .catch(function () {
          setPromoFeedback("Could not verify promo code right now.", "error");
        })
        .finally(function () {
          coPromoApplyBtn.disabled = false;
          coPromoApplyBtn.textContent = "Apply";
        });
    });
  }

  if (coPromoRemoveBtn) {
    coPromoRemoveBtn.addEventListener("click", function () {
      clearAppliedPromo("", "");
      updateCheckoutTotals();
    });
  }

  if (checkoutForm) {
    checkoutForm.querySelectorAll('input[name="paymentMethod"]').forEach(function (radio) {
      radio.addEventListener("change", syncPaymentSelectionUI);
    });

    checkoutForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (checkoutError) {
        checkoutError.className = "form-status";
        checkoutError.textContent = "";
      }

      if (cart.length === 0) {
        showCartStep("cart");
        return;
      }

      var formData = new FormData(checkoutForm);
      var payload = {
        customerName: String(formData.get("customerName") || "").trim(),
        customerPhone: normalizeBDPhone(formData.get("customerPhone")),
        customerEmail: String(formData.get("customerEmail") || "").trim(),
        shippingAddress: String(formData.get("shippingAddress") || "").trim(),
        deliveryZone: String(formData.get("deliveryZone") || "inside_rajshahi"),
        paymentMethod: getSelectedPaymentMethod(),
        promoCode: appliedPromo ? appliedPromo.code : undefined,
        notes: String(formData.get("notes") || "").trim(),
        items: cart.map(function (i) {
          return { productId: i.productId, quantity: i.quantity };
        })
      };

      if (payload.customerName.length < 2) {
        showCheckoutError("Please enter your full name.");
        return;
      }
      if (payload.customerPhone.replace(/[^\d]/g, "").length < 10) {
        showCheckoutError("Please enter a valid 11-digit phone number.");
        return;
      }
      if (payload.shippingAddress.length < 6) {
        showCheckoutError("Please enter your full delivery address.");
        return;
      }

      setPlaceOrderLoading(true);

      fetch("/api/orders", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json"
        },
        body: JSON.stringify(payload)
      })
        .then(function (res) {
          return res.json().then(function (data) {
            return { ok: res.ok, data: data };
          });
        })
        .then(function (result) {
          if (!result.ok) {
            showCheckoutError(
              (result.data && result.data.error) || "Could not place order. Please try again."
            );
            return;
          }

          // Success! Clear cart, refresh live stock, open Invoice / Confirmation Modal
          cart = [];
          saveCartToStorage();
          updateCartCountBadge();
          clearAppliedPromo("", "");
          checkoutForm.reset();
          syncPaymentOptionsAvailability();
          closeCartDrawer();
          fetchLiveProducts();

          if (result.data.bkash && result.data.bkash.isConfigured && result.data.bkash.number) {
            storeConfig.bkashNumber = result.data.bkash.number;
            storeConfig.bkashAccountType =
              result.data.bkash.accountType || storeConfig.bkashAccountType;
            storeConfig.bkashConfigured = true;
            syncPaymentOptionsAvailability();
          }

          var order = result.data.order;
          openInvoiceModal(order, order.customerPhone, true);
        })
        .catch(function () {
          showCheckoutError(
            "Unable to reach the server. Please check your connection or order via +8801585933836."
          );
        })
        .finally(function () {
          setPlaceOrderLoading(false);
        });
    });
  }

  function showCheckoutError(msg) {
    if (!checkoutError) return;
    checkoutError.className = "form-status is-error";
    checkoutError.textContent = msg;
  }

  function setPlaceOrderLoading(isLoading) {
    if (!placeOrderBtn) return;
    placeOrderBtn.disabled = isLoading;
    var span = placeOrderBtn.querySelector("span");
    if (span) span.textContent = isLoading ? "Placing Order..." : "Place Order";
  }

  if (copyBkashCheckout) {
    copyBkashCheckout.addEventListener("click", function () {
      if (!isBkashAvailable()) return;
      copyTextToClipboard(storeConfig.bkashNumber, copyBkashCheckout);
    });
  }

  /* ------------------------------------------------------------------------
     Track Order Modal
     ------------------------------------------------------------------------ */
  var trackBackdrop = document.getElementById("track-modal-backdrop");
  var trackModal = document.getElementById("track-modal");
  var trackClose = document.getElementById("track-modal-close");
  var openTrackBtn = document.getElementById("open-track-btn");
  var goodsTrackBtn = document.getElementById("goods-track-btn");
  var trackForm = document.getElementById("track-order-form");
  var trackOrderNumInput = document.getElementById("track-order-number");
  var trackPhoneInput = document.getElementById("track-order-phone");
  var trackError = document.getElementById("track-error");
  var trackSubmitBtn = document.getElementById("track-submit-btn");

  function openTrackModal() {
    setMenuOpen(false);
    if (trackError) {
      trackError.className = "form-status";
      trackError.textContent = "";
    }
    trackBackdrop.hidden = false;
    trackBackdrop.setAttribute("aria-hidden", "false");
    document.body.classList.add("drawer-open");
    window.requestAnimationFrame(function () {
      if (trackOrderNumInput) trackOrderNumInput.focus();
    });
  }

  function closeTrackModal() {
    if (!trackBackdrop || trackBackdrop.hidden) return;
    trackBackdrop.hidden = true;
    trackBackdrop.setAttribute("aria-hidden", "true");
    document.body.classList.remove("drawer-open");
  }

  if (openTrackBtn) openTrackBtn.addEventListener("click", openTrackModal);
  if (goodsTrackBtn) goodsTrackBtn.addEventListener("click", openTrackModal);
  var contactTrackBtn = document.getElementById("contact-track-btn");
  if (contactTrackBtn) contactTrackBtn.addEventListener("click", openTrackModal);
  if (trackClose) trackClose.addEventListener("click", closeTrackModal);
  if (trackBackdrop) {
    trackBackdrop.addEventListener("click", function (e) {
      if (e.target === trackBackdrop) closeTrackModal();
    });
  }

  if (trackForm) {
    trackForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (trackError) {
        trackError.className = "form-status";
        trackError.textContent = "";
      }

      var orderNum = trackOrderNumInput.value.trim().toUpperCase();
      var rawPhone = trackPhoneInput.value.trim();
      var phone = normalizeBDPhone(rawPhone);

      if (!orderNum || !phone) {
        trackError.className = "form-status is-error";
        trackError.textContent = "Please enter both your Order Number and Phone Number.";
        return;
      }

      trackSubmitBtn.disabled = true;
      var btnSpan = trackSubmitBtn.querySelector("span");
      if (btnSpan) btnSpan.textContent = "Searching...";

      var url =
        "/api/orders/" +
        encodeURIComponent(orderNum) +
        "?phone=" +
        encodeURIComponent(phone);

      fetch(url, { headers: { Accept: "application/json" } })
        .then(function (res) {
          return res.json().then(function (data) {
            return { ok: res.ok, data: data };
          });
        })
        .then(function (result) {
          if (!result.ok) {
            trackError.className = "form-status is-error";
            trackError.textContent =
              (result.data && result.data.error) || "Order not found.";
            return;
          }
          closeTrackModal();
          openInvoiceModal(result.data.order, phone, false);
        })
        .catch(function () {
          trackError.className = "form-status is-error";
          trackError.textContent = "Unable to connect to the server right now.";
        })
        .finally(function () {
          trackSubmitBtn.disabled = false;
          if (btnSpan) btnSpan.textContent = "Find Order";
        });
    });
  }

  /* ------------------------------------------------------------------------
     Order Confirmation, bKash TrxID Verification & Printable Invoice Modal
     ------------------------------------------------------------------------ */
  var invoiceBackdrop = document.getElementById("invoice-modal-backdrop");
  var invoiceModal = document.getElementById("invoice-modal");
  var invoiceClose = document.getElementById("invoice-modal-close");
  var printInvoiceBtn = document.getElementById("print-invoice-btn");
  var invTopBadge = document.getElementById("inv-top-badge");
  var invHeading = document.getElementById("invoice-modal-heading");

  var bkashVerifyPanel = document.getElementById("bkash-verify-panel");
  var invBkashNumberRow = document.getElementById("inv-bkash-number-row");
  var invBkashNumber = document.getElementById("inv-bkash-number");
  var invBkashType = document.getElementById("inv-bkash-type");
  var invBkashAmount = document.getElementById("inv-bkash-amount");
  var copyBkashInvoice = document.getElementById("copy-bkash-invoice");
  var bkashVerifyForm = document.getElementById("bkash-verify-form");
  var bkSenderInput = document.getElementById("bk-sender");
  var bkTrxIdInput = document.getElementById("bk-trxid");
  var bkAmountInput = document.getElementById("bk-amount");
  var bkSubmitBtn = document.getElementById("bk-submit-btn");
  var bkStatusEl = document.getElementById("bk-status");

  var invOrderNumber = document.getElementById("inv-order-number");
  var invDate = document.getElementById("inv-date");
  var invOrderStatus = document.getElementById("inv-order-status");
  var invPaymentStatus = document.getElementById("inv-payment-status");
  var invCustName = document.getElementById("inv-cust-name");
  var invCustPhone = document.getElementById("inv-cust-phone");
  var invCustEmail = document.getElementById("inv-cust-email");
  var invCustAddress = document.getElementById("inv-cust-address");
  var invDeliveryZone = document.getElementById("inv-delivery-zone");
  var invPayMethod = document.getElementById("inv-pay-method");
  var invPayStatusText = document.getElementById("inv-pay-status-text");
  var invTrxLine = document.getElementById("inv-trx-line");
  var invNotesLine = document.getElementById("inv-notes-line");
  var invItemsBody = document.getElementById("inv-items-body");
  var invSubtotal = document.getElementById("inv-subtotal");
  var invDiscountRow = document.getElementById("inv-discount-row");
  var invDiscountLabel = document.getElementById("inv-discount-label");
  var invDiscountAmount = document.getElementById("inv-discount-amount");
  var invDeliveryRowLabel = document.getElementById("inv-delivery-row-label");
  var invDeliveryFee = document.getElementById("inv-delivery-fee");
  var invGrandTotal = document.getElementById("inv-grand-total");

  function renderInvoiceOrder(order, isNewOrder) {
    activeInvoiceOrder = order;

    invTopBadge.textContent = isNewOrder ? "CONFIRMED" : "TRACKED";
    invHeading.textContent = isNewOrder ? "ORDER PLACED — OFFICIAL INVOICE" : "ORDER STATUS & INVOICE";

    invOrderNumber.textContent = order.orderNumber;
    invDate.textContent = order.createdAt
      ? new Date(order.createdAt).toLocaleString("en-GB", {
          year: "numeric",
          month: "short",
          day: "2-digit",
          hour: "2-digit",
          minute: "2-digit"
        })
      : "";

    invOrderStatus.textContent = "ORDER: " + formatStatusLabel(order.orderStatus);
    invPaymentStatus.textContent = "PAYMENT: " + formatStatusLabel(order.paymentStatus);

    invCustName.textContent = order.customerName;
    invCustPhone.textContent = "Phone: " + order.customerPhone;
    invCustEmail.textContent = order.customerEmail ? "Email: " + order.customerEmail : "";
    invCustEmail.hidden = !order.customerEmail;
    invCustAddress.textContent = order.shippingAddress;
    invDeliveryZone.textContent = "ZONE: " + String(order.deliveryZoneLabel || order.deliveryZone).toUpperCase();

    invPayMethod.textContent =
      order.paymentMethod === "bkash" ? "bKash Send Money" : "Cash on Delivery (COD)";
    invPayStatusText.textContent = formatStatusLabel(order.paymentStatus);

    var latestVerif =
      Array.isArray(order.paymentVerifications) && order.paymentVerifications.length > 0
        ? order.paymentVerifications[0]
        : null;

    if (latestVerif) {
      invTrxLine.hidden = false;
      invTrxLine.textContent =
        "bKash TrxID: " +
        latestVerif.transactionId +
        " (From " +
        latestVerif.senderNumber +
        " · " +
        formatBDT(latestVerif.paidAmount) +
        " · " +
        formatStatusLabel(latestVerif.status) +
        ")";
    } else {
      invTrxLine.hidden = true;
      invTrxLine.textContent = "";
    }

    if (order.notes) {
      invNotesLine.hidden = false;
      invNotesLine.textContent = "Note: " + order.notes;
    } else {
      invNotesLine.hidden = true;
      invNotesLine.textContent = "";
    }

    // Items table
    invItemsBody.textContent = "";
    (order.items || []).forEach(function (item) {
      var tr = document.createElement("tr");

      var tdSku = document.createElement("td");
      tdSku.textContent = item.sku;
      var tdName = document.createElement("td");
      tdName.textContent = item.name;
      var tdPrice = document.createElement("td");
      tdPrice.className = "num";
      tdPrice.textContent = formatBDT(item.unitPrice);
      var tdQty = document.createElement("td");
      tdQty.className = "num";
      tdQty.textContent = String(item.quantity);
      var tdTotal = document.createElement("td");
      tdTotal.className = "num";
      tdTotal.textContent = formatBDT(item.lineTotal);

      tr.appendChild(tdSku);
      tr.appendChild(tdName);
      tr.appendChild(tdPrice);
      tr.appendChild(tdQty);
      tr.appendChild(tdTotal);
      invItemsBody.appendChild(tr);
    });

    invSubtotal.textContent = formatBDT(order.subtotal);
    if (invDiscountRow) {
      var hasDiscount = Number(order.discountAmount || 0) > 0;
      invDiscountRow.hidden = !hasDiscount;
      if (hasDiscount) {
        if (invDiscountLabel) {
          invDiscountLabel.textContent =
            "Discount" + (order.promoCode ? " (" + order.promoCode + ")" : "");
        }
        if (invDiscountAmount) {
          invDiscountAmount.textContent = "-" + formatBDT(order.discountAmount);
        }
      }
    }
    invDeliveryRowLabel.textContent =
      "Delivery (" + (order.deliveryZoneLabel || order.deliveryZone) + ")";
    invDeliveryFee.textContent = formatBDT(order.deliveryFee);
    invGrandTotal.textContent = formatBDT(order.totalAmount);

    // Show bKash manual verification form only when bKash order still needs TrxID
    var activeBkashNum = isBkashAvailable() ? storeConfig.bkashNumber : "";
    var needsBkashProof =
      order.paymentMethod === "bkash" &&
      Boolean(activeBkashNum) &&
      order.orderStatus !== "cancelled" &&
      (order.paymentStatus === "pending" || order.paymentStatus === "rejected");

    bkashVerifyPanel.hidden = !needsBkashProof;
    if (needsBkashProof) {
      if (invBkashNumberRow) invBkashNumberRow.hidden = !activeBkashNum;
      invBkashNumber.textContent = activeBkashNum;
      invBkashType.textContent =
        (storeConfig && storeConfig.bkashAccountType) || "Personal (Send Money)";
      invBkashAmount.textContent = formatBDT(order.totalAmount);
      bkSenderInput.value = order.customerPhone || "";
      bkTrxIdInput.value = "";
      bkAmountInput.value = String(order.totalAmount);
      bkStatusEl.className = "form-status";
      bkStatusEl.textContent =
        order.paymentStatus === "rejected"
          ? "Previous TrxID was rejected. Please verify details and resubmit."
          : "";
    }
  }

  function openInvoiceModal(order, phoneForAuth, isNewOrder) {
    activeInvoicePhone = phoneForAuth || order.customerPhone || "";
    renderInvoiceOrder(order, isNewOrder);
    invoiceBackdrop.hidden = false;
    invoiceBackdrop.setAttribute("aria-hidden", "false");
    document.body.classList.add("drawer-open");
    window.requestAnimationFrame(function () {
      invoiceModal.focus();
    });
  }

  function closeInvoiceModal() {
    if (!invoiceBackdrop || invoiceBackdrop.hidden) return;
    invoiceBackdrop.hidden = true;
    invoiceBackdrop.setAttribute("aria-hidden", "true");
    document.body.classList.remove("drawer-open");
  }

  if (invoiceClose) invoiceClose.addEventListener("click", closeInvoiceModal);
  if (invoiceBackdrop) {
    invoiceBackdrop.addEventListener("click", function (e) {
      if (e.target === invoiceBackdrop) closeInvoiceModal();
    });
  }

  if (printInvoiceBtn) {
    printInvoiceBtn.addEventListener("click", function () {
      window.print();
    });
  }

  if (copyBkashInvoice) {
    copyBkashInvoice.addEventListener("click", function () {
      if (!isBkashAvailable()) return;
      copyTextToClipboard(storeConfig.bkashNumber, copyBkashInvoice);
    });
  }

  if (bkashVerifyForm) {
    bkashVerifyForm.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!activeInvoiceOrder) return;

      bkStatusEl.className = "form-status";
      bkStatusEl.textContent = "";

      var payload = {
        phone: normalizeBDPhone(activeInvoicePhone || activeInvoiceOrder.customerPhone),
        senderNumber: normalizeBDPhone(bkSenderInput.value.trim()),
        transactionId: bkTrxIdInput.value.trim().toUpperCase(),
        paidAmount: Number.parseInt(bkAmountInput.value, 10)
      };

      if (!payload.senderNumber || !payload.transactionId || !payload.paidAmount) {
        bkStatusEl.className = "form-status is-error";
        bkStatusEl.textContent = "Please fill in Sender Number, TrxID, and Paid Amount.";
        return;
      }

      bkSubmitBtn.disabled = true;
      bkSubmitBtn.textContent = "Submitting...";

      fetch(
        "/api/orders/" +
          encodeURIComponent(activeInvoiceOrder.orderNumber) +
          "/payment-verification",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json"
          },
          body: JSON.stringify(payload)
        }
      )
        .then(function (res) {
          return res.json().then(function (data) {
            return { ok: res.ok, data: data };
          });
        })
        .then(function (result) {
          if (!result.ok) {
            bkStatusEl.className = "form-status is-error";
            bkStatusEl.textContent =
              (result.data && result.data.error) || "Could not submit TrxID.";
            return;
          }

          activeInvoiceOrder.paymentStatus = "submitted";
          activeInvoiceOrder.paymentVerifications = [result.data.verification].concat(
            activeInvoiceOrder.paymentVerifications || []
          );
          renderInvoiceOrder(activeInvoiceOrder, false);
          showToast("bKash TrxID submitted for verification.", false);
        })
        .catch(function () {
          bkStatusEl.className = "form-status is-error";
          bkStatusEl.textContent = "Network error while submitting TrxID. Please retry.";
        })
        .finally(function () {
          bkSubmitBtn.disabled = false;
          bkSubmitBtn.textContent = "Submit bKash TrxID";
        });
    });
  }

  // Global Escape handler for all overlays
  document.addEventListener("keydown", function (event) {
    if (event.key !== "Escape") return;
    if (invoiceBackdrop && !invoiceBackdrop.hidden) {
      closeInvoiceModal();
    } else if (trackBackdrop && !trackBackdrop.hidden) {
      closeTrackModal();
    } else if (cartDrawerBackdrop && !cartDrawerBackdrop.hidden) {
      closeCartDrawer();
    } else if (productDrawerBackdrop && !productDrawerBackdrop.hidden) {
      closeProductDrawer(true);
    } else if (primaryNav && primaryNav.classList.contains("is-open")) {
      setMenuOpen(false);
    }
  });

  /* ------------------------------------------------------------------------
     Independent Inquiry Forms:
       1. Dedicated LABS "Request a Quote" (#software-quote-form -> software_solution)
       2. Standalone "General Help & Support" (#general-help-form -> general_help)
     ------------------------------------------------------------------------ */
  var FORMSPREE_ENDPOINT = "https://formspree.io/f/xvkrkndl";
  var EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

  function wireStandaloneInquiryForm(cfg) {
    var form = document.getElementById(cfg.formId);
    if (!form) return;

    var categorySelect = document.getElementById(cfg.categorySelectId);
    var extraInput = cfg.extraInputId ? document.getElementById(cfg.extraInputId) : null;
    var emailInput = document.getElementById(cfg.emailInputId);
    var emailError = document.getElementById(cfg.emailErrorId);
    var phoneInput = document.getElementById(cfg.phoneInputId);
    var messageInput = document.getElementById(cfg.messageInputId);
    var submitBtn = document.getElementById(cfg.submitBtnId);
    var submitLabel = submitBtn ? submitBtn.querySelector("span") : null;
    var statusEl = document.getElementById(cfg.statusElId);

    function clearStatus() {
      if (!statusEl) return;
      statusEl.className = "form-status";
      statusEl.textContent = "";
    }

    function setBusy(busy) {
      if (!submitBtn) return;
      submitBtn.disabled = busy;
      submitBtn.setAttribute("aria-busy", String(busy));
      if (submitLabel) {
        submitLabel.textContent = busy ? "Sending..." : cfg.defaultButtonText;
      }
    }

    function validateEmail() {
      if (!emailInput || !emailError) return true;
      var value = emailInput.value.trim();

      if (!value) {
        emailInput.classList.add("is-invalid");
        emailInput.setAttribute("aria-invalid", "true");
        emailError.textContent = "Please enter your email address.";
        return false;
      }

      if (!EMAIL_REGEX.test(value)) {
        emailInput.classList.add("is-invalid");
        emailInput.setAttribute("aria-invalid", "true");
        emailError.textContent = "Please enter a valid email address (e.g., name@domain.com).";
        return false;
      }

      emailInput.classList.remove("is-invalid");
      emailInput.setAttribute("aria-invalid", "false");
      emailError.textContent = "";
      return true;
    }

    if (emailInput) {
      emailInput.addEventListener("blur", function () {
        if (emailInput.value.trim().length > 0) validateEmail();
      });
      emailInput.addEventListener("input", function () {
        if (emailInput.classList.contains("is-invalid")) validateEmail();
        clearStatus();
      });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!validateEmail()) {
        emailInput.focus();
        return;
      }

      var submittedEmail = emailInput.value.trim();
      var messageVal = messageInput ? messageInput.value.trim() : "";
      if (messageVal.length < 4) {
        if (statusEl) {
          statusEl.className = "form-status is-error";
          statusEl.textContent = cfg.emptyMessageError;
        }
        if (messageInput) messageInput.focus();
        return;
      }

      var serviceCategory = categorySelect ? categorySelect.value : cfg.defaultCategory;
      var phoneVal = phoneInput ? normalizeBDPhone(phoneInput.value) : "";
      var extraVal = extraInput ? extraInput.value.trim() : "";
      if (cfg.extraFieldKey === "orderNumber" && extraVal) {
        extraVal = extraVal.toUpperCase();
      }

      var apiPayload = {
        inquiryType: cfg.inquiryType,
        serviceCategory: serviceCategory,
        email: submittedEmail,
        phone: phoneVal || undefined,
        message: messageVal
      };
      if (cfg.extraFieldKey && extraVal) {
        apiPayload[cfg.extraFieldKey] = extraVal;
      }

      var endpoint = form.getAttribute("action") || FORMSPREE_ENDPOINT;
      var formData = new FormData();
      formData.append("inquiry_type", cfg.inquiryType);
      formData.append("category", serviceCategory);
      formData.append("email", submittedEmail);
      if (phoneVal) formData.append("phone", phoneVal);
      if (cfg.extraFormKey && extraVal) formData.append(cfg.extraFormKey, extraVal);
      formData.append("message", messageVal);
      formData.append("_subject", cfg.subjectPrefix + serviceCategory);

      clearStatus();
      setBusy(true);

      var backendReq =
        window.location.protocol === "file:"
          ? Promise.resolve({ ok: false })
          : fetch("/api/inquiries", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Accept: "application/json"
              },
              body: JSON.stringify(apiPayload)
            })
              .then(function (r) {
                return r.json().then(function (d) {
                  return { ok: r.ok, data: d };
                });
              })
              .catch(function () {
                return { ok: false };
              });

      var skipClientFormspree =
        window.location.protocol !== "file:" &&
        Boolean(storeConfig && storeConfig.serverFormspreeConfigured);

      var formspreeReq = skipClientFormspree
        ? Promise.resolve({ ok: false })
        : fetch(endpoint, {
            method: "POST",
            body: formData,
            headers: { Accept: "application/json" }
          })
            .then(function (r) {
              return { ok: r.ok };
            })
            .catch(function () {
              return { ok: false };
            });

      Promise.all([backendReq, formspreeReq])
        .then(function (results) {
          var dbRes = results[0];
          var fsRes = results[1];

          if (dbRes.ok || fsRes.ok) {
            form.reset();
            emailInput.classList.remove("is-invalid");
            emailInput.setAttribute("aria-invalid", "false");
            emailError.textContent = "";

            if (statusEl) {
              statusEl.className = "form-status is-success";
              statusEl.textContent = cfg.successMessage(serviceCategory, submittedEmail);
            }
            return;
          }

          var errMsg =
            (dbRes.data && dbRes.data.error) ||
            "Unable to submit right now. Please try again or reach us at dodomi.ltd@gmail.com / +8801585933836.";
          if (statusEl) {
            statusEl.className = "form-status is-error";
            statusEl.textContent = errMsg;
          }
        })
        .finally(function () {
          setBusy(false);
        });
    });
  }

  // 1. Dedicated Dodomi LABS Software Quote Form
  wireStandaloneInquiryForm({
    inquiryType: "software_solution",
    formId: "software-quote-form",
    categorySelectId: "sw-service-select",
    extraInputId: "sw-business-input",
    extraFieldKey: "businessName",
    extraFormKey: "business_name",
    emailInputId: "sw-email-input",
    emailErrorId: "sw-email-error",
    phoneInputId: "sw-phone-input",
    messageInputId: "sw-message-input",
    submitBtnId: "sw-submit-btn",
    statusElId: "sw-form-status",
    defaultButtonText: "Request a Quote",
    defaultCategory: "Custom Business Website",
    subjectPrefix: "[DVL SOFTWARE SOLUTION] ",
    emptyMessageError: "Please share a brief overview of your project requirements.",
    successMessage: function (cat, email) {
      return (
        'Software quote request received for "' +
        cat +
        '" (' +
        email +
        "). Our engineering team will review your scope and reply directly."
      );
    }
  });

  // 2. Standalone General Help & Support Form
  wireStandaloneInquiryForm({
    inquiryType: "general_help",
    formId: "general-help-form",
    categorySelectId: "gh-topic-select",
    extraInputId: "gh-order-input",
    extraFieldKey: "orderNumber",
    extraFormKey: "order_number",
    emailInputId: "gh-email-input",
    emailErrorId: "gh-email-error",
    phoneInputId: "gh-phone-input",
    messageInputId: "gh-message-input",
    submitBtnId: "gh-submit-btn",
    statusElId: "gh-form-status",
    defaultButtonText: "Send Help Request",
    defaultCategory: "Order & Shipping Help",
    subjectPrefix: "[DVL GENERAL HELP] ",
    emptyMessageError: "Please tell us how we can help.",
    successMessage: function (cat, email) {
      return (
        'Support request received under "' +
        cat +
        '" (' +
        email +
        "). Our team will follow up shortly."
      );
    }
  });

  /* ------------------------------------------------------------------------
     Hydrate Live Store Config & Catalog from Express API
     ------------------------------------------------------------------------ */
  function fetchStoreConfig() {
    if (window.location.protocol === "file:") return;
    fetch("/api/config", { headers: { Accept: "application/json" } })
      .then(function (res) {
        return res.ok ? res.json() : null;
      })
      .then(function (data) {
        if (!data) return;
        storeConfig = data;
        if (coZone && Array.isArray(data.deliveryZones) && data.deliveryZones.length > 0) {
          var currentVal = coZone.value;
          coZone.textContent = "";
          data.deliveryZones.forEach(function (z) {
            var opt = document.createElement("option");
            opt.value = z.id;
            opt.textContent = z.label + " — " + formatBDT(z.fee);
            coZone.appendChild(opt);
          });
          if (currentVal) coZone.value = currentVal;
        }
        renderGoodsGrid();
        syncPaymentOptionsAvailability();
        updateCheckoutTotals();
      })
      .catch(function () {
        // fallback config already active
      });
  }

  function fetchLiveProducts() {
    if (window.location.protocol === "file:") return;
    fetch("/api/products", { headers: { Accept: "application/json" } })
      .then(function (res) {
        return res.ok ? res.json() : null;
      })
      .then(function (data) {
        if (data && Array.isArray(data.products) && data.products.length > 0) {
          productsList = data.products;
          rebuildProductIndex();
          renderGoodsGrid();
          renderCartItems();
          updateCartCountBadge();
        }
      })
      .catch(function () {
        // fallback products remain rendered
      });
  }

  /* ------------------------------------------------------------------------
     Initial Boot
     ------------------------------------------------------------------------ */
  rebuildProductIndex();
  loadCartFromStorage();
  renderGoodsGrid();
  updateCartCountBadge();
  syncPaymentOptionsAvailability();
  updateCheckoutTotals();
  fetchStoreConfig();
  fetchLiveProducts();
})();
