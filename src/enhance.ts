/**
 * amo-ui/enhance: behaviour for pages rendered to static HTML.
 *
 * Components that need the browser (today: the TopBar menu) render working
 * markup on the server, but their click handlers only exist once React
 * hydrates. If you prerender and ship no React to the client, call
 * `enhance()` once and those parts work anyway:
 *
 * ```html
 * <script type="module">
 *   import { enhance } from "/assets/amo-enhance.js";
 *   enhance();
 * </script>
 * ```
 *
 * No React, no dependencies, about 1 KB. Safe next to hydrated components:
 * anything React has taken over is skipped.
 */

/** Wire up AMO/UI behaviour inside `root`. Returns a function that removes the listeners. */
export function enhance(root: ParentNode = document): () => void {
  const cleanups: Array<() => void> = [];
  root.querySelectorAll<HTMLButtonElement>(".amo-topbar__toggle").forEach((btn) => {
    cleanups.push(menuToggle(btn));
  });
  return () => cleanups.forEach((fn) => fn());
}

/** A hydrated TopBar marks itself; its own React handler owns the toggle then. */
const isLive = (el: Element) => el.closest("[data-amo-live]") !== null;

function menuToggle(btn: HTMLButtonElement): () => void {
  const menu = document.getElementById(btn.getAttribute("aria-controls") ?? "");
  if (!menu) return () => {};
  const glyph = btn.querySelector("[aria-hidden]") ?? btn;

  const set = (open: boolean) => {
    btn.setAttribute("aria-expanded", String(open));
    glyph.textContent = open ? "✕" : "≡";
    menu.hidden = !open;
    menu.dataset.open = String(open);
  };
  const isOpen = () => btn.getAttribute("aria-expanded") === "true";

  const onClick = () => { if (!isLive(btn)) set(!isOpen()); };
  const onMenuClick = (e: MouseEvent) => {
    if (!isLive(btn) && (e.target as Element).closest("a")) set(false);
  };
  const onKey = (e: KeyboardEvent) => {
    if (e.key === "Escape" && isOpen() && !isLive(btn)) { set(false); btn.focus(); }
  };

  btn.addEventListener("click", onClick);
  menu.addEventListener("click", onMenuClick);
  document.addEventListener("keydown", onKey);
  return () => {
    btn.removeEventListener("click", onClick);
    menu.removeEventListener("click", onMenuClick);
    document.removeEventListener("keydown", onKey);
  };
}
