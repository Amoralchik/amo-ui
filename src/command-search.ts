import type { Command } from "./components/Navigation";

// Case and accents don't count: "cafe" finds "Café", and "е" finds "ё". Marks that carry meaning,
// such as vowel signs in Hindi, do count.
const plain = (text: string) =>
  /^[\x20-\x7e]*$/.test(text) ? text.toLowerCase() : text.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
const wordsOf = (query: string) => plain(query).split(/\s+/).filter(Boolean);
const isWordChar = (char: string | undefined) => char !== undefined && /[\p{L}\p{N}\p{M}]/u.test(char);

/** Where `word` is in `text`, at the start of a word if it can be. -1: nowhere. */
function find(text: string, word: string): { at: number; starts: boolean } {
  const first = text.indexOf(word);
  // A word that begins with a sign ("#general") starts wherever it is.
  for (let at = first; at >= 0; at = text.indexOf(word, at + 1)) {
    if (!isWordChar(text[at - 1]) || !isWordChar(word[0])) return { at, starts: true };
  }
  return { at: first, starts: false };
}

/** 4: the whole label, 3: its start, 2: every word starts a word in it, 1: inside words, 0: some only in the keywords, -1: no match. */
function score(command: Command, words: readonly string[]): number {
  const label = plain(command.label);
  const all = words.join(" ");
  if (label === all) return 4;
  if (label.startsWith(all)) return 3;
  let worst = 2;
  for (const word of words) {
    const { at, starts } = find(label, word);
    if (at < 0 && !command.keywords?.some((k) => plain(k).includes(word))) return -1;
    worst = Math.min(worst, at < 0 ? 0 : starts ? 2 : 1);
  }
  return worst;
}

/**
 * Rank commands for a query: every word of it has to be in the label or the keywords, in any order.
 * Labels that start with it come first, then matches at the start of words, then inside them, then in
 * the keywords. Commands with `always` stay and come last. An empty query keeps the original order.
 */
export function filterCommands(commands: readonly Command[], query: string): Command[] {
  const words = wordsOf(query);
  if (!words.length) return [...commands];
  const found = commands.filter((c) => !c.always).map((c) => [c, score(c, words)] as const).filter(([, s]) => s >= 0);
  return [...found.sort((a, b) => b[1] - a[1]).map(([c]) => c), ...commands.filter((c) => c.always)];
}

/** @internal The label in pieces, with the parts that match the query marked. */
export function markMatches(label: string, query: string): { text: string; match: boolean }[] {
  const chars = [...label];
  // Without accents a character can get shorter or longer, so remember where each piece came from.
  const from: number[] = [];
  const text = chars.map((char, i) => { const p = plain(char); for (let n = p.length; n--;) from.push(i); return p; }).join("");
  const hit = new Set<number>();
  for (const word of wordsOf(query)) {
    const { at } = find(text, word);
    if (at >= 0) for (let i = at; i < at + word.length; i++) hit.add(from[i]!);
  }
  // An accent written as a character of its own stays with its letter.
  chars.forEach((char, i) => { if (plain(char) === "" && hit.has(i - 1)) hit.add(i); });
  const parts: { text: string; match: boolean }[] = [];
  chars.forEach((char, i) => {
    const last = parts.at(-1);
    if (last && last.match === hit.has(i)) last.text += char;
    else parts.push({ text: char, match: hit.has(i) });
  });
  return parts;
}
