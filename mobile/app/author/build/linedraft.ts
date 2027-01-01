// What is typed in a Book line's field, kept with the sheets' drafts (formwrite.ts) until it is saved,
// cancelled or discarded (docs/system/book-ui.md#author-mode, Edit in place). Kept with the line's words it was typed
// over: over other words since, the field asks before it writes (field.tsx `conflict`).
// ponytail: a cutscene page's line is known by its place, so one added above it on disk since brings its words
// up on its neighbour, with that question, and a page's one line's words stay in Checks alone once it has several;
// find a page's line by its words if authors meet it.
import { saving } from '../prose_rules.ts';
import { ahead, finding } from './focus.ts';
import { cursor, drafts, holding, lines, over, sending, unmade, type Step } from './formwrite.ts';
import { reloading } from './hold.ts';

/** What Discard took, for Restore: until the line's next edit or a reload. */
const dropped = new Map<string, string>();
const move = (id: string, from: typeof lines, to: typeof lines) => {
  to.set(id, from.get(id)!);
  from.delete(id);
};
export const discard = (id: string) => move(id, lines, dropped);
export const putBack = (id: string) => move(id, dropped, lines);
/** `typed`, as it would be saved, over line `id`'s `words`; an emptied field or the line's own words are nothing to keep. */
export function keepLine(id: string, words: string, typed: string) {
  dropped.delete(id);
  if (saving(typed, words) !== 'save') return dropLine(id);
  lines.set(id, JSON.stringify([words, typed]));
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
/** What is typed in a field and not saved, but for what names a new entry (`+…`), which its own Add waits for. */
const typedFields = () =>
  [...drafts].flatMap(([key, typed]) => {
    const [, file = '', at = '[]'] = /^(\S+\.json):(\[.*\])$/s.exec(key) ?? [];
    const path = JSON.parse(at) as Step[];
    return path.length && !String(path.at(-1)).startsWith('+') ? [{ key, file, path, typed }] : [];
  });
/** Those refused there or by their write: not the one with the cursor. */
export const leftFields = () => typedFields().filter(({ key }) => !cursor()?.startsWith(key));
/** How many of those there are, with what is typed for an Add that made nothing. */
export const leftTyped = () => leftFields().length + unmade.size;

/** Whether a write held for something begun says anything: its form alone does not. */
const says = (v: unknown) =>
  typeof v === 'object' ? /"prose":"(?!~")/.test(JSON.stringify(v)) : v !== undefined && v !== '';
/** Whether closing the tab would lose words: typed and not in the file, or still being sent (loka-skkwo). A name for a New counts
 * with the cursor in its box: left there, nothing says that it waits. */
const loses = () => {
  const fields = new Set(typedFields().map((l) => l.key));
  const here = (document.activeElement as HTMLInputElement | null)?.value ?? '';
  return (
    lines.size + unmade.size + sending.size > 0 ||
    (ahead() && !!here.trim()) ||
    holding.some((h) => h.ops.some((o) => says(o.value))) ||
    [...drafts].some(
      ([key, typed]) =>
        (fields.has(key) ||
          /^title:|\.cut page /.test(key) || // a title waits for its Rename, in sight or not
          (typed === here && !finding())) &&
        typed.trim() &&
        typed !== over.get(key), // typed back to the file's, or emptied: nothing
    )
  );
};
/** The browser's own "Leave this page?"; not as Build reloads, over which the words are kept. */
export const asksFirst = (e: Event) => void (!reloading() && loses() && e.preventDefault());
globalThis.addEventListener?.('beforeunload', asksFirst);
