// foundations.js — live token sheet for docs/index.html. Not part of the library.
// Theme/accent state lives in shell.js; re-measure whenever it changes.
const liveCards = () => document.querySelectorAll("[data-accent-card]").forEach((c) => (c.dataset.live = String(c.dataset.accentCard === window.amoDocs?.state.accent)));
document.addEventListener("amo-docs:change", () => { liveCards(); requestAnimationFrame(measure); });
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => requestAnimationFrame(measure));

// ---------- color math ----------
const probe = document.createElement("span");
probe.style.cssText = "position:absolute;visibility:hidden;pointer-events:none";
document.body.append(probe);

function resolveColor(cssVar, scope = document.body) {
  scope.append(probe);
  probe.style.color = `var(${cssVar})`;
  const rgb = getComputedStyle(probe).color.match(/[\d.]+/g).map(Number);
  document.body.append(probe);
  return rgb.slice(0, 3);
}
const toHex = (rgb) => "#" + rgb.map((n) => Math.round(n).toString(16).padStart(2, "0")).join("");
function lum([r, g, b]) {
  const c = [r, g, b].map((v) => v / 255).map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2];
}
function ratio(a, b) {
  const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
  return (x + 0.05) / (y + 0.05);
}
function badge(r, min) {
  const ok = r >= min;
  return `<span class="d-badge${ok ? "" : " d-badge--fail"}" title="WCAG minimum ${min}:1">${r.toFixed(2)} ${ok ? (r >= 7 ? "AAA" : "AA") : "FAIL"}</span>`;
}

// ---------- build token views from tokens.json ----------
let tokens;
const NEUTRALS = ["paper", "paper-2", "paper-3", "ink", "ink-2", "ink-3", "line", "line-strong"];

async function init() {
  tokens = await fetch("../tokens/tokens.json").then((r) => r.json());

  // stat: count every leaf token (accent presets count once)
  let count = 0;
  for (const [g, entries] of Object.entries(tokens)) {
    if (g.startsWith("$")) continue;
    const src = g === "accent" ? entries[entries.$default] : entries;
    count += Object.keys(src).filter((k) => !k.startsWith("$")).length;
  }
  document.querySelector('[data-stat="tokens"]').textContent = String(count).padStart(2, "0");

  // neutrals
  document.querySelector("[data-swatches]").innerHTML = NEUTRALS.map((k) => {
    const [l, d] = tokens.color[k];
    return `<div class="d-swatch" data-swatch="${k}">
      <div class="d-swatch-chip" style="background:var(--amo-${k})"><span data-chip-label></span></div>
      <div class="d-swatch-info">
        <span class="d-swatch-name">${k}</span>
        <code class="amo-micro">--amo-${k}</code>
        <span class="d-swatch-vals amo-micro"><span>L ${l}</span><span>D ${d}</span></span>
        <span data-contrast></span>
      </div>
    </div>`;
  }).join("");

  // accents
  const accents = Object.entries(tokens.accent).filter(([k]) => !k.startsWith("$"));
  document.querySelector("[data-accents]").innerHTML = accents.map(([name, v]) => `
    <article class="d-accent" data-accent="${name}" data-accent-card="${name}">
      <div class="d-accent-fill">
        <span class="amo-label">ACCENT / ${name.toUpperCase()}</span>
        <span class="amo-display">Aa</span>
        <span class="amo-micro" data-on-accent></span>
      </div>
      <div class="d-accent-body">
        <p class="amo-h4 amo-accent-text">Accent as text</p>
        <dl class="amo-micro">
          <dt>accent</dt><dd>${v.accent}</dd>
          <dt>on-accent</dt><dd>${v["on-accent"]}</dd>
          <dt>accent-text</dt><dd>${v["accent-text"].join(" / ")}</dd>
          <dt>ratio</dt><dd data-accent-ratio></dd>
        </dl>
        <button type="button" data-use="${name}">Use ${name} →</button>
      </div>
    </article>`).join("");
  document.querySelector("[data-accents]").addEventListener("click", (e) => {
    const b = e.target.closest("[data-use]");
    if (!b) return;
    window.amoDocs.set("accent", b.dataset.use);
  });

  // spacing
  document.querySelector("[data-space]").innerHTML = Object.entries(tokens.space)
    .filter(([k]) => !k.startsWith("$") && k !== "0")
    .map(([k, v]) => `<div class="d-space-row amo-micro"><code>--amo-space-${k}</code><span>${v}</span><span class="d-space-bar" style="width:var(--amo-space-${k})"></span></div>`)
    .join("");

  liveCards();
  measure();
}

// ---------- live measurements (theme-dependent) ----------
function measure() {
  if (!tokens) return;
  const paper = resolveColor("--amo-paper");

  document.querySelectorAll("[data-swatch]").forEach((el) => {
    const k = el.dataset.swatch;
    const c = resolveColor(`--amo-${k}`);
    el.querySelector("[data-chip-label]").textContent = toHex(c);
    el.querySelector("[data-chip-label]").style.color = lum(c) > 0.4 ? "#0c0c0e" : "#f0f0ea";
    const isText = k.startsWith("ink") || k === "line-strong";
    el.querySelector("[data-contrast]").innerHTML = isText
      ? `<span class="amo-micro amo-muted">vs paper</span> ${badge(ratio(c, paper), k === "line-strong" ? 3 : 4.5)}`
      : k.startsWith("paper")
        ? `<span class="amo-micro amo-muted">ink on it</span> ${badge(ratio(resolveColor("--amo-ink"), c), 4.5)}`
        : `<span class="amo-micro amo-muted">decorative rule</span>`;
  });

  document.querySelectorAll("[data-accent-card]").forEach((card) => {
    const acc = resolveColor("--amo-accent", card);
    const on = resolveColor("--amo-on-accent", card);
    const txt = resolveColor("--amo-accent-text", card);
    card.querySelector("[data-on-accent]").innerHTML = `ON-ACCENT ${badge(ratio(on, acc), 4.5)}`;
    card.querySelector("[data-accent-ratio]").innerHTML = `text/paper ${badge(ratio(txt, paper), 4.5)}`;
  });

  // type specimen meta: token + live computed px
  document.querySelectorAll("[data-for]").forEach((meta) => {
    const sample = meta.nextElementSibling;
    const cs = getComputedStyle(sample);
    const key = meta.dataset.for;
    meta.innerHTML = `<b>.amo-${key}</b><span>${Math.round(parseFloat(cs.fontSize))}px / ${(parseFloat(cs.lineHeight) / parseFloat(cs.fontSize) || 0).toFixed(2)}</span><span>${cs.fontWeight} · ${cs.fontFamily.split(",")[0].replace(/"/g, "")}</span>`;
  });
}
let rt;
addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(measure, 120); });

// ---------- width axis playground ----------
const word = document.querySelector("[data-axis-word]");
const axes = { wdth: 96, wght: 900 };
document.querySelectorAll("[data-axis]").forEach((input) => {
  input.addEventListener("input", () => {
    axes[input.dataset.axis] = input.value;
    document.querySelector(`[data-out="${input.dataset.axis}"]`).textContent = input.value;
    word.style.fontVariationSettings = `"wdth" ${axes.wdth}, "wght" ${axes.wght}`;
    word.style.fontWeight = axes.wght;
  });
});

document.fonts?.ready.then(() => requestAnimationFrame(measure));
init();
