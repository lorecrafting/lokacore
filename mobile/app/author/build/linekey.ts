// Which text key a line the Book draws is (field.tsx's seam): its bound words, else its source words.
import type { ReactNode } from 'react';
import { plain } from '../../book/model.ts';
import { NAMED } from '../../../packages/game-view/line_words.ts';
import { drawnWords } from '../prose_rules.ts';

type Bound = { seen: Map<string, string>; said: Map<string, string> }; // panel.tsx's, as Hooks has them

export const flat = (c: ReactNode): string =>
  Array.isArray(c)
    ? c.map(flat).join('')
    : typeof c === 'string'
      ? c
      : c && typeof c === 'object' && 'props' in c
        ? flat((c.props as { children?: ReactNode }).children)
        : '';
export const LABEL = /^dialogue\.\w+\.choices\.\w+\.label$/; // drawn inside its card, which plays
const EDITS =
  /\.description$|^dialogue\.\w+\.(prompt|choices\.\w+\.label)$|^scene\.\w+\.steps\.\d+\.text$/;
/** The keys the page itself said a line draws (a room line, whose key may have any name). */
export const owned = new Set<string>();
export const edits = (key: string) => EDITS.test(key) || owned.has(key);
/** The key a line draws whole (a description, a dialogue's prompt or a choice's label): its bound
 * words, else its source with links as words; or one paragraph of them, when their first, whose place the field
 * takes, is theirs alone too. */
export function keyOf(h: Bound, shown: string) {
  const [key, ...more] = claims(h, shown);
  if (!key || more.length || !edits(key)) return undefined;
  const whole = [...h.seen].find(([w, k]) => k === key && partOf(w, shown) > 0)?.[0];
  return whole && claims(h, parted(whole)[0]!).length > 1 ? undefined : key;
}
/** The keys whose words, or a paragraph of them, `shown` is; two and none is meant (a wrong write is worse than no field). */
const claims = (h: Bound, shown: string) => {
  const parts = [...h.seen].flatMap(([w, k]) => (k && partOf(w, shown) >= 0 ? [k] : []));
  return [...new Set([...keysOf(h, shown), ...parts])];
};
const parted = (words: string) =>
  plain(words)
    .trim()
    .split(/\s*\n\s*\n\s*/);
/** Which paragraph of `words` `shown` is, as the Book parts them (book/Body.tsx); -1 for none, or words of one, or that
 * say a paragraph twice: which one was pressed cannot be told, so none opens. */
export function partOf(words: string, shown: string) {
  const parts = parted(words);
  return parts.length > 1 && new Set(parts).size === parts.length
    ? parts.indexOf(shown.trim())
    : -1;
}
export function keysOf(h: Bound, shown: string) {
  const w = drawnWords(h.seen, shown);
  if (w) return [h.seen.get(w)!];
  const here = [...h.seen].filter(([s, k]) => k && drawn(s).includes(shown.trim()));
  if (here.length) return [...new Set(here.map(([, k]) => k))]; // this page's own, before another room's in the same words
  return [...h.said].filter(([, s]) => s && drawn(s).includes(shown.trim())).map(([k]) => k); // a key with no words is undefined
}
/** How the Book draws `words`: its links as words, a room line's bracketed name too. */
const drawn = (words: string) => [plain(words), words.replace(NAMED, '$1')].map((w) => w.trim());

const NAME = /^(npc|item)\.\w+\.name$/;
/** The one person's or item's name in these words: the key the page bound them to (a new `~`'s
 * marks name it; a refused compile's file words may differ from those drawn), else the one name
 * key whose unbound words they are: two in the same words get none. */
export function nameKey(h: Bound, shown: string) {
  const w = drawnWords(h.seen, shown);
  if (w) return NAME.test(h.seen.get(w)!) ? h.seen.get(w) : undefined; // a room's title in a name's words
  const keys = [...h.said].filter(
    ([k, s]) => NAME.test(k) && s && plain(s).trim() === shown.trim(),
  );
  return keys.length === 1 ? keys[0][0] : undefined;
}
