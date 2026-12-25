// Which box stands open on a page that reads as sentences (itempage.tsx, talkpage.tsx): one at a time.
import { id, opened, type At, type Step } from './formwrite.ts';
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
