// The projects that `npm run guides` built from docs/guides/. Not part of test:visual.
import { defineConfig } from "@playwright/test";

export default defineConfig({
  testDir: ".",
  outputDir: "../../test-results/guides",
  fullyParallel: true,
  reporter: "list",
  use: { viewport: { width: 1000, height: 800 }, colorScheme: "light" },
});
