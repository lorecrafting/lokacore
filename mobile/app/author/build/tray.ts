// Which box stands open on a page that reads as sentences (itempage.tsx, talkpage.tsx): one at a time.
import { cursor, drafts, id, opened, type At, type Step } from './formwrite.ts';
import { known } from './known.ts';

/** The box a page's own sentence or words stand open in (quiet.tsx `picker`), which may hold sentences of its own: a press
 * on one of their words shuts none of these. */
export const trayKey = (at: At, path: Step[], f: string) => `tray ${id(at, path)} ${f}`;
/** Opens the box kept under `key`, shutting any other and every picker; none, shuts it. */
export function openTray(key?: string) {
  for (const k of [...opened]) if (/^(say|tray) /.test(k)) opened.delete(k);
  if (key) opened.add(key);
  known.redraw();
}
/** Whether a box of `v`, at `path` of `file`, has the cursor or words not saved: its row stands open, so neither goes out of
 * sight. A text key's words are written in text.json. */
export const inUse = (file: string, path: Step[], v: unknown) => {
  const [of, at] = typeof v === 'string' ? ['text.json', [v]] : [file, path];
  const head = id({ file: of } as At, at).slice(0, -1);
  return [cursor() ?? '', ...drafts.keys()].some(
    (k) => k.startsWith(head) && /[,\]]/.test(k[head.length] ?? ''),
  );
};
const held = () => ['say ', 'tray '].find((k) => [...opened].some((o) => o.startsWith(k)));
/** Whether a picker or a tray stands open. */
export const trayed = () => !!held();
/** Shuts the innermost: the pickers in a tray, else the tray. */
export function shutTray() {
  const kind = held();
  for (const k of [...opened]) if (kind && k.startsWith(kind)) opened.delete(k);
  known.redraw();
}
