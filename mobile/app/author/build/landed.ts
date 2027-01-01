// Words that were being saved as the page went (formwrite.ts `sends`), and are in the file by now: no draft is left of them.
import { pickKind } from '../../../../kernel/ts/play/card.ts';
import { nameOf } from './captions.ts';
import { cutPages } from './cutpages.tsx';
import { cursor, drafts, uncursor, type Step } from './formwrite.ts';
import { known } from './known.ts';
import { timed } from './lasting.tsx';
import { leftFields } from './linedraft.ts';
import { io, working } from './roomedit.tsx';

let read: unknown; // the /story the files were last read under
const isThing = (path: Step[], v: unknown) =>
  known.nodes.some((n) => n.kind === pickKind(path) && n.ref.endsWith(`/${v}`));
/** `v` at `path` as its box may have it: a length and a thing named are not typed as the file has them. */
const saidOf = (path: Step[], v: any) =>
  v === undefined // a field the file has not
    ? []
    : [
        String(v?.prose ?? v),
        typeof v === 'number' ? timed(v) : isThing(path, v) && nameOf(pickKind(path), v),
      ];
/** Reads the files with words not saved, once under each /story: those they have by now were saved after all, the page gone
 * before its answer, and are not to come back once undone (loka-kl6f7). A page of a file never made has no box for the
 * cursor: its words are among those not saved, so Checks says them (loka-utsro). */
export function landed() {
  for (const at of drafts.keys()) if (at.includes('.cut page ')) cutPages(at.split(' page ')[0]!); // each box drops its own
  if (read === known.files) return;
  read = known.files;
  const its = cursor()?.split(':')[0];
  const made = !its || Object.values(known.files).includes(its);
  for (const file of new Set([...leftFields().map((l) => l.file), ...(made ? [] : [its])]))
    void io
      .source(file)
      .then(({ bytes }) => {
        const has = (path: Step[]) => path.reduce((v: any, s) => v?.[s], JSON.parse(bytes));
        for (const { key, path, typed, ...l } of leftFields())
          if (l.file === file && saidOf(path, has(path)).includes(typed)) drafts.delete(key);
        known.redraw();
      })
      .catch((e) => {
        const [typed, none] = [cursor(), (e as Error).cause === 404 && !working()];
        if (none && typed?.startsWith(`${file}:`)) (uncursor(typed), known.redraw());
      }); // gone, not reached or no JSON: read again under the next
}
