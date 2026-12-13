/* ==========================================================================
   DODOMI LABS — Dedicated Software Solutions & Quote Page Controller
   ========================================================================== */

(function () {
  "use strict";

  var storeConfig = { serverFormspreeConfigured: false };

  if (window.location.protocol !== "file:") {
    fetch("/api/config", { headers: { Accept: "application/json" } })
      .then(function (res) {
        return res.ok ? res.json() : null;
      })
      .then(function (data) {
        if (data) storeConfig = data;
      })
      .catch(function () {
        // fallback config already active
      });
  }

  if (window.DodomiInquiry && typeof window.DodomiInquiry.wireStandaloneInquiryForm === "function") {
    window.DodomiInquiry.wireStandaloneInquiryForm({
      inquiryType: "software_solution",
      formId: "software-quote-form",
      categorySelectId: "sw-service-select",
      extraInputId: "sw-business-input",
      extraFieldKey: "businessName",
      extraFormKey: "business_name",
      emailInputId: "sw-email-input",
      emailErrorId: "sw-email-error",
      phoneInputId: "sw-phone-input",
      phoneErrorId: "sw-phone-error",
      requirePhone: true,
      messageInputId: "sw-message-input",
      submitBtnId: "sw-submit-btn",
      statusElId: "sw-form-status",
      defaultButtonText: "Request a Quote",
      defaultCategory: "Custom Business Website",
      subjectPrefix: "[DVL SOFTWARE SOLUTION] ",
      emptyMessageError: "Please share a brief overview of your project requirements.",
      getConfig: function () {
        return storeConfig;
      },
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
  }
})();
