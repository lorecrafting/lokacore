// What this page wrote as typed fields were left, newer than what it drew: the next write is over that, whether a field
// left after it (final review F18) or a button pressed before the compile's answer draws the page again.
import type { Step } from '../../../../kernel/ts/play/generic.ts';

type Op = { path: Step[]; value?: unknown; delete?: true };
type Sent = { file?: string; was?: string; ops?: Op[] };
const newer = new Map<string, { since: string; ops: Op[] }>(); // a file at a hash, and what was then written over that
/** `file` is being read again, or an undo puts bytes back: once that is drawn (the answer, called), it is what a page writes
 * over. Till then the page still draws the old, and what is written meanwhile may be newer than the bytes read. `read`: their
 * hash. The page's own last write stands then, for a box left before those bytes are on the page. */
export const anew = (file = '') => {
  const had = [...newer].filter(([at]) => at.startsWith(file && `${file} `));
  const goes = ([at, next]: (typeof had)[number], read?: string) =>
    newer.get(at) === next && (!read || latest(file, next.since) !== read);
  return (read?: string) => had.filter((h) => goes(h, read)).forEach(([at]) => newer.delete(at));
};
/** A typed field's `/change` was written: `told` has the file's new hash. One that takes a thing out may move what the next is in. */
export function moved(sent: object, told: unknown) {
  const { file, was, ops = [] } = sent as Sent;
  const since = (told as { sha256?: string } | null)?.sha256;
  if (!since || ops.some((op) => op.delete)) return;
  newer.set(`${file} ${was}`, { since, ops });
  newer.delete(`${file} ${since}`); // changed and changed back: it is at that hash again
}
/** One is in the other, or they are the same: a list drawn before one of its words was typed would put the old word back. */
const over = (a: Op, b: Op) => a.path.every((s, i) => i >= b.path.length || s === b.path[i]);
/** A box typed in again: it writes nothing but its own words. */
const again = (a: Op, b: Op) =>
  a.path.length === b.path.length &&
  (typeof a.value !== 'object' || Object.hasOwn(a.value ?? {}, 'prose'));
/** The hash to write `ops` over in `file`, read at `was`: the newest this page wrote. Not past words the ops were drawn
 * without, nor past a change made elsewhere, which is in no answer here: the server refuses those. */
export function latest(file: string, was: string, ops: Op[] = [], typed = false): string {
  const next = newer.get(`${file} ${was}`);
  const undoes = (a: Op) => next!.ops.some((b) => over(a, b) && !(typed && again(a, b)));
  return !next || ops.some(undoes) ? was : latest(file, next.since, ops, typed);
}
/** What this page wrote last at `path` in `file`, read at `was`: the box drawn anew before the file is read again (a compile's
 * hot update) shows it, not the words it was over. Nothing once that is read, or undone. */
export function newest(file: string, was: string, path: Step[]): unknown {
  const next = newer.get(`${file} ${was}`);
  const at = (op: Op) => op.path.length === path.length && op.path.every((s, i) => s === path[i]);
  return next && (newest(file, next.since, path) ?? next.ops.findLast(at)?.value);
}
