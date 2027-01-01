// What is made: no /story lists it before the world with it in compiles, so it stands with the known things until one does
// or its file is taken back.
import { nodeOf } from '../../../../kernel/ts/play/keys.ts';
import { standing } from './build.ts';
import { pagesOf } from './ahead.ts';
import { unmade } from './formwrite.ts';
import { hold } from './hold.ts';
import { known } from './known.ts';
import { openIn, shutOne } from './one.ts';

const FACTS = 'facts.json';
const born = new Map<string, string>(); // each one's file, by ref
// ponytail: each Move to area by its journal id, and each Undo of one: taken back, the thing is only elsewhere. Not kept
// over the window's reload, where that Undo closes the page; keep it with the chip's ids if that is ever missed.
const moves = new Map<number, { from: string; to: string }>();
const deleted = new Map<number, [ref: string, file: string][]>(); // by each Delete's journal id: its Undo lists them again
/** Write `id` put what is known to be in file `from` in `to`: no /story says so before it compiles. */
function shift(id: number, from: string, to: string) {
  moves.set(id, { from, to });
  for (const by of [known.files, known.made])
    for (const [k, file] of Object.entries(by)) if (file === from) by[k] = to;
  for (const [ref, file] of born) if (file === from) born.set(ref, to);
}
const without = (ref: string) =>
  Object.fromEntries(Object.entries(known.files).filter(([r]) => r !== ref));

/** Lists them with what the last /story listed. A world `compiled` since lists its own, but not under a Hold; the same one, heard
 * again as a Hold ends, does not yet. */
export function bear(compiled = false) {
  if (compiled && !standing({ diagnostics: known.said }) && !hold.on()) return born.clear();
  for (const [ref, file] of born) {
    if (known.files[ref]) continue;
    known.nodes = [...known.nodes, { kind: ref.split(/[:/]/)[1]!, ref }];
    known.files = { ...known.files, [ref]: file };
  }
}
/** The fact page `id` was opened for as New made it, by its key (contents.tsx). One opened by its ref may be one the game
 * made itself, in no file. */
const factOf = (id: string) => /^facts:(\w+)$/.exec(id)?.[1];
/** The file of the thing sheet `id` (`def:<file>`, `npc:<key>`, `facts:<key>`) is of. */
export const fileOf = (id: string) => {
  if (factOf(id)) return FACTS;
  if (id.startsWith('def:')) return id.slice(4);
  const ref = Object.keys(known.files).find((r) => r.endsWith(`:${id.replace(':', '/')}`));
  return ref ? known.files[ref] : known.made[id];
};
type Done = { id: number; file: string } | null; // null: answered, its words lost
type Source = (f: string) => Promise<{ bytes: string }>;
/** Told of each write: /new's answer has its file. An undo may have taken one back. */
export function wrote(route: string, sent: unknown, told: unknown, source: Source) {
  const { kind, name } = sent as { kind: string; name: string };
  const file = route === 'new' && (told as { files?: string[] })?.files?.find((f) => f.endsWith(`/${name}.json`)); // prettier-ignore
  const world = known.nodes[0]?.ref.split(':')[0];
  if (file) known.made[`${nodeOf(kind)}:${name}`] = file;
  if (file && world && kind !== 'rooms') born.set(`${world}:${nodeOf(kind)}/${name}`, file);
  const done = told as Done;
  if (route === 'move' && done) shift(done.id, (sent as { file: string }).file, done.file);
  if (route === 'undo') undone(sent as { id: number; ids?: number[] }, done, source);
  if (route === 'delete' && done) {
    const its = [...born].filter(([, at]) => at === (sent as { file: string }).file);
    deleted.set(done.id, its);
    for (const [ref] of its) born.delete(ref);
  }
  bear();
}
/** What an undo took back is no longer listed, the words for its Adds go, and its page closes, to the page before it. */
function undone({ id, ids = [id] }: { id: number; ids?: number[] }, done: Done, source: Source) {
  const back = ids.flatMap((n) => moves.get(n) ?? []);
  for (const { from, to } of back) if (done) shift(done.id, to, from);
  for (const n of ids) for (const [ref, at] of deleted.get(n) ?? []) born.set(ref, at);
  const lacks = (bytes: string, fact?: string) =>
    !!fact && !Object.hasOwn(Object(JSON.parse(bytes).facts), fact);
  // only a clear "not there" is an end: the server down, or in trouble, does not say
  const gone = (at: string | undefined, then: () => void, fact?: string) =>
    at &&
    source(at)
      .then(
        ({ bytes }) => lacks(bytes, fact),
        (e: Error) => e.cause === 404,
      )
      .then(
        (ended) => ended && then(),
        () => {}, // facts.json half-written: it does not say either
      );
  for (const [ref, at] of born)
    gone(at, () => {
      born.delete(ref);
      known.nodes = known.nodes.filter((n) => n.ref !== ref);
      known.files = without(ref);
      known.redraw();
    });
  for (const by of back.length ? [] : unmade.keys())
    for (const page of pagesOf(by))
      gone(fileOf(page), () => (unmade.delete(by), known.redraw()), factOf(page));
  for (const page of back.length ? [] : [openIn(known.here() ?? ''), ...known.sheets()])
    gone(fileOf(page), () => (shutOne(page), known.close(page)), factOf(page));
}
