// shell.js — shared docs chrome. Load synchronously as the FIRST thing in <body>:
//   <script src="shell.js"></script>
// It applies the saved theme/accent before paint, writes the top bar in place,
// appends the footer, and turns every .d-demo into demo + copyable HTML.
(() => {
  const PAGES = [
    ["index.html", "00", "Foundations"],
    ["primitives.html", "01", "Primitives"],
    ["forms.html", "02", "Forms"],
  ];
  const STORE = "amo-docs";
  const root = document.documentElement;
  const state = Object.assign({ theme: "auto", accent: "acid" }, read());

  function read() { try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch { return {}; } }
  function save() { try { localStorage.setItem(STORE, JSON.stringify(state)); } catch {} }
  function apply() {
    if (state.theme === "auto") delete root.dataset.theme; else root.dataset.theme = state.theme;
    root.dataset.accent = state.accent;
    document.dispatchEvent(new CustomEvent("amo-docs:change", { detail: { ...state } }));
  }
  apply();

  const here = location.pathname.split("/").pop() || "index.html";
  const seg = (name, label, opts) => `
    <div class="amo-segmented" role="radiogroup" aria-label="${label}">
      ${opts.map(([v, text, swatch]) => `
        <label><input type="radio" name="d-${name}" value="${v}"${state[name] === v ? " checked" : ""}>
        <span>${swatch ? `<i class="d-swatch-dot" style="background:${swatch}"></i>` : ""}${text}</span></label>`).join("")}
    </div>`;

  document.currentScript.insertAdjacentHTML("beforebegin", `
    <a class="d-skip amo-label" href="#main">Skip to content</a>
    <header class="d-top">
      <a class="d-brand" href="index.html" aria-label="AMO/UI home">
        <span class="d-brand-mark" aria-hidden="true"><span class="amo-quarter-mark" style="--size:26px"><i></i><i></i></span></span>
        <span class="d-brand-name">AMO/UI<br><span class="amo-micro amo-muted">SYSTEM V.0.1</span></span>
      </a>
      <nav class="d-nav amo-label" aria-label="Pages">
        ${PAGES.map(([href, n, t]) => `<a href="${href}"${href === here ? ' aria-current="page"' : ""}>${n} ${t}</a>`).join("")}
      </nav>
      <div class="d-controls">
        ${seg("theme", "Theme", [["auto", "Auto"], ["light", "Light"], ["dark", "Dark"]])}
        ${seg("accent", "Accent", [["acid", "Acid", "#c8ec2c"], ["signal", "Signal", "#ff5a1f"], ["cobalt", "Cobalt", "#1a3cff"]])}
      </div>
    </header>`);

  document.addEventListener("change", (e) => {
    const m = e.target.name?.match(/^d-(theme|accent)$/);
    if (!m) return;
    state[m[1]] = e.target.value;
    save(); apply();
  });
  // keep header radios in sync when a page changes state itself (e.g. "Use signal" buttons)
  window.amoDocs = {
    set(key, value) {
      state[key] = value; save(); apply();
      const r = document.querySelector(`input[name="d-${key}"][value="${value}"]`);
      if (r) r.checked = true;
    },
    get state() { return { ...state }; },
  };

  document.addEventListener("DOMContentLoaded", () => {
    // ---- demos → code blocks ----
    document.querySelectorAll(".d-demo").forEach((demo, i) => {
      if (demo.dataset.code === "off") return;
      const html = dedent(demo.innerHTML);
      const id = `d-code-${i}`;
      demo.insertAdjacentHTML("afterend", `
        <details class="d-code">
          <summary class="amo-micro"><span>HTML</span><button type="button" class="amo-btn amo-btn--sm amo-btn--ghost d-copy" data-copy="${id}">Copy</button></summary>
          <pre><code id="${id}"></code></pre>
        </details>`);
      document.getElementById(id).textContent = html;
    });
    document.addEventListener("click", async (e) => {
      const b = e.target.closest("[data-copy]");
      if (!b) return;
      e.preventDefault();
      try {
        await navigator.clipboard.writeText(document.getElementById(b.dataset.copy).textContent);
        b.textContent = "Copied";
      } catch { b.textContent = "Select + copy"; }
      setTimeout(() => (b.textContent = "Copy"), 1400);
    });

    // ---- footer ----
    document.body.insertAdjacentHTML("beforeend", `
      <footer class="d-foot amo-inverse">
        <div class="amo-container d-foot-inner">
          <p class="amo-display d-foot-title">AMO/<span class="amo-hl">UI</span></p>
          <div class="d-foot-meta amo-micro">
            <p>A VISUAL STUDY / ${(PAGES.find((p) => p[0] === here) || PAGES[0])[2].toUpperCase()}</p>
            <p>MIT LICENSE &nbsp;·&nbsp; <a href="https://amochi.dev">AMOCHI.DEV ↗</a></p>
          </div>
        </div>
        <span class="amo-stripes d-foot-stripes" style="--pattern-color:var(--amo-accent)" aria-hidden="true"></span>
        <p class="d-foot-ticker amo-label" aria-hidden="true">${"<span>AMO SYSTEMS</span>".repeat(8)}</p>
      </footer>`);
  });

  function dedent(s) {
    const lines = s.replace(/^\n+|\s+$/g, "").split("\n");
    const pad = Math.min(...lines.filter((l) => l.trim()).map((l) => l.match(/^ */)[0].length));
    return lines.map((l) => l.slice(pad)).join("\n").replace(/=""/g, "");
  }
})();
