// Which text key a line the Book draws is (field.tsx's seam): its bound words, else its source words.
import type { ReactNode } from 'react';
import { plain } from '../../book/model.ts';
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
export const EDITS =
  /\.description$|^dialogue\.\w+\.(prompt|choices\.\w+\.label)$|^scene\.\w+\.steps\.\d+\.text$/;
/** The key a line draws whole (a description, a dialogue's prompt or a choice's label): its bound
 * words, else its source with links as words.
 * ponytail: one paragraph of a many-paragraph description matches no key, so it does not edit. */
export function keyOf(h: Bound, shown: string) {
  const keys = keysOf(h, shown);
  return keys.length === 1 && EDITS.test(keys[0]) ? keys[0] : undefined;
}
export function keysOf(h: Bound, shown: string) {
  const w = drawnWords(h.seen, shown);
  return w
    ? [h.seen.get(w)!]
    : [...h.said].filter(([, s]) => s && plain(s).trim() === shown.trim()).map(([k]) => k); // a key with no words is undefined
}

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
