// What is typed in a Book line's field, kept with the sheets' drafts (formwrite.ts) until it is saved,
// cancelled or discarded (docs/system/book-ui.md#author-mode, Edit in place). Kept with the line's words it was typed
// over: over other words since, the field asks before it writes (field.tsx `conflict`).
// ponytail: a cutscene page's line is known by its place, so one added above it on disk since brings its words
// up on its neighbour, with that question, and a page's one line's words stay in Checks alone once it has several;
// find a page's line by its words if authors meet it.
import { oneLine, saving } from '../prose_rules.ts';
import { lines } from './formwrite.ts';

/** What Discard took, for Put back: until the line's next edit or a reload. */
const dropped = new Map<string, string>();
const move = (id: string, from: typeof lines, to: typeof lines) => {
  to.set(id, from.get(id)!);
  from.delete(id);
};
export const discard = (id: string) => move(id, lines, dropped);
export const putBack = (id: string) => move(id, dropped, lines);
/** `typed` over line `id`'s `words`; an emptied field or the line's own words are nothing to keep. */
export function keepLine(id: string, words: string, typed: string) {
  dropped.delete(id);
  if (saving(oneLine(typed), words) !== 'save') return dropLine(id);
  lines.set(id, JSON.stringify([words, oneLine(typed)]));
}
export const dropLine = (id: string) => void lines.delete(id);
/** What was typed in line `id`, now `words`, and the words it was typed over; none once it is saved. */
export function keptLine(id: string, words: string) {
  const [over, typed]: string[] = JSON.parse(lines.get(id) ?? '[]');
  if (typed === words)
    dropLine(id); // a reload came before the save's answer
  else if (typed !== undefined) return { typed, over };
}
/** The lines kept or discarded but not `open`, each in its place whichever it is (checks.tsx). */
export const left = (open?: string) =>
  [...lines, ...dropped]
    .filter(([id]) => id !== open)
    .sort(([a], [b]) => (a < b ? -1 : 1))
    .map(([id, kept]) => {
      const [over, typed]: string[] = JSON.parse(kept);
      return { id, over, typed, dropped: dropped.has(id) };
    });
