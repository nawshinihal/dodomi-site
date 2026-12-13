/* ==========================================================================
   DODOMI VENTURES LIMITED (DVL) — Shared Navigation & Legacy Hash Support
   ========================================================================== */

(function () {
  "use strict";

  // Forward legacy single-page hash links on "/" to the dedicated pages
  var path = window.location.pathname.replace(/\/+$/, "") || "/";
  if (path === "/" && window.location.hash) {
    var hash = window.location.hash.toLowerCase();
    if (hash === "#labs" || hash === "#labs-quote") {
      window.location.replace("/labs");
      return;
    }
    if (hash === "#goods") {
      window.location.replace("/shop");
      return;
    }
    if (hash === "#contact") {
      window.location.replace("/shop#contact");
      return;
    }
  }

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

    document.addEventListener("keydown", function (event) {
      if (event.key === "Escape" && primaryNav.classList.contains("is-open")) {
        setMenuOpen(false);
      }
    });
  }

  // Highlight active navigation link by current route
  navLinks.forEach(function (link) {
    var href = link.getAttribute("href") || "";
    var normalizedHref = href.split("#")[0].replace(/\/+$/, "") || "/";
    if (path === "/labs" && normalizedHref === "/labs") {
      link.classList.add("is-active");
    } else if (path === "/shop" && href === "/shop") {
      link.classList.add("is-active");
    }
  });

  window.DodomiNav = {
    setMenuOpen: setMenuOpen
  };
})();
