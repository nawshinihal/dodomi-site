/* ==========================================================================
   DODOMI VENTURES LIMITED (DVL) — Shared Inquiry & Quote Form Handler
   Preserves existing validation, /api/inquiries persistence, and Formspree logic.
   ========================================================================== */

(function () {
  "use strict";

  var FORMSPREE_ENDPOINT = "https://formspree.io/f/xvkrkndl";
  var EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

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

  function wireStandaloneInquiryForm(cfg) {
    var form = document.getElementById(cfg.formId);
    if (!form) return;

    var categorySelect = document.getElementById(cfg.categorySelectId);
    var extraInput = cfg.extraInputId ? document.getElementById(cfg.extraInputId) : null;
    var emailInput = document.getElementById(cfg.emailInputId);
    var emailError = document.getElementById(cfg.emailErrorId);
    var phoneInput = document.getElementById(cfg.phoneInputId);
    var phoneError = cfg.phoneErrorId ? document.getElementById(cfg.phoneErrorId) : null;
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

    function validatePhone() {
      if (!cfg.requirePhone || !phoneInput) return true;
      var raw = phoneInput.value.trim();
      var normalized = normalizeBDPhone(raw);

      if (!raw) {
        phoneInput.classList.add("is-invalid");
        phoneInput.setAttribute("aria-invalid", "true");
        if (phoneError) phoneError.textContent = "Please enter your Phone / WhatsApp number.";
        return false;
      }

      if (normalized.length < 10 || normalized.length > 15) {
        phoneInput.classList.add("is-invalid");
        phoneInput.setAttribute("aria-invalid", "true");
        if (phoneError) {
          phoneError.textContent = "Please enter a valid 11-digit Phone / WhatsApp number.";
        }
        return false;
      }

      phoneInput.classList.remove("is-invalid");
      phoneInput.setAttribute("aria-invalid", "false");
      if (phoneError) phoneError.textContent = "";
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

    if (phoneInput && cfg.requirePhone) {
      phoneInput.addEventListener("blur", function () {
        if (phoneInput.value.trim().length > 0) validatePhone();
      });
      phoneInput.addEventListener("input", function () {
        if (phoneInput.classList.contains("is-invalid")) validatePhone();
        clearStatus();
      });
    }

    form.addEventListener("submit", function (event) {
      event.preventDefault();
      if (!validateEmail()) {
        emailInput.focus();
        return;
      }
      if (!validatePhone()) {
        if (phoneInput) phoneInput.focus();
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

      var currentConfig = typeof cfg.getConfig === "function" ? cfg.getConfig() : null;
      var skipClientFormspree =
        window.location.protocol !== "file:" &&
        Boolean(currentConfig && currentConfig.serverFormspreeConfigured);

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
            if (phoneInput) {
              phoneInput.classList.remove("is-invalid");
              phoneInput.setAttribute("aria-invalid", "false");
            }
            if (phoneError) phoneError.textContent = "";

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

  window.DodomiInquiry = {
    normalizeBDPhone: normalizeBDPhone,
    wireStandaloneInquiryForm: wireStandaloneInquiryForm
  };
})();
