/*! amo-ui.js — optional progressive enhancement for AMO/UI. Zero dependencies.
 *  Everything in the CSS works without it; this only adds polish:
 *   - .amo-range: paints the accent fill up to the current value (WebKit/Blink).
 *  Load with <script src="amo-ui.js" defer></script>. Safe to load twice.
 */
(() => {
  if (window.__amoUI) return;
  window.__amoUI = true;

  const paintRange = (el) => {
    const min = +el.min || 0, max = +el.max || 100;
    const pct = ((+el.value - min) / (max - min || 1)) * 100;
    el.style.setProperty("--_pct", pct + "%");
  };

  const init = (root = document) => root.querySelectorAll?.(".amo-range").forEach(paintRange);

  document.addEventListener("input", (e) => {
    if (e.target.matches?.(".amo-range")) paintRange(e.target);
  });
  // forms reset values without firing input
  document.addEventListener("reset", (e) => setTimeout(() => init(e.target)));

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", () => init());
  else init();

  window.AmoUI = { init };
})();
