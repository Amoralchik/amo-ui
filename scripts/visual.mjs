// Runs the Playwright tests in the official container, so pictures come out the same on every
// machine and in CI. Needs Docker. Arguments go to Playwright: npm run test:visual -- --update-snapshots
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const { version } = JSON.parse(readFileSync(new URL("../node_modules/@playwright/test/package.json", import.meta.url), "utf8"));
const args = ["run", "--rm", "--init", "--ipc=host", "-v", `${root}:/repo`, "-w", "/repo", "-e", "HOME=/tmp"];
if (process.env.CI) args.push("-e", "CI");
if (process.getuid) args.push("--user", `${process.getuid()}:${process.getgid()}`); // no root-owned files on Linux
args.push(`mcr.microsoft.com/playwright:v${version}-noble`, "npx", "playwright", "test", ...process.argv.slice(2));

const { status, error } = spawnSync("docker", args, { stdio: "inherit" });
if (error) console.error(`visual: could not start Docker (${error.message})`);
process.exit(status ?? 1);
