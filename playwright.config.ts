// Screenshots and contrast checks of the built docs. Run through `npm run test:visual`, which uses
// the official container: fonts and antialiasing differ between machines, so nothing else matches.
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: "tests/visual",
  outputDir: "test-results",
  snapshotPathTemplate: "{testDir}/__screenshots__/{arg}{ext}",
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  reporter: process.env.CI ? [["list"], ["html", { open: "never" }]] : "list",
  expect: { toHaveScreenshot: { maxDiffPixelRatio: 0.0005, animations: "disabled" } },
  use: { viewport: { width: 1280, height: 900 }, contextOptions: { reducedMotion: "reduce" } },
});
