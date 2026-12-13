// What AppShell, Sidebar and their inline script agree on. No React in here: theme-script.ts uses it in build tools.

export const readStore = (key: string | undefined): string | null => {
  if (!key || typeof localStorage === "undefined") return null;
  try { return localStorage.getItem(key); } catch { return null; }
};
export const writeStore = (key: string | undefined, value: string) => {
  if (!key || typeof localStorage === "undefined") return;
  try { localStorage.setItem(key, value); } catch { /* private mode, quota */ }
};

/** Group id → folded. Only what the user has touched: new groups start with their own default. */
export type Folds = Record<string, boolean>;

/** The saved folds. Anything that isn't ours is left out. */
export function readFolds(key: string | undefined): Folds {
  let value: unknown;
  try { value = JSON.parse(readStore(key) ?? "null"); } catch { return {}; }
  if (typeof value !== "object" || value === null || Array.isArray(value)) return {};
  return Object.fromEntries(Object.entries(value).filter(([, folded]) => typeof folded === "boolean")) as Folds;
}

/**
 * Server-rendered pages are painted before React starts. This puts the saved state on the markup right away:
 * the rail when it stands in an AppShell, the folded groups when it stands in a Sidebar. It has no options in
 * it, so its hash only changes with the library. Old syntax on purpose: nothing compiles it.
 */
export const SHELL_SCRIPT = `(function(){
var s=document.currentScript,p=s.parentNode,v=null,i,l,c;
try{v=JSON.parse(localStorage.getItem(s.getAttribute("data-key")))}catch(e){}
if(v===null)return;
if(p.classList.contains("amo-shell")){
c=v===1;
p.classList.toggle("amo-shell--collapsed",c);
l=p.querySelectorAll(".amo-sidebar");
for(i=l.length;i--;)l[i].classList.toggle("amo-sidebar--collapsed",c);
if(c){l=p.querySelectorAll(".amo-sidebar__group");for(i=l.length;i--;)if("open" in l[i])l[i].open=true}
}else{
l=p.querySelectorAll("details[data-group]");
for(i=l.length;i--;){c=v[l[i].getAttribute("data-group")];if(typeof c==="boolean")l[i].open=!c||!!l[i].querySelector("[aria-current]")}
}
})()`.replaceAll("\n", "");
