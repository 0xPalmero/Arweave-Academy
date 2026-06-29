/**
 * shared/utils/nav.js
 *
 * Reusable navigation helpers for Arweave Academy challenge sites.
 *
 * Usage (via <script src="path/to/nav.js"></script>):
 *   Automatically highlights the current page link in <nav> and
 *   enables smooth-scroll for same-page anchors.
 */

(function () {
  "use strict";

  /* ── Highlight the active nav link ────────────────────────────── */

  function highlightActiveLink() {
    var currentPage = window.location.pathname.split("/").pop() || "index.html";
    document.querySelectorAll("nav a").forEach(function (link) {
      var href = link.getAttribute("href") || "";
      var linkPage = href.split("/").pop();
      if (linkPage === currentPage) {
        link.classList.add("active");
        link.setAttribute("aria-current", "page");
      }
    });
  }

  /* ── Smooth-scroll for hash links ─────────────────────────────── */

  function enableSmoothScroll() {
    document.querySelectorAll('a[href^="#"]').forEach(function (anchor) {
      anchor.addEventListener("click", function (e) {
        var target = document.querySelector(this.getAttribute("href"));
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: "smooth" });
        }
      });
    });
  }

  /* ── Init ──────────────────────────────────────────────────────── */

  document.addEventListener("DOMContentLoaded", function () {
    highlightActiveLink();
    enableSmoothScroll();
  });
})();
