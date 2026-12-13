// Follows docs/guides/*.md from an empty project: runs their shell commands, writes every code block
// that starts with a file name, builds, and checks the pages in a browser (tests/guides/).
// Needs the network, Docker and a build. Run it after changing a guide, or to see whether new
// versions of Vite, Next.js or Tailwind broke one: npm run guides [-- name …]
import { execSync, spawnSync } from "node:child_process";
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const out = join(root, "guides-dist");
const temp = mkdtempSync(join(tmpdir(), "amo-ui-guides-"));
const run = (command, cwd) => {
  console.log(`$ ${command}`);
  // CI: the project generators ask nothing.
  execSync(command, { cwd, stdio: ["ignore", "ignore", "inherit"], env: { ...process.env, CI: "1", NEXT_TELEMETRY_DISABLED: "1", npm_config_loglevel: "error" } });
};

run(`npm pack --ignore-scripts --pack-destination "${temp}"`, root);
const { version } = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const tarball = join(temp, `amo-ui-${version}.tgz`);

const blocks = (guide) => [...readFileSync(join(root, "docs/guides", `${guide}.md`), "utf8").matchAll(/^```(\w+)\r?\n([\s\S]*?)^```/gm)]
  .map(([, lang, code]) => ({ lang, code, file: code.match(/^(?:\/\/|\/\*|<!--) ([\w./-]+\.\w+)/)?.[1] }));

/** Run the guide's commands in `dir`. `cd my-app` is where `dir` already points once the project exists. */
function commands(guide, dir) {
  for (const { lang, code } of blocks(guide)) {
    if (lang !== "sh") continue;
    for (const line of code.trim().split(/\r?\n/)) {
      if (line.startsWith("cd ")) continue;
      const creates = /npm create|create-next-app/.test(line);
      run(line.replace("my-app", "app").replace(/<[^>]+>/, `"${tarball}"`), creates ? dirname(dir) : dir);
    }
  }
}
/** `only`: just the files in that folder, for a guide that covers two kinds of project. */
function files(guide, dir, only = "") {
  for (const { lang, code, file } of blocks(guide)) {
    if (lang === "json") {
      const path = join(dir, "package.json");
      writeFileSync(path, JSON.stringify({ ...JSON.parse(readFileSync(path, "utf8")), ...JSON.parse(code) }, null, 2));
    } else if (file?.startsWith(only)) {
      mkdirSync(dirname(join(dir, file)), { recursive: true });
      writeFileSync(join(dir, file), code);
    }
  }
}
const project = (name) => { const dir = join(temp, name, "app"); mkdirSync(dirname(dir), { recursive: true }); return dir; };
const viteProject = (name) => { const dir = project(name); run("npm create vite@latest app -- --template react-ts", dirname(dir)); return dir; };
const publish = (name, from) => cpSync(from, join(out, name), { recursive: true });

const guides = {
  "vite-tailwind"(name) {
    const dir = project(name);
    commands(name, dir);
    run(`npm install "${tarball}"`, dir);
    files(name, dir);
    run("npm run build", dir);
    publish(name, join(dir, "dist"));
  },
  "own-tokens"(name) {
    const dir = project(name);
    commands("vite-tailwind", dir);
    run(`npm install "${tarball}"`, dir);
    files("vite-tailwind", dir);
    files(name, dir);
    run("npm run build", dir);
    publish(name, join(dir, "dist"));
  },
  nextjs(name) {
    const dir = project(name);
    commands(name, dir);
    run(`npm install "${tarball}"`, dir);
    files(name, dir);
    run("npm run build", dir);
    publish(name, join(dir, ".next/server/app"));
    publish(`${name}/_next/static`, join(dir, ".next/static"));
  },
  "plain-html"(name) {
    const dir = project(name);
    mkdirSync(dir);
    files(name, dir);
    for (const file of ["styles.css", "enhance.js"]) cpSync(join(root, "dist", file), join(dir, file));
    publish(name, dir);
  },
  "react-18"(name) {
    const dir = viteProject(name);
    run("npm install react@18 react-dom@18 @types/react@18 @types/react-dom@18", dir);
    commands(name, dir);
    files(name, dir);
    run("npm run build", dir);
    publish(name, join(dir, "dist"));
  },
  fonts(name) {
    const dir = viteProject(name);
    run(`npm install "${tarball}"`, dir);
    commands(name, dir);
    files("react-18", dir); // a page with a heading
    files(name, dir);
    run("npm run build", dir);
    publish(name, join(dir, "dist"));
  },
  "unsaved-changes"(name) {
    const dir = viteProject(name);
    run(`npm install "${tarball}"`, dir);
    commands(name, dir);
    files(name, dir, "src/");
    run("npm run build", dir);
    publish(name, join(dir, "dist"));

    const next = project(`${name}-nextjs`);
    commands("nextjs", next);
    run(`npm install "${tarball}"`, next);
    files("nextjs", next);
    files(name, next, "app/");
    run("npm run build", next);
    publish(`${name}/nextjs`, join(next, ".next/server/app"));
    publish(`${name}/nextjs/_next/static`, join(next, ".next/static"));
  },
};

const names = process.argv.slice(2);
const unknown = names.filter((name) => !guides[name]);
if (unknown.length) throw new Error(`guides: no ${unknown.join(", ")}. There are ${Object.keys(guides).join(", ")}`);
if (!existsSync(join(root, "dist/tailwind.css"))) throw new Error("guides: build first");
let status = 1;
try {
  for (const name of names.length ? names : Object.keys(guides)) {
    console.log(`\n# ${name}`);
    rmSync(join(out, name), { recursive: true, force: true });
    guides[name](name);
  }
  ({ status } = spawnSync(process.execPath, [
    join(root, "scripts/visual.mjs"), "--config", "tests/guides/playwright.config.ts", ...(names.length ? ["--grep", names.join("|")] : []),
  ], { stdio: "inherit" }));
} finally {
  rmSync(temp, { recursive: true, force: true, maxRetries: 5 });
}
process.exit(status ?? 1);
