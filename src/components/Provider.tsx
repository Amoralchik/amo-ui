import { createContext, useContext, useMemo, type ReactNode } from "react";
import { DEFAULT_LOCALE, formatNumber } from "../format";
import { en, type AmoLabelOverrides, type AmoLabels } from "../labels";
import { guardLink, LinkContext, type RenderLink } from "../link";

interface Words { locale: string; labels: AmoLabels }
// Marked pure, so an app that uses no labels doesn't ship them.
const WordsContext = /* @__PURE__ */ createContext<Words>({ locale: DEFAULT_LOCALE, labels: en });

/** @internal What components read. Links are apart, in useLink(). */
export const useWords = (): Words => useContext(WordsContext);

/** Group by group, so a set with one string changes one string. */
function merge(base: AmoLabels, own: AmoLabelOverrides): AmoLabels {
  const out: Record<string, object> = { ...base };
  for (const [group, words] of Object.entries(own)) {
    const set = Object.entries(words ?? {}).filter(([, text]) => text !== undefined);
    out[group] = { ...out[group], ...Object.fromEntries(set) };
  }
  return out as unknown as AmoLabels;
}

export interface AmoProviderProps {
  /** BCP 47 language tag for dates, numbers and sorting: "uk", "de-AT". Default "en-US". */
  locale?: string;
  /** Translated words: `uk` from `amo-ui/locales/uk`, or your own. What you leave out stays as it was. */
  labels?: AmoLabelOverrides;
  /**
   * Your router's link, for every component that takes an `href`. Other sites, new tabs, downloads, `mailto:`
   * and `#anchors` still get a plain `<a>`.
   */
  renderLink?: RenderLink;
  /** The app. */
  children?: ReactNode;
}

/**
 * Language and links for every component inside. Optional: without it they speak English and render `<a>`.
 * A prop on a component wins over the provider, and an inner provider over an outer one.
 *
 * ```tsx
 * import { uk } from "amo-ui/locales/uk";
 *
 * <AmoProvider locale="uk" labels={uk} renderLink={({ href, ...rest }) => <RouterLink to={href} {...rest} />}>
 * ```
 */
export function AmoProvider({ locale, labels, renderLink, children }: AmoProviderProps) {
  const outer = useContext(WordsContext);
  const outerLink = useContext(LinkContext);
  const words = useMemo(
    () => ({ locale: locale ?? outer.locale, labels: labels ? merge(outer.labels, labels) : outer.labels }),
    [outer, locale, labels],
  );
  const link = useMemo(() => (renderLink ? guardLink(renderLink) : outerLink), [renderLink, outerLink]);
  return <WordsContext.Provider value={words}><LinkContext.Provider value={link}>{children}</LinkContext.Provider></WordsContext.Provider>;
}

export interface AmoSettings {
  /** Language in use. */
  locale: string;
  /** Every label, with the defaults filled in. */
  labels: AmoLabels;
  /** Renders a link like the library does: your router's, or a plain `<a>` where that can't work. */
  renderLink: RenderLink;
  /** A number in the current locale. Takes the options of `Intl.NumberFormat`. */
  formatNumber: (n: number, options?: Intl.NumberFormatOptions) => string;
}

/** The current settings, for your own components. Works without a provider too. */
export function useAmo(): AmoSettings {
  const { locale, labels } = useWords();
  const renderLink = useContext(LinkContext);
  return useMemo(
    () => ({ locale, labels, renderLink, formatNumber: (n, options) => formatNumber(n, locale, options) }),
    [locale, labels, renderLink],
  );
}
