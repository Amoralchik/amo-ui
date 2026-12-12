/** Used when no AmoProvider sets a locale. */
export const DEFAULT_LOCALE = "en-US";

// Building an Intl formatter is slow, and charts format hundreds of numbers per render.
const cache = new Map<string, Intl.NumberFormat>();

/** @internal */
export function formatNumber(n: number, locale = DEFAULT_LOCALE, options?: Intl.NumberFormatOptions): string {
  const key = options ? locale + JSON.stringify(options) : locale;
  let f = cache.get(key);
  if (!f) cache.set(key, (f = new Intl.NumberFormat(locale, options)));
  return f.format(n);
}

/** @internal A share from 0 to 1 as "12.5%". */
export const formatPercent = (ratio: number, locale?: string, maximumFractionDigits = 0): string =>
  formatNumber(ratio, locale, { style: "percent", maximumFractionDigits });
