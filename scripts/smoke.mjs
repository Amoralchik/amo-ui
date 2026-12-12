// Packs the library, installs the tarball in an empty project and uses it the way an app would:
// every export resolves, the types work, a component renders. Leaves the tarball in the repo root
// with --keep, which is how the release workflow builds the file it ships.
import { execFileSync } from "node:child_process";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const pkg = JSON.parse(readFileSync(join(root, "package.json"), "utf8"));
const npmCli = process.env.npm_execpath;
if (!npmCli) throw new Error("smoke: run it as `npm run smoke`");
const npm = (args, cwd) => execFileSync(process.execPath, [npmCli, ...args, "--loglevel=error"], { cwd, stdio: ["ignore", "ignore", "inherit"] });

const dir = mkdtempSync(join(tmpdir(), "amo-ui-smoke-"));
const tarball = `${pkg.name}-${pkg.version}.tgz`;
try {
  // dist/ is already built by `npm run build`; --ignore-scripts skips building it again.
  npm(["pack", "--ignore-scripts"], root);
  cpSync(join(root, tarball), join(dir, tarball));

  const version = (name) => pkg.devDependencies[name];
  writeFileSync(join(dir, "package.json"), JSON.stringify({
    private: true,
    type: "module",
    dependencies: { [pkg.name]: `file:${tarball}`, react: version("react"), "react-dom": version("react-dom") },
    devDependencies: { "@types/react": version("@types/react"), "@types/react-dom": version("@types/react-dom"), typescript: version("typescript") },
  }));
  npm(["install", "--no-audit", "--no-fund"], dir);

  writeFileSync(join(dir, "use.mjs"), `
    import { existsSync } from "node:fs";
    import { fileURLToPath } from "node:url";
    import { createElement } from "react";
    import { renderToString } from "react-dom/server";
    import { Button } from "amo-ui";
    import "amo-ui/enhance";
    import "amo-ui/test-setup";
    for (const path of ${JSON.stringify(Object.keys(pkg.exports))}) {
      const file = fileURLToPath(import.meta.resolve(path.replace(".", "amo-ui")));
      if (!existsSync(file)) throw new Error(path + " points at a missing file: " + file);
    }
    const html = renderToString(createElement(Button, { variant: "accent" }, "Go"));
    if (!html.includes("amo-btn--accent")) throw new Error("unexpected markup: " + html);
  `);
  execFileSync(process.execPath, ["use.mjs"], { cwd: dir, stdio: "inherit" });

  writeFileSync(join(dir, "use.tsx"), `
    import { Button, type ButtonProps } from "amo-ui";
    import "amo-ui/test-setup";
    const props: ButtonProps = { variant: "accent" };
    export const ok = <Button {...props}>Go</Button>;
    // @ts-expect-error: not a variant
    export const bad = <Button variant="nope" />;
  `);
  for (const [module, resolution] of [["nodenext", "nodenext"], ["esnext", "bundler"]]) {
    execFileSync(process.execPath, [
      join(dir, "node_modules/typescript/bin/tsc"), "--noEmit", "--strict", "--jsx", "react-jsx", "--target", "es2022",
      "--module", module, "--moduleResolution", resolution, "use.tsx",
    ], { cwd: dir, stdio: "inherit" });
  }
  console.log(`smoke: ${tarball} installs, imports, renders and typechecks`);
} finally {
  rmSync(dir, { recursive: true, force: true });
  if (!process.argv.includes("--keep")) rmSync(join(root, tarball), { force: true });
}
