import { SHELL_SCRIPT } from "./shell-state";
import { scriptFor, themeConfig, type ThemeOptions } from "./theme-state";

export type { ThemeOptions } from "./theme-state";

/**
 * The saved theme and accent for the first paint, as a string for an inline `<script>` in `<head>`, after
 * `<meta charset>`. Give it the same options as `<ThemeProvider>`. Runs anywhere: a build step, a server component.
 *
 * ```tsx
 * <html suppressHydrationWarning>
 *   <head><script dangerouslySetInnerHTML={{ __html: themeScript(themeOptions) }} /></head>
 * ```
 */
export const themeScript = (options: ThemeOptions = {}): string => scriptFor(themeConfig(options));

/**
 * The script's hash for a Content-Security-Policy, quotes included: `script-src 'self' ${await themeScriptHash(options)}`.
 * It changes only with the options or the library version. Put the script in the page as it is, without spaces around it.
 */
export const themeScriptHash = (options: ThemeOptions = {}): Promise<string> => hashOf(themeScript(options));

/**
 * The hash of the inline script `AppShell` and `Sidebar` put into server-rendered pages, to restore what they remember
 * before the first paint. For a Content-Security-Policy without nonces. It changes only with the library version.
 */
export const shellScriptHash = (): Promise<string> => hashOf(SHELL_SCRIPT);

async function hashOf(script: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(script));
  return `'sha256-${btoa(String.fromCharCode(...new Uint8Array(digest)))}'`;
}
