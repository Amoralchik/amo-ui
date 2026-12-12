// tsc copies import paths as written. TypeScript's node16 / nodenext resolution wants the
// file extension, so add ".js" to every relative path in dist/**/*.d.ts.
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const dist = fileURLToPath(new URL("../dist", import.meta.url));
let count = 0;
for (const name of await readdir(dist, { recursive: true })) {
  if (!name.endsWith(".d.ts")) continue;
  const file = join(dist, name);
  const before = await readFile(file, "utf8");
  const after = before.replace(/(\bfrom |\bimport\()"(\.{1,2}\/[^"]+?)(?:\.js)?"/g, (_, lead, path) => { count++; return `${lead}"${path}.js"`; });
  if (after !== before) await writeFile(file, after);
}
console.log(`types: ${count} relative imports with extensions`);
