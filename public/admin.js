/* ==========================================================================
   DODOMI VENTURES LIMITED — Admin Console Controller
   ========================================================================== */

(function () {
  "use strict";

  var STORAGE_KEY = "dodomi_dvl_admin_key";
  var adminKey = "";
  var cachedOrders = [];
  var cachedVerifications = [];
  var cachedProducts = [];
  var cachedInquiries = [];
  var cachedPromos = [];

  var CATALOG_TAXONOMY = [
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

  var authSection = document.getElementById("admin-auth-section");
  var dashboardSection = document.getElementById("admin-dashboard");
  var loginForm = document.getElementById("admin-login-form");
  var keyInput = document.getElementById("admin-key-input");
  var loginError = document.getElementById("admin-login-error");
  var loginBtn = document.getElementById("admin-login-btn");
  var logoutBtn = document.getElementById("admin-logout-btn");
  var refreshBtn = document.getElementById("admin-refresh-btn");
  var globalStatus = document.getElementById("admin-global-status");

  var statPendingOrders = document.getElementById("stat-pending-orders");
  var statPendingTrx = document.getElementById("stat-pending-trx");
  var statLowStock = document.getElementById("stat-low-stock");
  var statRevenue = document.getElementById("stat-revenue");

  var ordersListEl = document.getElementById("admin-orders-list");
  var verifsListEl = document.getElementById("admin-verifs-list");
  var productsTbody = document.getElementById("admin-products-tbody");
  var toggleAddProductBtn = document.getElementById("toggle-add-product-btn");
  var cancelAddProductBtn = document.getElementById("cancel-add-product-btn");
  var addProductForm = document.getElementById("admin-add-product-form");
  var npFormTitle = document.getElementById("np-form-title");
  var npEditId = document.getElementById("np-edit-id");
  var npSku = document.getElementById("np-sku");
  var npName = document.getElementById("np-name");
  var npSize = document.getElementById("np-size");
  var npCategory = document.getElementById("np-category");
  var npSubcategory = document.getElementById("np-subcategory");
  var npSubcategoryHint = document.getElementById("np-subcategory-hint");
  var npPrice = document.getElementById("np-price");
  var npComparePrice = document.getElementById("np-compare-price");
  var npStock = document.getElementById("np-stock");
  var npSummary = document.getElementById("np-summary");
  var npImageFile = document.getElementById("np-image-file");
  var npUploadMeta = document.getElementById("np-upload-meta");
  var npImageUrl = document.getElementById("np-image-url");
  var npThumbUrl = document.getElementById("np-thumb-url");
  var npSubmitBtn = document.getElementById("np-submit-btn");

  function findCategoryObj(categoryName) {
    for (var i = 0; i < CATALOG_TAXONOMY.length; i++) {
      if (CATALOG_TAXONOMY[i].name === categoryName) return CATALOG_TAXONOMY[i];
    }
    return CATALOG_TAXONOMY[0];
  }

  function updateSubcategoryHint() {
    if (!npSubcategoryHint || !npCategory || !npSubcategory) return;
    var catObj = findCategoryObj(npCategory.value);
    var subName = npSubcategory.value;
    var subObj = null;
    for (var i = 0; i < catObj.subcategories.length; i++) {
      if (catObj.subcategories[i].name === subName) {
        subObj = catObj.subcategories[i];
        break;
      }
    }
    npSubcategoryHint.textContent = subObj ? "Includes: " + subObj.hint : "";
  }

  function populateSubcategoryDropdown(categoryName, selectedSubcategory) {
    if (!npSubcategory) return;
    var catObj = findCategoryObj(categoryName);
    npSubcategory.textContent = "";
    catObj.subcategories.forEach(function (sub) {
      var opt = document.createElement("option");
      opt.value = sub.name;
      opt.textContent = sub.name + " — " + sub.hint;
      if (selectedSubcategory && sub.name === selectedSubcategory) {
        opt.selected = true;
      }
      npSubcategory.appendChild(opt);
    });
    updateSubcategoryHint();
  }

  function initTaxonomyDropdowns() {
    if (!npCategory || !npSubcategory) return;
    npCategory.textContent = "";
    CATALOG_TAXONOMY.forEach(function (cat) {
      var opt = document.createElement("option");
      opt.value = cat.name;
      opt.textContent = cat.name;
      npCategory.appendChild(opt);
    });
    populateSubcategoryDropdown(CATALOG_TAXONOMY[0].name);

    npCategory.addEventListener("change", function () {
      populateSubcategoryDropdown(npCategory.value);
    });
    npSubcategory.addEventListener("change", updateSubcategoryHint);
  }

  function openProductFormForAdd() {
    if (!addProductForm) return;
    addProductForm.reset();
    if (npEditId) npEditId.value = "";
    if (npFormTitle) npFormTitle.textContent = "Add New Product SKU";
    if (npSku) npSku.readOnly = false;
    if (npSubmitBtn) npSubmitBtn.textContent = "Create Product";
    if (npCategory) npCategory.value = CATALOG_TAXONOMY[0].name;
    populateSubcategoryDropdown(CATALOG_TAXONOMY[0].name);
    if (npPrice) npPrice.value = "250";
    if (npComparePrice) npComparePrice.value = "";
    if (npStock) npStock.value = "50";
    if (npImageUrl) npImageUrl.value = "";
    if (npThumbUrl) npThumbUrl.value = "";
    if (npUploadMeta) {
      npUploadMeta.textContent = "No image uploaded yet (auto-generates WebP thumb + main).";
    }
    addProductForm.hidden = false;
    if (npSku) npSku.focus();
  }

  function openProductFormForEdit(product) {
    if (!addProductForm || !product) return;
    if (npEditId) npEditId.value = String(product.id);
    if (npFormTitle) npFormTitle.textContent = "Edit Product — " + product.sku;
    if (npSku) {
      npSku.value = product.sku;
      npSku.readOnly = true;
    }
    if (npName) npName.value = product.name || "";
    if (npSize) npSize.value = product.sizeLabel || "";
    var catObj = findCategoryObj(product.category);
    if (npCategory) npCategory.value = catObj.name;
    populateSubcategoryDropdown(catObj.name, product.subcategory);
    if (npPrice) npPrice.value = String(product.price);
    if (npComparePrice) {
      npComparePrice.value =
        product.compareAtPrice !== null && product.compareAtPrice !== undefined
          ? String(product.compareAtPrice)
          : "";
    }
    if (npStock) npStock.value = String(product.stockQty);
    if (npSummary) npSummary.value = product.summary || "";
    if (npImageUrl) npImageUrl.value = "";
    if (npThumbUrl) npThumbUrl.value = "";
    if (npUploadMeta) {
      npUploadMeta.textContent =
        "Current image kept unless you upload a new photo (auto-generates WebP thumb + main).";
    }
    if (npSubmitBtn) npSubmitBtn.textContent = "Save Product Changes";
    addProductForm.hidden = false;
    addProductForm.scrollIntoView({ behavior: "smooth", block: "nearest" });
    if (npCategory) npCategory.focus();
  }

  initTaxonomyDropdowns();

  var filterOrderQ = document.getElementById("filter-order-q");
  var filterOrderStatus = document.getElementById("filter-order-status");
  var filterPaymentStatus = document.getElementById("filter-payment-status");
  var filterVerifStatus = document.getElementById("filter-verif-status");
  var filterInquiryType = document.getElementById("filter-inquiry-type");
  var filterInquiryStatus = document.getElementById("filter-inquiry-status");
  var inquiriesListEl = document.getElementById("admin-inquiries-list");

  var paymentSettingsForm = document.getElementById("admin-payment-settings-form");
  var psBkashNumber = document.getElementById("ps-bkash-number");
  var psBkashType = document.getElementById("ps-bkash-type");
  var psBkashState = document.getElementById("ps-bkash-state");
  var psSaveBtn = document.getElementById("ps-save-btn");
  var psClearBtn = document.getElementById("ps-clear-btn");

  var promoForm = document.getElementById("admin-promo-form");
  var promoCodeInput = document.getElementById("promo-code-input");
  var promoTypeSelect = document.getElementById("promo-type-select");
  var promoValueInput = document.getElementById("promo-value-input");
  var promoMinInput = document.getElementById("promo-min-input");
  var promoCreateBtn = document.getElementById("promo-create-btn");
  var promoCountBadge = document.getElementById("promo-count-badge");
  var promosTbody = document.getElementById("admin-promos-tbody");

  var invoiceBackdrop = document.getElementById("admin-invoice-backdrop");
  var invoiceCloseBtn = document.getElementById("admin-invoice-close");
  var invoicePrintBtn = document.getElementById("admin-print-btn");
  var invoiceSheet = document.getElementById("admin-invoice-sheet");

  function formatBDT(amount) {
    return "৳" + Number(amount || 0).toLocaleString("en-BD");
  }

  function formatLabel(str) {
    return String(str || "")
      .replace(/_/g, " ")
      .toUpperCase();
  }

  function formatDate(iso) {
    if (!iso) return "";
    return new Date(iso).toLocaleString("en-GB", {
      year: "numeric",
      month: "short",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit"
    });
  }

  function showGlobalStatus(msg, isError) {
    if (!globalStatus) return;
    globalStatus.className = "form-status " + (isError ? "is-error" : "is-success");
    globalStatus.textContent = msg;
    window.clearTimeout(showGlobalStatus._t);
    showGlobalStatus._t = window.setTimeout(function () {
      globalStatus.className = "form-status";
      globalStatus.textContent = "";
    }, 4000);
  }

  function apiFetch(path, options) {
    var opts = Object.assign({ headers: {} }, options || {});
    opts.headers = Object.assign(
      {
        Accept: "application/json",
        "X-Admin-Key": adminKey
      },
      opts.headers
    );
    if (opts.body && typeof opts.body !== "string") {
      opts.headers["Content-Type"] = "application/json";
      opts.body = JSON.stringify(opts.body);
    }

    return fetch(path, opts).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) {
          var err = new Error((data && data.error) || "Request failed (" + res.status + ")");
          err.status = res.status;
          throw err;
        }
        return data;
      });
    });
  }

  /* ------------------------------------------------------------------------
     Tabs
     ------------------------------------------------------------------------ */
  var tabButtons = document.querySelectorAll("[data-admin-tab]");
  var panels = {
    orders: document.getElementById("panel-orders"),
    verifications: document.getElementById("panel-verifications"),
    products: document.getElementById("panel-products"),
    inquiries: document.getElementById("panel-inquiries"),
    settings: document.getElementById("panel-settings")
  };

  tabButtons.forEach(function (btn) {
    btn.addEventListener("click", function () {
      var target = btn.getAttribute("data-admin-tab");
      tabButtons.forEach(function (b) {
        var active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-selected", String(active));
      });
      Object.keys(panels).forEach(function (key) {
        if (panels[key]) panels[key].hidden = key !== target;
      });
    });
  });

  /* ------------------------------------------------------------------------
     Load & Render All Data
     ------------------------------------------------------------------------ */
  function loadAllData() {
    var q = filterOrderQ ? filterOrderQ.value.trim() : "";
    var oStatus = filterOrderStatus ? filterOrderStatus.value : "";
    var pStatus = filterPaymentStatus ? filterPaymentStatus.value : "";
    var vStatus = filterVerifStatus ? filterVerifStatus.value : "all";

    var orderParams = new URLSearchParams();
    if (q) orderParams.set("q", q);
    if (oStatus) orderParams.set("status", oStatus);
    if (pStatus) orderParams.set("paymentStatus", pStatus);

    var inqParams = new URLSearchParams();
    if (filterInquiryType && filterInquiryType.value) {
      inqParams.set("type", filterInquiryType.value);
    }
    if (filterInquiryStatus && filterInquiryStatus.value) {
      inqParams.set("status", filterInquiryStatus.value);
    }

    return Promise.all([
      apiFetch("/api/admin/orders?" + orderParams.toString()),
      apiFetch("/api/admin/payment-verifications?status=" + encodeURIComponent(vStatus)),
      apiFetch("/api/admin/products"),
      apiFetch("/api/admin/settings/payment"),
      apiFetch("/api/admin/inquiries?" + inqParams.toString()),
      apiFetch("/api/admin/promos")
    ]).then(function (results) {
      cachedOrders = results[0].orders || [];
      cachedVerifications = results[1].verifications || [];
      cachedProducts = results[2].products || [];
      cachedInquiries = results[4].inquiries || [];
      cachedPromos = results[5].promos || [];

      updateStats();
      renderOrders();
      renderVerifications();
      renderProducts();
      renderPaymentSettings(results[3]);
      renderInquiries();
      renderPromos();
    });
  }

  function renderPaymentSettings(settings) {
    if (!settings) return;
    if (psBkashNumber) {
      psBkashNumber.value = settings.bkashConfigured ? settings.bkashNumber || "" : "";
    }
    if (psBkashType && settings.bkashAccountType) {
      var hasOpt = Array.from(psBkashType.options).some(function (opt) {
        return opt.value === settings.bkashAccountType;
      });
      if (!hasOpt) {
        var extra = document.createElement("option");
        extra.value = settings.bkashAccountType;
        extra.textContent = settings.bkashAccountType;
        psBkashType.appendChild(extra);
      }
      psBkashType.value = settings.bkashAccountType;
    }
    if (psBkashState) {
      if (settings.bkashConfigured) {
        psBkashState.textContent = "ACTIVE ON CHECKOUT (" + settings.bkashNumber + ")";
        psBkashState.classList.add("is-live");
      } else {
        psBkashState.textContent = "HIDDEN ON CHECKOUT (COD ONLY)";
        psBkashState.classList.remove("is-live");
      }
    }
  }

  function savePaymentSettings(numberValue, accountTypeValue) {
    if (psSaveBtn) psSaveBtn.disabled = true;
    if (psClearBtn) psClearBtn.disabled = true;
    return apiFetch("/api/admin/settings/payment", {
      method: "PUT",
      body: {
        bkashNumber: numberValue,
        bkashAccountType: accountTypeValue
      }
    })
      .then(function (updated) {
        renderPaymentSettings(updated);
        if (updated.bkashConfigured) {
          showGlobalStatus(
            "Saved bKash number (" + updated.bkashNumber + "). bKash Send Money is now live at checkout.",
            false
          );
        } else {
          showGlobalStatus(
            "Cleared bKash number. Checkout now shows Cash on Delivery (COD) only.",
            false
          );
        }
      })
      .catch(function (err) {
        showGlobalStatus(err.message, true);
      })
      .finally(function () {
        if (psSaveBtn) psSaveBtn.disabled = false;
        if (psClearBtn) psClearBtn.disabled = false;
      });
  }

  if (paymentSettingsForm) {
    paymentSettingsForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var num = psBkashNumber ? psBkashNumber.value.trim() : "";
      var type = psBkashType ? psBkashType.value : "Personal (Send Money)";
      savePaymentSettings(num, type);
    });
  }

  if (psClearBtn) {
    psClearBtn.addEventListener("click", function () {
      if (psBkashNumber) psBkashNumber.value = "";
      var type = psBkashType ? psBkashType.value : "Personal (Send Money)";
      savePaymentSettings("", type);
    });
  }

  function updateStats() {
    var pendingOrders = cachedOrders.filter(function (o) {
      return o.orderStatus === "pending";
    }).length;
    var pendingTrx = cachedVerifications.filter(function (v) {
      return v.status === "pending";
    }).length;
    var lowStock = cachedProducts.filter(function (p) {
      return p.isActive && p.stockQty <= 5;
    }).length;
    var activeTotal = cachedOrders
      .filter(function (o) {
        return o.orderStatus !== "cancelled";
      })
      .reduce(function (sum, o) {
        return sum + Number(o.totalAmount || 0);
      }, 0);

    statPendingOrders.textContent = String(pendingOrders);
    statPendingTrx.textContent = String(pendingTrx);
    statLowStock.textContent = String(lowStock);
    statRevenue.textContent = formatBDT(activeTotal);
  }

  function renderOrders() {
    ordersListEl.textContent = "";
    if (cachedOrders.length === 0) {
      var empty = document.createElement("div");
      empty.className = "admin-empty";
      empty.textContent = "No orders match the current filters.";
      ordersListEl.appendChild(empty);
      return;
    }

    cachedOrders.forEach(function (order) {
      var card = document.createElement("article");
      card.className = "admin-order-card";

      // Header
      var head = document.createElement("div");
      head.className = "admin-order-head";

      var headLeft = document.createElement("div");
      var num = document.createElement("span");
      num.className = "admin-order-id";
      num.textContent = order.orderNumber;
      var dt = document.createElement("span");
      dt.className = "admin-order-date";
      dt.textContent = formatDate(order.createdAt);
      headLeft.appendChild(num);
      headLeft.appendChild(dt);

      var pills = document.createElement("div");
      pills.className = "inv-status-pills";
      var p1 = document.createElement("span");
      p1.className = "inv-pill";
      p1.textContent = "ORDER: " + formatLabel(order.orderStatus);
      var p2 = document.createElement("span");
      p2.className = "inv-pill inv-pill-accent";
      p2.textContent =
        formatLabel(order.paymentMethod) + " · " + formatLabel(order.paymentStatus);
      pills.appendChild(p1);
      pills.appendChild(p2);

      head.appendChild(headLeft);
      head.appendChild(pills);
      card.appendChild(head);

      // 3-Column body
      var grid = document.createElement("div");
      grid.className = "admin-order-grid";

      // Customer column
      var col1 = document.createElement("div");
      var l1 = document.createElement("span");
      l1.className = "admin-block-label";
      l1.textContent = "Customer & Shipping";
      col1.appendChild(l1);

      var cName = document.createElement("p");
      cName.className = "admin-text";
      var cNameStrong = document.createElement("strong");
      cNameStrong.textContent = order.customerName + " (" + order.customerPhone + ")";
      cName.appendChild(cNameStrong);
      col1.appendChild(cName);

      var cAddr = document.createElement("p");
      cAddr.className = "admin-text";
      cAddr.textContent = order.shippingAddress + " — " + order.deliveryZoneLabel;
      col1.appendChild(cAddr);

      if (order.notes) {
        var cNotes = document.createElement("p");
        cNotes.className = "admin-text";
        cNotes.textContent = "Note: " + order.notes;
        col1.appendChild(cNotes);
      }

      // Items column
      var col2 = document.createElement("div");
      var l2 = document.createElement("span");
      l2.className = "admin-block-label";
      l2.textContent = "Items";
      col2.appendChild(l2);

      var ul = document.createElement("ul");
      ul.className = "admin-items-mini";
      (order.items || []).forEach(function (item) {
        var li = document.createElement("li");
        li.textContent =
          item.quantity + "× " + item.name + " (" + formatBDT(item.lineTotal) + ")";
        ul.appendChild(li);
      });
      col2.appendChild(ul);

      // Totals & Payment column
      var col3 = document.createElement("div");
      var l3 = document.createElement("span");
      l3.className = "admin-block-label";
      l3.textContent = "Totals & Payment";
      col3.appendChild(l3);

      var tSub = document.createElement("p");
      tSub.className = "admin-text";
      tSub.textContent =
        "Subtotal: " + formatBDT(order.subtotal) + " + Delivery: " + formatBDT(order.deliveryFee);
      col3.appendChild(tSub);

      if (order.discountAmount > 0) {
        var tDisc = document.createElement("p");
        tDisc.className = "admin-text";
        tDisc.textContent =
          "Discount" +
          (order.promoCode ? " (" + order.promoCode + ")" : "") +
          ": -" +
          formatBDT(order.discountAmount);
        col3.appendChild(tDisc);
      }

      var tTotal = document.createElement("p");
      tTotal.className = "admin-text";
      var tStrong = document.createElement("strong");
      tStrong.textContent = "Total: " + formatBDT(order.totalAmount);
      tTotal.appendChild(tStrong);
      col3.appendChild(tTotal);

      var latestVerif =
        order.paymentVerifications && order.paymentVerifications[0]
          ? order.paymentVerifications[0]
          : null;
      if (latestVerif) {
        var trxP = document.createElement("p");
        trxP.className = "admin-text";
        trxP.textContent =
          "TrxID: " +
          latestVerif.transactionId +
          " (" +
          formatBDT(latestVerif.paidAmount) +
          ", " +
          formatLabel(latestVerif.status) +
          ")";
        col3.appendChild(trxP);
      }

      grid.appendChild(col1);
      grid.appendChild(col2);
      grid.appendChild(col3);
      card.appendChild(grid);

      // Controls row
      var controls = document.createElement("div");
      controls.className = "admin-order-controls";

      var orderSelect = document.createElement("select");
      orderSelect.className = "form-input form-select";
      ["pending", "confirmed", "packing", "shipped", "delivered", "cancelled"].forEach(function (
        st
      ) {
        var opt = document.createElement("option");
        opt.value = st;
        opt.textContent = "Order: " + formatLabel(st);
        if (order.orderStatus === st) opt.selected = true;
        orderSelect.appendChild(opt);
      });

      var paySelect = document.createElement("select");
      paySelect.className = "form-input form-select";
      ["pending", "submitted", "verified", "rejected", "cod_due", "paid"].forEach(function (pst) {
        var opt = document.createElement("option");
        opt.value = pst;
        opt.textContent = "Payment: " + formatLabel(pst);
        if (order.paymentStatus === pst) opt.selected = true;
        paySelect.appendChild(opt);
      });

      var saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "btn btn-primary btn-sm";
      saveBtn.textContent = "Save Status";
      saveBtn.addEventListener("click", function () {
        saveBtn.disabled = true;
        apiFetch("/api/admin/orders/" + order.id + "/status", {
          method: "PATCH",
          body: {
            orderStatus: orderSelect.value,
            paymentStatus: paySelect.value
          }
        })
          .then(function () {
            showGlobalStatus("Updated " + order.orderNumber + ".", false);
            return loadAllData();
          })
          .catch(function (err) {
            showGlobalStatus(err.message, true);
          })
          .finally(function () {
            saveBtn.disabled = false;
          });
      });

      var invBtn = document.createElement("button");
      invBtn.type = "button";
      invBtn.className = "btn btn-outline btn-sm";
      invBtn.textContent = "Print Invoice";
      invBtn.addEventListener("click", function () {
        openAdminInvoice(order);
      });

      var deleteOrderBtn = document.createElement("button");
      deleteOrderBtn.type = "button";
      deleteOrderBtn.className = "btn btn-danger-outline btn-sm";
      deleteOrderBtn.textContent = "Delete";
      deleteOrderBtn.addEventListener("click", function () {
        var confirmed = window.confirm(
          "Permanently delete order " +
            order.orderNumber +
            " (" +
            order.customerName +
            ")?\n\nThis removes the order and its line items from the database and cannot be undone."
        );
        if (!confirmed) return;

        deleteOrderBtn.disabled = true;
        deleteOrderBtn.textContent = "Deleting...";
        apiFetch("/api/admin/orders/" + encodeURIComponent(order.orderNumber), {
          method: "DELETE"
        })
          .then(function () {
            showGlobalStatus("Deleted order " + order.orderNumber + ".", false);
            return loadAllData();
          })
          .catch(function (err) {
            showGlobalStatus(err.message, true);
            deleteOrderBtn.disabled = false;
            deleteOrderBtn.textContent = "Delete";
          });
      });

      controls.appendChild(orderSelect);
      controls.appendChild(paySelect);
      controls.appendChild(saveBtn);
      controls.appendChild(invBtn);
      controls.appendChild(deleteOrderBtn);
      card.appendChild(controls);

      ordersListEl.appendChild(card);
    });
  }

  function renderVerifications() {
    verifsListEl.textContent = "";
    if (cachedVerifications.length === 0) {
      var empty = document.createElement("div");
      empty.className = "admin-empty";
      empty.textContent = "No bKash TrxID verifications found.";
      verifsListEl.appendChild(empty);
      return;
    }

    cachedVerifications.forEach(function (v) {
      var card = document.createElement("article");
      card.className = "admin-verif-card" + (v.status === "pending" ? " is-pending" : "");

      var head = document.createElement("div");
      head.className = "admin-order-head";

      var left = document.createElement("div");
      var trx = document.createElement("span");
      trx.className = "admin-order-id";
      trx.textContent = "TrxID: " + v.transactionId;
      var meta = document.createElement("span");
      meta.className = "admin-order-date";
      meta.textContent = v.orderNumber + " · " + formatDate(v.submittedAt);
      left.appendChild(trx);
      left.appendChild(meta);

      var statusPill = document.createElement("span");
      statusPill.className = "inv-pill" + (v.status === "pending" ? " inv-pill-accent" : "");
      statusPill.textContent = formatLabel(v.status);

      head.appendChild(left);
      head.appendChild(statusPill);
      card.appendChild(head);

      var details = document.createElement("p");
      details.className = "admin-text";
      details.textContent =
        "Customer: " +
        v.customerName +
        " (" +
        v.customerPhone +
        ") · Sender bKash: " +
        v.senderNumber;
      card.appendChild(details);

      var amtP = document.createElement("p");
      amtP.className = v.amountMatches ? "admin-verif-match" : "admin-verif-mismatch";
      amtP.textContent =
        "Paid: " +
        formatBDT(v.paidAmount) +
        " vs Order Total: " +
        formatBDT(v.orderTotal) +
        (v.amountMatches ? " — EXACT MATCH" : " — AMOUNT MISMATCH");
      card.appendChild(amtP);

      if (v.verificationNote) {
        var noteP = document.createElement("p");
        noteP.className = "admin-text";
        noteP.textContent = "Review Note: " + v.verificationNote;
        card.appendChild(noteP);
      }

      if (v.status === "pending") {
        var actions = document.createElement("div");
        actions.className = "admin-verif-actions";

        var noteInput = document.createElement("input");
        noteInput.type = "text";
        noteInput.className = "form-input";
        noteInput.placeholder = "Optional review note (e.g. verified in bKash app)";

        var approveBtn = document.createElement("button");
        approveBtn.type = "button";
        approveBtn.className = "btn btn-primary btn-sm";
        approveBtn.textContent = "Approve & Confirm Order";
        approveBtn.addEventListener("click", function () {
          reviewVerification(v.id, "approved", noteInput.value.trim(), approveBtn, rejectBtn);
        });

        var rejectBtn = document.createElement("button");
        rejectBtn.type = "button";
        rejectBtn.className = "btn btn-outline btn-sm";
        rejectBtn.textContent = "Reject TrxID";
        rejectBtn.addEventListener("click", function () {
          reviewVerification(v.id, "rejected", noteInput.value.trim(), approveBtn, rejectBtn);
        });

        actions.appendChild(noteInput);
        actions.appendChild(approveBtn);
        actions.appendChild(rejectBtn);
        card.appendChild(actions);
      }

      verifsListEl.appendChild(card);
    });
  }

  function reviewVerification(id, status, note, btnA, btnB) {
    btnA.disabled = true;
    btnB.disabled = true;
    apiFetch("/api/admin/payment-verifications/" + id, {
      method: "PATCH",
      body: { status: status, note: note }
    })
      .then(function () {
        showGlobalStatus("Verification marked as " + status.toUpperCase() + ".", false);
        return loadAllData();
      })
      .catch(function (err) {
        showGlobalStatus(err.message, true);
      })
      .finally(function () {
        btnA.disabled = false;
        btnB.disabled = false;
      });
  }

  function uploadProductImageFile(file, baseName, targetSku) {
    var fd = new FormData();
    fd.append("image", file);
    if (baseName) fd.append("baseName", baseName);
    if (targetSku) fd.append("sku", targetSku);

    return fetch("/api/admin/upload-image", {
      method: "POST",
      headers: {
        Accept: "application/json",
        "X-Admin-Key": adminKey
      },
      body: fd
    }).then(function (res) {
      return res.json().then(function (data) {
        if (!res.ok) {
          throw new Error((data && data.error) || "Image upload failed.");
        }
        return data;
      });
    });
  }

  function renderProducts() {
    productsTbody.textContent = "";
    cachedProducts.forEach(function (p) {
      var tr = document.createElement("tr");

      // Thumbnail cell
      var tdImg = document.createElement("td");
      var thumbWrap = document.createElement("div");
      thumbWrap.className = "admin-prod-thumb-wrap";
      var img = document.createElement("img");
      img.className = "admin-prod-thumb";
      img.src = p.thumbnailUrl || p.imageUrl;
      img.alt = p.name;
      if (p.imageTransform === "flip-180") img.classList.add("is-flipped");
      if (p.imageTransform === "rotate-90") img.classList.add("is-rotated-cw");
      thumbWrap.appendChild(img);
      tdImg.appendChild(thumbWrap);

      var tdSku = document.createElement("td");
      tdSku.textContent = p.sku;

      var tdName = document.createElement("td");
      var titleSpan = document.createElement("span");
      titleSpan.className = "admin-prod-title";
      titleSpan.textContent =
        p.name +
        (p.variantLabel ? " — " + p.variantLabel : "") +
        " (" +
        p.sizeLabel +
        ")";
      var taxSpan = document.createElement("span");
      taxSpan.className = "admin-prod-taxonomy";
      taxSpan.textContent = p.category + (p.subcategory ? " · " + p.subcategory : "");
      tdName.appendChild(titleSpan);
      tdName.appendChild(taxSpan);

      var tdPrice = document.createElement("td");
      var priceInput = document.createElement("input");
      priceInput.type = "number";
      priceInput.min = "0";
      priceInput.step = "1";
      priceInput.className = "form-input admin-num-input";
      priceInput.value = String(p.price);
      tdPrice.appendChild(priceInput);
      if (p.compareAtPrice && p.compareAtPrice > p.price) {
        var cmpNote = document.createElement("span");
        cmpNote.className = "admin-compare-note";
        cmpNote.textContent = "Reg " + formatBDT(p.compareAtPrice);
        tdPrice.appendChild(cmpNote);
      }

      var tdStock = document.createElement("td");
      var stockInput = document.createElement("input");
      stockInput.type = "number";
      stockInput.min = "0";
      stockInput.step = "1";
      stockInput.className = "form-input admin-num-input";
      stockInput.value = String(p.stockQty);
      tdStock.appendChild(stockInput);

      var tdActive = document.createElement("td");
      var activeCheck = document.createElement("input");
      activeCheck.type = "checkbox";
      activeCheck.checked = Boolean(p.isActive);
      tdActive.appendChild(activeCheck);

      var tdAction = document.createElement("td");
      var actionsWrap = document.createElement("div");
      actionsWrap.className = "admin-row-actions";

      var saveBtn = document.createElement("button");
      saveBtn.type = "button";
      saveBtn.className = "btn btn-outline btn-sm";
      saveBtn.textContent = "Save";
      saveBtn.addEventListener("click", function () {
        saveBtn.disabled = true;
        apiFetch("/api/admin/products/" + p.id, {
          method: "PATCH",
          body: {
            price: Number.parseInt(priceInput.value, 10),
            stockQty: Number.parseInt(stockInput.value, 10),
            isActive: activeCheck.checked
          }
        })
          .then(function () {
            showGlobalStatus("Saved " + p.sku + ".", false);
            return loadAllData();
          })
          .catch(function (err) {
            showGlobalStatus(err.message, true);
          })
          .finally(function () {
            saveBtn.disabled = false;
          });
      });

      var uploadLabel = document.createElement("label");
      uploadLabel.className = "btn btn-outline btn-sm admin-file-label";
      var uploadSpan = document.createElement("span");
      uploadSpan.textContent = "Upload WebP";
      var fileInput = document.createElement("input");
      fileInput.type = "file";
      fileInput.accept = "image/*";
      fileInput.hidden = true;
      fileInput.addEventListener("change", function () {
        var file = fileInput.files && fileInput.files[0];
        if (!file) return;
        uploadSpan.textContent = "Optimizing...";
        uploadProductImageFile(file, p.slug || p.sku, p.sku)
          .then(function (up) {
            showGlobalStatus(
              "Updated " +
                p.sku +
                " image (thumb " +
                up.thumbSizeKb +
                " KB · main " +
                up.mainSizeKb +
                " KB). Previous image saved.",
              false
            );
            return loadAllData();
          })
          .catch(function (err) {
            showGlobalStatus(err.message, true);
          })
          .finally(function () {
            uploadSpan.textContent = "Upload WebP";
            fileInput.value = "";
          });
      });
      uploadLabel.appendChild(uploadSpan);
      uploadLabel.appendChild(fileInput);

      var revertBtn = document.createElement("button");
      revertBtn.type = "button";
      revertBtn.className = "btn btn-outline btn-sm";
      revertBtn.textContent = "Revert Image";
      revertBtn.disabled = !p.canRevertImage;
      revertBtn.title = p.previousImageUrl
        ? "Restore previous image"
        : p.canRevertImage
          ? "Restore seeded default image"
          : "No previous or default image available";
      revertBtn.addEventListener("click", function () {
        revertBtn.disabled = true;
        revertBtn.textContent = "Reverting...";
        apiFetch("/api/admin/products/" + encodeURIComponent(p.sku) + "/revert-image", {
          method: "POST"
        })
          .then(function (res) {
            var label = res.revertedTo === "previous" ? "previous image" : "default image";
            showGlobalStatus("Reverted " + p.sku + " to " + label + ".", false);
            return loadAllData();
          })
          .catch(function (err) {
            showGlobalStatus(err.message, true);
          })
          .finally(function () {
            revertBtn.textContent = "Revert Image";
          });
      });

      var deleteBtn = document.createElement("button");
      deleteBtn.type = "button";
      deleteBtn.className = "btn btn-danger-outline btn-sm";
      deleteBtn.textContent = "Delete";
      deleteBtn.addEventListener("click", function () {
        var displayName =
          p.name + (p.variantLabel ? " — " + p.variantLabel : "") + " (" + p.sizeLabel + ")";
        var confirmed = window.confirm(
          "Delete product " +
            p.sku +
            " — " +
            displayName +
            "?\n\nThis will permanently delete the product and its uploaded Cloudflare R2 images. Historical order invoices remain preserved."
        );
        if (!confirmed) return;

        deleteBtn.disabled = true;
        deleteBtn.textContent = "Deleting...";
        apiFetch("/api/admin/products/" + encodeURIComponent(p.id), {
          method: "DELETE"
        })
          .then(function (res) {
            var r2Count =
              res && res.deletedAssets && Array.isArray(res.deletedAssets.deletedR2)
                ? res.deletedAssets.deletedR2.length
                : 0;
            var msg =
              "Deleted product " +
              p.sku +
              (r2Count > 0 ? " and removed " + r2Count + " R2 image file(s)." : ".");
            showGlobalStatus(msg, false);
            return loadAllData();
          })
          .catch(function (err) {
            showGlobalStatus(err.message, true);
            deleteBtn.disabled = false;
            deleteBtn.textContent = "Delete";
          });
      });

      var editBtn = document.createElement("button");
      editBtn.type = "button";
      editBtn.className = "btn btn-outline btn-sm";
      editBtn.textContent = "Edit";
      editBtn.addEventListener("click", function () {
        openProductFormForEdit(p);
      });

      actionsWrap.appendChild(saveBtn);
      actionsWrap.appendChild(editBtn);
      actionsWrap.appendChild(uploadLabel);
      actionsWrap.appendChild(revertBtn);
      actionsWrap.appendChild(deleteBtn);
      tdAction.appendChild(actionsWrap);

      tr.appendChild(tdImg);
      tr.appendChild(tdSku);
      tr.appendChild(tdName);
      tr.appendChild(tdPrice);
      tr.appendChild(tdStock);
      tr.appendChild(tdActive);
      tr.appendChild(tdAction);
      productsTbody.appendChild(tr);
    });
  }

  if (toggleAddProductBtn && addProductForm) {
    toggleAddProductBtn.addEventListener("click", function () {
      if (!addProductForm.hidden && (!npEditId || !npEditId.value)) {
        addProductForm.hidden = true;
      } else {
        openProductFormForAdd();
      }
    });
  }

  if (cancelAddProductBtn && addProductForm) {
    cancelAddProductBtn.addEventListener("click", function () {
      if (npEditId) npEditId.value = "";
      addProductForm.hidden = true;
    });
  }

  if (npImageFile) {
    npImageFile.addEventListener("change", function () {
      var file = npImageFile.files && npImageFile.files[0];
      if (!file) return;
      npUploadMeta.textContent = "Optimizing to WebP...";
      var baseName = (npName && npName.value.trim()) || (npSku && npSku.value.trim()) || file.name;
      uploadProductImageFile(file, baseName)
        .then(function (up) {
          npImageUrl.value = up.imageUrl;
          npThumbUrl.value = up.thumbnailUrl;
          npUploadMeta.textContent =
            "Ready: thumb " + up.thumbSizeKb + " KB · main " + up.mainSizeKb + " KB";
        })
        .catch(function (err) {
          npUploadMeta.textContent = "Upload error: " + err.message;
        });
    });
  }

  if (addProductForm) {
    addProductForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var editId = npEditId ? npEditId.value.trim() : "";
      var sku = npSku.value.trim().toUpperCase();
      var name = npName.value.trim();
      var sizeLabel = npSize.value.trim();
      var category = npCategory.value.trim();
      var subcategory = npSubcategory.value.trim();
      var summary = npSummary.value.trim();
      var price = Number.parseInt(npPrice.value, 10);
      var rawCompareVal = npComparePrice ? npComparePrice.value.trim() : "";
      var compareAtPrice = rawCompareVal === "" ? null : Number.parseInt(rawCompareVal, 10);
      var stockQty = Number.parseInt(npStock.value, 10);

      if (!sku || !name || !sizeLabel || !category || !subcategory || !summary) {
        showGlobalStatus("Fill in SKU, Name, Size, Category, Subcategory, and Summary.", true);
        return;
      }

      if (editId) {
        var patchPayload = {
          name: name,
          sizeLabel: sizeLabel,
          category: category,
          subcategory: subcategory,
          price: price,
          compareAtPrice: compareAtPrice,
          stockQty: stockQty,
          summary: summary
        };
        if (npImageUrl.value) {
          patchPayload.imageUrl = npImageUrl.value;
          patchPayload.thumbnailUrl = npThumbUrl.value || npImageUrl.value;
          patchPayload.imageTransform = "none";
        }

        npSubmitBtn.disabled = true;
        apiFetch("/api/admin/products/" + encodeURIComponent(editId), {
          method: "PATCH",
          body: patchPayload
        })
          .then(function () {
            addProductForm.reset();
            npEditId.value = "";
            npImageUrl.value = "";
            npThumbUrl.value = "";
            addProductForm.hidden = true;
            showGlobalStatus("Updated " + sku + " (" + category + " · " + subcategory + ").", false);
            return loadAllData();
          })
          .catch(function (err) {
            showGlobalStatus(err.message, true);
          })
          .finally(function () {
            npSubmitBtn.disabled = false;
          });
        return;
      }

      var slug = name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

      if (!npImageUrl.value) {
        showGlobalStatus("Please upload a product image first.", true);
        return;
      }

      npSubmitBtn.disabled = true;
      apiFetch("/api/admin/products", {
        method: "POST",
        body: {
          sku: sku,
          slug: slug + "-" + sku.toLowerCase(),
          groupKey: slug + "-" + sku.toLowerCase(),
          name: name,
          category: category,
          subcategory: subcategory,
          sizeLabel: sizeLabel,
          price: price,
          compareAtPrice: compareAtPrice,
          stockQty: stockQty,
          summary: summary,
          imageUrl: npImageUrl.value,
          thumbnailUrl: npThumbUrl.value || npImageUrl.value,
          imageTransform: "none"
        }
      })
        .then(function () {
          addProductForm.reset();
          npImageUrl.value = "";
          npThumbUrl.value = "";
          npUploadMeta.textContent = "No image uploaded yet (auto-generates WebP thumb + main).";
          addProductForm.hidden = true;
          showGlobalStatus(
            "Created new product " + sku + " (" + category + " · " + subcategory + ").",
            false
          );
          return loadAllData();
        })
        .catch(function (err) {
          showGlobalStatus(err.message, true);
        })
        .finally(function () {
          npSubmitBtn.disabled = false;
        });
    });
  }

  /* ------------------------------------------------------------------------
     Admin Printable Invoice Modal
     ------------------------------------------------------------------------ */
  function openAdminInvoice(order) {
    invoiceSheet.textContent = "";

    var header = document.createElement("div");
    header.className = "invoice-sheet-header";

    var left = document.createElement("div");
    var c1 = document.createElement("p");
    c1.className = "inv-company";
    c1.textContent = "DODOMI VENTURES LIMITED";
    var c2 = document.createElement("p");
    c2.className = "inv-company-sub";
    c2.textContent = "LABS & GOODS · OFFICIAL ORDER INVOICE";
    var c3 = document.createElement("p");
    c3.className = "inv-company-contact";
    c3.textContent = "dodomi.ltd@gmail.com · +8801585933836";
    left.appendChild(c1);
    left.appendChild(c2);
    left.appendChild(c3);

    var right = document.createElement("div");
    right.className = "inv-meta-right";
    var oNum = document.createElement("p");
    oNum.className = "inv-order-num";
    oNum.textContent = order.orderNumber;
    var oDate = document.createElement("p");
    oDate.className = "inv-date";
    oDate.textContent = formatDate(order.createdAt);
    var pills = document.createElement("div");
    pills.className = "inv-status-pills";
    var sp1 = document.createElement("span");
    sp1.className = "inv-pill";
    sp1.textContent = "ORDER: " + formatLabel(order.orderStatus);
    var sp2 = document.createElement("span");
    sp2.className = "inv-pill inv-pill-accent";
    sp2.textContent = "PAYMENT: " + formatLabel(order.paymentStatus);
    pills.appendChild(sp1);
    pills.appendChild(sp2);
    right.appendChild(oNum);
    right.appendChild(oDate);
    right.appendChild(pills);

    header.appendChild(left);
    header.appendChild(right);
    invoiceSheet.appendChild(header);

    var infoGrid = document.createElement("div");
    infoGrid.className = "invoice-info-grid";

    var box1 = document.createElement("div");
    box1.className = "invoice-info-box";
    var b1t = document.createElement("h4");
    b1t.className = "inv-box-title";
    b1t.textContent = "Customer & Delivery";
    box1.appendChild(b1t);
    [
      order.customerName,
      "Phone: " + order.customerPhone,
      order.customerEmail ? "Email: " + order.customerEmail : null,
      order.shippingAddress,
      "ZONE: " + String(order.deliveryZoneLabel || order.deliveryZone).toUpperCase()
    ]
      .filter(Boolean)
      .forEach(function (line, idx) {
        var p = document.createElement("p");
        p.className = "inv-line";
        if (idx === 0) {
          var s = document.createElement("strong");
          s.textContent = line;
          p.appendChild(s);
        } else {
          p.textContent = line;
        }
        box1.appendChild(p);
      });

    var box2 = document.createElement("div");
    box2.className = "invoice-info-box";
    var b2t = document.createElement("h4");
    b2t.className = "inv-box-title";
    b2t.textContent = "Payment Details";
    box2.appendChild(b2t);
    var pm = document.createElement("p");
    pm.className = "inv-line";
    pm.textContent =
      "Method: " + (order.paymentMethod === "bkash" ? "bKash Send Money" : "Cash on Delivery");
    var ps = document.createElement("p");
    ps.className = "inv-line";
    ps.textContent = "Status: " + formatLabel(order.paymentStatus);
    box2.appendChild(pm);
    box2.appendChild(ps);

    var latestVerif =
      order.paymentVerifications && order.paymentVerifications[0]
        ? order.paymentVerifications[0]
        : null;
    if (latestVerif) {
      var vt = document.createElement("p");
      vt.className = "inv-line";
      vt.textContent =
        "TrxID: " +
        latestVerif.transactionId +
        " (From " +
        latestVerif.senderNumber +
        " · " +
        formatBDT(latestVerif.paidAmount) +
        ")";
      box2.appendChild(vt);
    }

    infoGrid.appendChild(box1);
    infoGrid.appendChild(box2);
    invoiceSheet.appendChild(infoGrid);

    // Table
    var tableWrap = document.createElement("div");
    tableWrap.className = "invoice-table-wrap";
    var table = document.createElement("table");
    table.className = "invoice-table";
    var thead = document.createElement("thead");
    var hRow = document.createElement("tr");
    ["SKU", "Item", "Unit Price", "Qty", "Total"].forEach(function (text, idx) {
      var th = document.createElement("th");
      if (idx >= 2) th.className = "num";
      th.textContent = text;
      hRow.appendChild(th);
    });
    thead.appendChild(hRow);
    table.appendChild(thead);

    var tbody = document.createElement("tbody");
    (order.items || []).forEach(function (item) {
      var tr = document.createElement("tr");
      [
        { t: item.sku, n: false },
        { t: item.name, n: false },
        { t: formatBDT(item.unitPrice), n: true },
        { t: String(item.quantity), n: true },
        { t: formatBDT(item.lineTotal), n: true }
      ].forEach(function (c) {
        var td = document.createElement("td");
        if (c.n) td.className = "num";
        td.textContent = c.t;
        tr.appendChild(td);
      });
      tbody.appendChild(tr);
    });
    table.appendChild(tbody);
    tableWrap.appendChild(table);
    invoiceSheet.appendChild(tableWrap);

    var totals = document.createElement("div");
    totals.className = "invoice-totals";
    var totalRows = [{ l: "Subtotal", v: formatBDT(order.subtotal), grand: false }];
    if (order.discountAmount > 0) {
      totalRows.push({
        l: "Discount" + (order.promoCode ? " (" + order.promoCode + ")" : ""),
        v: "-" + formatBDT(order.discountAmount),
        grand: false
      });
    }
    totalRows.push({
      l: "Delivery (" + (order.deliveryZoneLabel || order.deliveryZone) + ")",
      v: formatBDT(order.deliveryFee),
      grand: false
    });
    totalRows.push({ l: "Grand Total (BDT)", v: formatBDT(order.totalAmount), grand: true });

    totalRows.forEach(function (r) {
      var row = document.createElement("div");
      row.className = "inv-total-row" + (r.grand ? " inv-grand-total" : "");
      var s1 = document.createElement("span");
      s1.textContent = r.l;
      var s2 = document.createElement(r.grand ? "strong" : "span");
      s2.textContent = r.v;
      row.appendChild(s1);
      row.appendChild(s2);
      totals.appendChild(row);
    });
    invoiceSheet.appendChild(totals);

    var foot = document.createElement("div");
    foot.className = "invoice-sheet-footer";
    var f1 = document.createElement("p");
    f1.textContent = "Thank you for ordering from DODOMI VENTURES LIMITED (LABS & GOODS).";
    var f2 = document.createElement("p");
    f2.textContent = "Support: dodomi.ltd@gmail.com · +8801585933836";
    foot.appendChild(f1);
    foot.appendChild(f2);
    invoiceSheet.appendChild(foot);

    invoiceBackdrop.hidden = false;
    invoiceBackdrop.setAttribute("aria-hidden", "false");
  }

  function closeAdminInvoice() {
    invoiceBackdrop.hidden = true;
    invoiceBackdrop.setAttribute("aria-hidden", "true");
  }

  if (invoiceCloseBtn) invoiceCloseBtn.addEventListener("click", closeAdminInvoice);
  if (invoicePrintBtn) {
    invoicePrintBtn.addEventListener("click", function () {
      window.print();
    });
  }
  if (invoiceBackdrop) {
    invoiceBackdrop.addEventListener("click", function (e) {
      if (e.target === invoiceBackdrop) closeAdminInvoice();
    });
  }

  /* ------------------------------------------------------------------------
     Authentication Flow
     ------------------------------------------------------------------------ */
  function showDashboard() {
    authSection.hidden = true;
    dashboardSection.hidden = false;
    logoutBtn.hidden = false;
  }

  function lockDashboard() {
    adminKey = "";
    try {
      window.sessionStorage.removeItem(STORAGE_KEY);
    } catch (e) {}
    dashboardSection.hidden = true;
    logoutBtn.hidden = true;
    authSection.hidden = false;
    keyInput.value = "";
    keyInput.focus();
  }

  function attemptUnlock(key) {
    adminKey = key;
    loginError.className = "form-status";
    loginError.textContent = "";
    loginBtn.disabled = true;
    loginBtn.textContent = "Verifying...";

    loadAllData()
      .then(function () {
        try {
          window.sessionStorage.setItem(STORAGE_KEY, adminKey);
        } catch (e) {}
        showDashboard();
      })
      .catch(function (err) {
        adminKey = "";
        loginError.className = "form-status is-error";
        loginError.textContent = err.message || "Authentication failed.";
      })
      .finally(function () {
        loginBtn.disabled = false;
        loginBtn.textContent = "Unlock Admin Console";
      });
  }

  if (loginForm) {
    loginForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var key = keyInput.value.trim();
      if (!key) {
        loginError.className = "form-status is-error";
        loginError.textContent = "Please enter your ADMIN_API_KEY.";
        return;
      }
      attemptUnlock(key);
    });
  }

  if (logoutBtn) logoutBtn.addEventListener("click", lockDashboard);
  if (refreshBtn) {
    refreshBtn.addEventListener("click", function () {
      loadAllData()
        .then(function () {
          showGlobalStatus("Data refreshed.", false);
        })
        .catch(function (err) {
          showGlobalStatus(err.message, true);
        });
    });
  }

  /* ------------------------------------------------------------------------
     Quotes & Inquiries Panel (Labs Software Quotes + General Help)
     ------------------------------------------------------------------------ */
  function renderInquiries() {
    if (!inquiriesListEl) return;
    inquiriesListEl.textContent = "";

    if (cachedInquiries.length === 0) {
      var empty = document.createElement("div");
      empty.className = "admin-empty";
      empty.textContent = "No Labs quotes or General Help submissions match the current filter.";
      inquiriesListEl.appendChild(empty);
      return;
    }

    cachedInquiries.forEach(function (inq) {
      var card = document.createElement("article");
      card.className = "admin-order-card";

      var head = document.createElement("div");
      head.className = "admin-order-head";

      var left = document.createElement("div");
      var typeTag = document.createElement("span");
      typeTag.className = "admin-order-id";
      typeTag.textContent =
        (inq.inquiryType === "software_solution" ? "LABS QUOTE" : "GENERAL HELP") +
        " · " +
        inq.serviceCategory;
      var dateSpan = document.createElement("span");
      dateSpan.className = "admin-order-date";
      dateSpan.textContent = formatDate(inq.createdAt);
      left.appendChild(typeTag);
      left.appendChild(dateSpan);

      var statusBadge = document.createElement("span");
      statusBadge.className = "inv-pill" + (inq.status === "new" ? " inv-pill-accent" : "");
      statusBadge.textContent = formatLabel(inq.status);

      head.appendChild(left);
      head.appendChild(statusBadge);
      card.appendChild(head);

      var meta = document.createElement("div");
      meta.className = "admin-inquiry-meta";
      if (inq.businessName) {
        var bSpan = document.createElement("span");
        bSpan.textContent = "Business: " + inq.businessName;
        meta.appendChild(bSpan);
      }
      if (inq.orderNumber) {
        var oSpan = document.createElement("span");
        oSpan.textContent = "Order #: " + inq.orderNumber;
        meta.appendChild(oSpan);
      }
      var eWrap = document.createElement("span");
      eWrap.textContent = "Email: ";
      var eLink = document.createElement("a");
      eLink.href = "mailto:" + inq.email;
      eLink.textContent = inq.email;
      eWrap.appendChild(eLink);
      meta.appendChild(eWrap);

      if (inq.phone) {
        var pWrap = document.createElement("span");
        pWrap.textContent = "Phone: ";
        var pLink = document.createElement("a");
        pLink.href = "tel:" + inq.phone;
        pLink.textContent = inq.phone;
        pWrap.appendChild(pLink);
        meta.appendChild(pWrap);
      }
      card.appendChild(meta);

      var msgBox = document.createElement("p");
      msgBox.className = "admin-inquiry-msg";
      msgBox.textContent = inq.message;
      card.appendChild(msgBox);

      var controls = document.createElement("div");
      controls.className = "admin-order-controls";

      var togglesWrap = document.createElement("div");
      togglesWrap.className = "admin-status-toggles";
      ["new", "contacted", "closed"].forEach(function (st) {
        var stBtn = document.createElement("button");
        stBtn.type = "button";
        stBtn.className = "btn-status-pill" + (inq.status === st ? " is-active" : "");
        stBtn.textContent = st === "new" ? "New" : st === "contacted" ? "Contacted" : "Closed";
        stBtn.disabled = inq.status === st;
        stBtn.addEventListener("click", function () {
          stBtn.disabled = true;
          apiFetch("/api/admin/inquiries/" + inq.id + "/status", {
            method: "PATCH",
            body: { status: st }
          })
            .then(function () {
              showGlobalStatus("Marked submission #" + inq.id + " as " + st.toUpperCase() + ".", false);
              return loadAllData();
            })
            .catch(function (err) {
              showGlobalStatus(err.message, true);
              stBtn.disabled = false;
            });
        });
        togglesWrap.appendChild(stBtn);
      });

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger-outline btn-sm";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", function () {
        var confirmed = window.confirm(
          "Delete this " +
            (inq.inquiryType === "software_solution" ? "Labs quote request" : "General Help inquiry") +
            " from " +
            inq.email +
            "?"
        );
        if (!confirmed) return;

        delBtn.disabled = true;
        delBtn.textContent = "Deleting...";
        apiFetch("/api/admin/inquiries/" + inq.id, { method: "DELETE" })
          .then(function () {
            showGlobalStatus("Deleted submission #" + inq.id + ".", false);
            return loadAllData();
          })
          .catch(function (err) {
            showGlobalStatus(err.message, true);
            delBtn.disabled = false;
            delBtn.textContent = "Delete";
          });
      });

      controls.appendChild(togglesWrap);
      controls.appendChild(delBtn);
      card.appendChild(controls);

      inquiriesListEl.appendChild(card);
    });
  }

  /* ------------------------------------------------------------------------
     Promo / Sale Codes Manager (inside Payment & Promos tab)
     ------------------------------------------------------------------------ */
  function renderPromos() {
    if (!promosTbody) return;
    promosTbody.textContent = "";

    if (promoCountBadge) {
      var activeCount = cachedPromos.filter(function (p) {
        return p.isActive;
      }).length;
      promoCountBadge.textContent =
        activeCount + " ACTIVE / " + cachedPromos.length + " TOTAL";
      promoCountBadge.classList.toggle("is-live", activeCount > 0);
    }

    if (cachedPromos.length === 0) {
      var trEmpty = document.createElement("tr");
      var tdEmpty = document.createElement("td");
      tdEmpty.colSpan = 6;
      tdEmpty.className = "admin-text";
      tdEmpty.textContent = "No promo codes yet. Create a sale or discount code above.";
      trEmpty.appendChild(tdEmpty);
      promosTbody.appendChild(trEmpty);
      return;
    }

    cachedPromos.forEach(function (promo) {
      var tr = document.createElement("tr");

      var tdCode = document.createElement("td");
      var codeStrong = document.createElement("strong");
      codeStrong.textContent = promo.code;
      tdCode.appendChild(codeStrong);

      var tdDisc = document.createElement("td");
      tdDisc.textContent =
        promo.discountType === "percent"
          ? promo.discountValue + "% OFF"
          : formatBDT(promo.discountValue) + " OFF";

      var tdMin = document.createElement("td");
      tdMin.textContent = promo.minSubtotal > 0 ? formatBDT(promo.minSubtotal) : "None";

      var tdUses = document.createElement("td");
      tdUses.textContent = String(promo.usageCount || 0);

      var tdStatus = document.createElement("td");
      tdStatus.textContent = promo.isActive ? "Active" : "Inactive";

      var tdActions = document.createElement("td");
      var rowActions = document.createElement("div");
      rowActions.className = "admin-row-actions";

      var toggleBtn = document.createElement("button");
      toggleBtn.type = "button";
      toggleBtn.className = "btn btn-outline btn-sm";
      toggleBtn.textContent = promo.isActive ? "Deactivate" : "Activate";
      toggleBtn.addEventListener("click", function () {
        toggleBtn.disabled = true;
        apiFetch("/api/admin/promos/" + promo.id, {
          method: "PATCH",
          body: { isActive: !promo.isActive }
        })
          .then(function () {
            showGlobalStatus(
              (promo.isActive ? "Deactivated " : "Activated ") + promo.code + ".",
              false
            );
            return loadAllData();
          })
          .catch(function (err) {
            showGlobalStatus(err.message, true);
            toggleBtn.disabled = false;
          });
      });

      var delBtn = document.createElement("button");
      delBtn.type = "button";
      delBtn.className = "btn btn-danger-outline btn-sm";
      delBtn.textContent = "Delete";
      delBtn.addEventListener("click", function () {
        if (!window.confirm("Delete promo code " + promo.code + "?")) return;
        delBtn.disabled = true;
        apiFetch("/api/admin/promos/" + promo.id, { method: "DELETE" })
          .then(function () {
            showGlobalStatus("Deleted promo code " + promo.code + ".", false);
            return loadAllData();
          })
          .catch(function (err) {
            showGlobalStatus(err.message, true);
            delBtn.disabled = false;
          });
      });

      rowActions.appendChild(toggleBtn);
      rowActions.appendChild(delBtn);
      tdActions.appendChild(rowActions);

      tr.appendChild(tdCode);
      tr.appendChild(tdDisc);
      tr.appendChild(tdMin);
      tr.appendChild(tdUses);
      tr.appendChild(tdStatus);
      tr.appendChild(tdActions);
      promosTbody.appendChild(tr);
    });
  }

  if (promoForm) {
    promoForm.addEventListener("submit", function (e) {
      e.preventDefault();
      var code = promoCodeInput ? promoCodeInput.value.trim().toUpperCase() : "";
      var discountType = promoTypeSelect ? promoTypeSelect.value : "percent";
      var discountValue = promoValueInput ? Number.parseInt(promoValueInput.value, 10) : 0;
      var minSubtotal = promoMinInput ? Number.parseInt(promoMinInput.value, 10) || 0 : 0;

      if (!code || !Number.isInteger(discountValue) || discountValue <= 0) {
        showGlobalStatus("Enter a valid promo code and positive discount value.", true);
        return;
      }

      if (promoCreateBtn) promoCreateBtn.disabled = true;
      apiFetch("/api/admin/promos", {
        method: "POST",
        body: {
          code: code,
          discountType: discountType,
          discountValue: discountValue,
          minSubtotal: minSubtotal,
          isActive: true
        }
      })
        .then(function (res) {
          promoForm.reset();
          if (promoMinInput) promoMinInput.value = "0";
          showGlobalStatus("Created promo code " + res.promo.code + ".", false);
          return loadAllData();
        })
        .catch(function (err) {
          showGlobalStatus(err.message, true);
        })
        .finally(function () {
          if (promoCreateBtn) promoCreateBtn.disabled = false;
        });
    });
  }

  [
    filterOrderStatus,
    filterPaymentStatus,
    filterVerifStatus,
    filterInquiryType,
    filterInquiryStatus
  ].forEach(function (el) {
    if (el) {
      el.addEventListener("change", function () {
        if (adminKey) loadAllData();
      });
    }
  });

  if (filterOrderQ) {
    var searchTimer = null;
    filterOrderQ.addEventListener("input", function () {
      window.clearTimeout(searchTimer);
      searchTimer = window.setTimeout(function () {
        if (adminKey) loadAllData();
      }, 300);
    });
  }

  // Restore active session key if present
  try {
    var saved = window.sessionStorage.getItem(STORAGE_KEY);
    if (saved) attemptUnlock(saved);
  } catch (e) {}
})();
