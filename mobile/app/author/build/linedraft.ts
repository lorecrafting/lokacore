// What is typed in a Book line's field, kept with the sheets' drafts (formwrite.ts) until it is saved or
// cancelled (docs/system/book-ui.md#author-mode, Edit in place). Kept with the line's words it was typed
// over: over other words since, the field asks before it writes (field.tsx `conflict`).
import { oneLine, saving } from '../prose_rules.ts';
import { drafts } from './formwrite.ts';

const LINE = 'line:';
/** `typed` over line `id`'s `words`; an emptied field or the line's own words are nothing to keep. */
export const keepLine = (id: string, words: string, typed: string) =>
  void (saving(oneLine(typed), words) === 'save'
    ? drafts.set(LINE + id, JSON.stringify([words, oneLine(typed)]))
    : drafts.delete(LINE + id));
export const dropLine = (id: string) => void drafts.delete(LINE + id);
/** What was typed in line `id`, now `words`, and the words it was typed over; none once it is saved. */
export function keptLine(id: string, words: string) {
  const [over, typed]: string[] = JSON.parse(drafts.get(LINE + id) ?? '[]');
  if (typed === words)
    dropLine(id); // a reload came before the save's answer
  else if (typed !== undefined) return { typed, over };
}
/** The strip's words for the first line kept but not `open`; named by key, as Checks names its rows. */
export function unsaved(open?: string) {
  const id = [...drafts.keys()].find((k) => k.startsWith(LINE) && k !== LINE + open);
  return id && `${id.slice(LINE.length).split('\n')[0]}: not saved. Open the line for your words.`;
}
