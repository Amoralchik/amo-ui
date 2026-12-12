// Prints the release notes for a version: its CHANGELOG section plus the install command.
// Fails when the tag, package.json, the lockfile and the changelog don't agree.
// node scripts/release-notes.mjs v0.2.0
import { readFileSync } from "node:fs";

const read = (path) => readFileSync(new URL(`../${path}`, import.meta.url), "utf8").replaceAll("\r\n", "\n");
const fail = (message) => { console.error(`release: ${message}`); process.exit(1); };

const version = (process.argv[2] ?? "").replace(/^v/, "");
const pkg = JSON.parse(read("package.json"));
const lock = JSON.parse(read("package-lock.json"));
if (version !== pkg.version) fail(`the tag says ${version || "nothing"}, package.json says ${pkg.version}`);
if (version !== lock.version) fail(`package-lock.json still says ${lock.version}`);

const sections = read("CHANGELOG.md").split(/^## /m).slice(1);
const section = sections.find((s) => s.split(/\s/)[0] === version);
if (!section) fail(`CHANGELOG.md has no "## ${version}" section`);
const [heading, ...body] = section.split("\n");
if (!/\d{4}-\d{2}-\d{2}/.test(heading)) fail(`the ${version} section in CHANGELOG.md has no date`);

const file = `amo-ui-${version}.tgz`;
if (!read("README.md").includes(`/v${version}/${file}`)) fail(`the install URL in README.md is not for ${version}`);

console.log(`${body.join("\n").trim()}

## Install

\`\`\`sh
npm i https://github.com/Amoralchik/amo-ui/releases/download/v${version}/${file}
\`\`\``);
