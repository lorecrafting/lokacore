// size: allow 450, a form's writes and what is typed, open and held on it share one state
// The generic form's state and writes (form.tsx draws): the file at its read hash, the blocks open,
// each typed draft, and each gesture's `/change` ops (mapedit.ts `change`).
import type { ReactNode } from 'react';
import type { Blocked } from '../../../../kernel/ts/play/allowed.ts';
import { resolve, type Defs, type Shape } from '../../../../kernel/ts/play/generic.ts';
import { caption, HEADED, RULE } from './order.ts';
import { fitted, inside } from './fits.ts';
import type { Kind } from '../../../../kernel/ts/play/kinds.ts';
import type { Naming } from '../../../../kernel/ts/play/mapedit.ts';
import { reveal } from './reveal.ts';
import { held, known } from './known.ts';
import { unmarked } from './lengths.ts';
import { latest } from './latest.ts';
import { ahead, finding } from './focus.ts';
import { CARET, redrawn } from './hold.ts';
import { moving } from './press.ts';
import { ed, run, typed } from './roomedit.tsx';
import type { Lack } from './lacks.ts';

/** A typed field left while another gesture writes: its text is kept, and this said (loka-x1frg). */
export const BUSY = 'Not written: another change was still saving. Try again.';

export type Obj = Record<string, unknown>;
export type Step = string | number;
export type Write = Parameters<typeof ed.change>[number];
export type Ops = Write[2]; // mutate-skip: a type, erased at run time
/** Add…'s Mechanics: the fields the cartridge takes, those it refuses with any turn-on write (`turnOn`), and
 * those no Add offers (`hide`: another action definition's, action.ts `menuOf`). */
export type Mechanics = {
  fields: string[]; // every field Mechanics may offer, written or not: a sheet lists them last (order.ts)
  allowed: string[];
  blocked: (Blocked & { on?: Write })[];
  hide?: string[];
};
/** The file drawn and the hash it was read at, its schema's `$defs`, the definitions entered so far,
 * a root field's least value and the root fields a block draws instead (combat.tsx, schedule.tsx). */
export type At = {
  file: string;
  was: string;
  defs: Defs;
  seen: string[];
  seed?: (f: string) => unknown;
  mech?: Mechanics;
  claim?: (f: string) => Block | undefined;
  gate?: (ops: Ops) => string | undefined; // a write's refusal before it is sent (generic.tsx)
  pair?: (ops: Ops) => Ops; // a write with the ops its line brings along (sentencepick.tsx)
  sends?: (ops: Ops) => Write[]; // what a write sends, a module it needs turned on first; none while it is held (generic.tsx)
  kind?: string; // the file's dir, which the Rules block offers branches by (rules.tsx)
  long?: (at: At, path: Step[], value: unknown, s: Shape) => ReactNode; // a long-list field, drawn whole (world.tsx); undefined: typed
  fresh?: (path: Step[], key: string) => unknown; // a map's new entry, when not its least value (world.tsx)
  keyed?: true; // drawing a map entry's value: a list there is named by no field (form.tsx field)
  words?: (key: string) => { at: At; words: string } | undefined; // a text key's words, and the file to write them in (generic.tsx)
  entry?: number; // how deep the definition stands in its file: 2 in an area bundle, else 0 (form.tsx `entered`)
  late?: boolean; // the rule runs later (`after`), so its steps are fewer (sentence.tsx)
  waits?: boolean; // some of it runs later (`after` or a `wait`), so its condition reads no event
  spot?: string; // where a field is drawn a second time: the page's, under its own page (here.tsx)
  undo?: string; // the Undo chip's name for a write, when not its field's
  flush?: true; // its own fields line up with the page's edge, though a block holds them (settings.tsx)
  alone?: number; // how deep the one field stands that a page draws, with no block round it (first.tsx)
  open?: string; // drawn as this open part of its own page: only a list's entries fold, and the part's name is not said again
  rows?: true; // each of its own fields is a row, shut until its value is pressed (fieldrow.tsx)
  notes?: true; // each field shows its schema's description: the plain form's, never a page's of sentences (`about`)
  lasts?: boolean; // the number at its path is a length of game time, which no caption says (sentencepick.tsx)
  hide?: string[]; // fields drawn elsewhere, by id: a picked branch's tag (rules.tsx), a step's words (cutscene.tsx)
};
/** Whether the block at `path` folds: on its own page an open part shows all but a list's entries. */
export const folds = (at: At, path: Step[]) => !at.open || typeof path.at(-1) === 'number';
// Web reloads the page on each compiled write (App.tsx): what the form held comes back from
// sessionStorage, saved as the page hides (loka-hcnlh.102 F19), each world's under its id, as another world
// may have the same files and keys; native neither reloads nor saves.
const FORM = 'loka-build-form';
type Kept = {
  opened?: string[];
  drafts?: [string, string][];
  over?: [string, string][];
  before?: [string, string][];
  focused?: string;
  saved?: [string, number][];
  aim?: { key: string; due: boolean };
  lines?: [string, string][];
  holding?: Held[];
};
const kept: Record<string, Kept> = JSON.parse(globalThis.sessionStorage?.getItem(FORM) ?? '{}');
export const opened = new Set<string>(); // the folded blocks and Add… menus open, by file and path
export const drafts = new Map<string, string>(); // each typed field, as typed
/** The file's words each draft was typed over, whichever box of its field it was typed in: it is written over those alone (theirs.tsx). */
export const over = new Map<string, string>();
const base = new Map<string, string>(); // the file's words each box has: those it was drawn with, or its own last save
const has = new Map<string, string>(); // the draft each box has in it
const from = new Map<string, string | undefined>(); // what the box each draft was typed in had before its first letter
const stale = new Set<string>(); // the boxes whose draft the author took back in another
/** The other boxes of `box`'s field `key`. */
const others = (box: string, key: string) =>
  [...new Set([...base.keys(), ...has.keys()])].filter((b) => b !== box && b.startsWith(key));
/** `t` typed in `box`: field `key`'s draft, which its other boxes show too. */
export const typeIn = (box: string, key: string, t: string) => {
  if (!drafts.has(key)) {
    from.set(key, has.get(box));
    (over.delete(key), base.has(box) && over.set(key, base.get(box)!));
  }
  (drafts.set(key, t), has.set(box, t), stale.delete(box));
};
/** Field `key`'s draft, typed in `box`, was the file's words: its other boxes have those again. */
export const takenBack = (box: string, key: string) =>
  others(box, key).forEach((b) => has.delete(b) && stale.add(b));
export const lines = new Map<string, string>(); // each Book line's unsaved words (linedraft.ts)
/** A thing begun and not yet whole (held.ts): where it stands in its file, its writes so far, those with what they bring
 * along as the page draws them, what it lacks, and the document it stands in; `lost` once it has no place there. */
export type Held = { file: string; at: Step[]; ops: Ops; drawn?: Ops; lacks: Lack[]; was?: unknown; lost?: true; gone?: true }; // prettier-ignore
/** The place all that `h` writes is in: `h.at`, or what is made to hold that. */
export const top = (h: Held) => (h.ops[0]?.path as Step[] | undefined) ?? h.at;
export const holding: Held[] = [];
/** `files` were deleted, or cannot be read: one there later may be another, which nothing held for them goes into. */
export const gone = (files: string[]) =>
  holding.forEach((h) => files.includes(h.file) && (h.gone = true));
let focused: string | undefined; // the typed field with the cursor, by file and path
const saved = new Map<string, number>(); // each field written lately, by file and path: until when
/** `key`'s caption says Saved: written less than 2 s ago (audit F4.5). */
export const isSaved = (key: string) => (saved.get(key) ?? 0) > Date.now();
/** The world the page's Book shows, which its lines are of, and the one the author server named first, which the
 * sheets are of: they differ after a switch until the new world compiles. Neither changes until a reload. */
export const world: { page?: string; sheets?: string } = {};
const put = (id: string | undefined, now: Kept) =>
  void (id && (kept[id] = { ...kept[id], ...now }));
const putSheets = () => {
  // a field's last words; its first are under way, the rest wait: the file has what it had, or the first's, neither another's
  for (const { key, v, was } of new Map([...sending].reverse().map((s) => [s.key, s])).values()) {
    if (!newer(key)) (drafts.set(key, [...sending].findLast((s) => s.key === key)!.v), over.set(key, was)); // prettier-ignore
    if (over.get(key) === was) (over.set(key, v), before.set(key, was));
  }
  put(world.sheets ?? world.page, {
    opened: [...opened],
    drafts: [...drafts],
    over: [...over].filter(([k]) => drafts.has(k)),
    before: [...before].filter(([k]) => drafts.has(k)),
    focused,
    saved: [...saved].filter(([k]) => isSaved(k)),
    holding,
    aim: aim.due ? { ...aim } : undefined, // a new shop's sheet scrolls to it once the reload draws it
  });
};
function take(id: string) {
  const was = kept[id] ?? {};
  for (const m of [opened, drafts, over, before, saved]) m.clear(); // in place: the sheets hold them
  holding.splice(0, holding.length, ...(was.holding ?? []));
  was.opened?.forEach((k) => opened.add(k));
  for (const [m, its] of [[drafts, was.drafts], [over, was.over], [before, was.before]] as const) its?.forEach(([k, v]) => m.set(k, v)); // prettier-ignore
  was.saved?.forEach(([k, v]) => (saved.set(k, v), fade(k))); // a write's reload: the rest of its 2 s
  focused = was.focused;
  Object.assign(aim, was.aim ?? { key: '', due: false });
}
/** The page's Book is of world `id` (Build.tsx `install`). The first holds: a hot update runs this again with
 * the next build's world while the page still shows this one's Book. */
export function plays(id: string) {
  if (world.page) return;
  world.page = id;
  kept[id]?.lines?.forEach(([k, v]) => lines.set(k, v));
  take(id);
}
/** The author server named world `id` on an answer (page.ts `api`), before a sheet draws from it. */
export function serves(id: string) {
  if (world.sheets) return;
  if (id !== world.page) (putSheets(), take(id));
  world.sheets = id;
}
/** Run as the page hides, before the drafts are kept (cutdrafts.tsx). */
export const hiding = new Set<() => void>();
globalThis.addEventListener?.('pagehide', () => {
  for (const f of hiding) f();
  putSheets();
  put(world.page, { lines: [...lines] });
  globalThis.sessionStorage?.setItem(FORM, JSON.stringify(kept));
});
const fade = (key: string) => setTimeout(() => known.redraw(), (saved.get(key) ?? 0) - Date.now());
/** Whether field `key` was written since the page loaded. */
export const written = (key: string) => saved.has(key);
/** A field's write went through: its caption says Saved for 2 s (audit F4.5), across the reload; not one held back. */
export const wrote = (key: string) => {
  const all = (at: Step[], file: string) => `${file}:${JSON.stringify(at).slice(0, -1)},`;
  const isIn = (h: Held) => `${key.slice(0, -1)},`.startsWith(all(top(h), h.file));
  if (!holding.some((h) => !h.lost && isIn(h))) (saved.set(key, Date.now() + 2000), fade(key));
  known.redraw();
};
/** Where the caret was in a box come back to, over a reload too (back.ts). */
export const caretIn = { at: (_box?: string): readonly [number, number] | undefined => undefined };
/** As a box is drawn: its caret where it was, or after its words, where a browser puts it before them. */
const start = (box: Partial<HTMLTextAreaElement>) => {
  const end = box.value?.length;
  if (end) box.setSelectionRange?.(...(caretIn.at(box.dataset?.box) ?? [end, end]));
};
/** A typed field's focus: the field that had it when the page hid takes it again on the reload. `marks`: `one`, its words
 * are one line; `first`, it has none yet (onward.tsx). */
export const focusing = (
  key: string,
  onBlur: () => void,
  marks: { one?: string; first?: string } = {},
) => ({
  ...CARET,
  autoFocus: focused === key && !ahead() && !finding(), // `ahead`: that one goes over once nothing is written (ahead.ts)
  dataSet: { box: key, ...marks }, // onward.tsx finds it by it
  ref: redrawn(start),
  onFocus: () => void (focused = key),
  onBlur: () => (uncursor(key), onBlur()),
});
/** The cursor in the box of `file`, just made, that its page opens with, once it is drawn: its name's or field `at`, a rule's words, shown by its step `at`. */
export const nameFirst = (file: string, at: number | string | Step[] = 0, spot = '') => {
  const rule = /\breactions\//.test(file);
  const path = typeof at === 'object' ? at : rule ? ['steps', at, 'text'] : [at || 'name'];
  focused = id({ file } as At, path);
  opened.add(focused); // its row, where the page shows it as words to press
  focused += spot;
};
/** The field with the cursor, and field `from`'s words and cursor taken to `to`, whose place or words changed. */
export const cursor = () => focused;
/** The author has left field `key`: the page puts the cursor there no more. */
export const uncursor = (key: string) => void (focused === key && (focused = undefined));
export function rekey(from: string, to: string) {
  const t = drafts.get(from);
  has.delete(to);
  if (t !== undefined) (drafts.delete(from), drafts.set(to, t), has.set(to, t)); // drawn anew, with it
  const o = over.get(from);
  if (o !== undefined) (over.delete(from), over.set(to, o));
  base.delete(to); // and over the words of now
  if (focused === from) focused = to;
  for (const s of sending) if (s.key === from) s.key = to;
}
/** What is typed and open in the rows of `file` that moved goes with each, from its first place to its second, all at
 * once (held.ts `settle`). */
export function follow(file: string, moved: [Step[], Step[]][]) {
  const key = (p: Step[]) => `${file}:${JSON.stringify(p).slice(0, -1)}`;
  const to = (k: string): string => {
    if (k.startsWith('tray ')) return `tray ${to(k.slice(5))}`; // its pencil (tray.ts)
    const [a, b] = moved.map((m) => m.map(key)).find(([a]) => k.startsWith(a!) && /[,\]]/.test(k[a!.length] ?? '')) ?? []; // prettier-ignore
    return a === undefined ? k : b + k.slice(a.length);
  };
  const open = [...opened];
  for (const m of [drafts, over, base, has]) {
    const were = [...m];
    (m.clear(), were.forEach(([k, v]) => m.set(to(k), v)));
  }
  (opened.clear(), open.forEach((k) => opened.add(to(k))));
  focused &&= to(focused);
}
const drawn = new Map<string, string>();
const remade = new Map<string, number>(); // how often each box was made anew, as one keeps what is in it
export const remake = (box: string) => void remade.set(box, (remade.get(box) ?? 0) + 1); // mutate-skip: only that the number differs matters
/** The cursor in the box of a new step's words, `path`, once it is drawn: till then the box there is of the step it goes before. */
export const nameStep = (file: string, path: Step[], spot?: string) => {
  nameFirst(file, path, spot);
  drawn.delete(focused!); // a new box, not the one there
  mine(focused!, base.get(focused!) ?? '', '~', id({ file } as At, path)); // no one else changed either's words
};
/** Field `key`'s words discarded (checks.tsx, theirs.tsx): its boxes are made anew, as those drawn keep what is typed in them. */
export const discardField = (key: string) => {
  drafts.delete(key);
  for (const b of others('', key)) (base.delete(b), has.delete(b), remake(b));
};
const before = new Map<string, string>(); // a field's words before its own write, till the page has the new ones
const landed = new Map<string, [was: string, now: string]>(); // each box's last own write
/** `box`'s own write of `now` over `was`, field `key`'s, went through: what is typed next in it is typed over that. */
export const mine = (box: string, was: string, now: string, key = box) => {
  before.set(key, was);
  landed.set(box, [was, now]);
  const its = has.get(box);
  for (const b of [box, ...others(box, key).filter((b) => has.get(b) === its)]) base.set(b, now);
  const on = its === drafts.get(key) || (its !== undefined && its === from.get(key));
  if (on && over.get(key) === was) over.set(key, now); // typed on since, in it or in one that had the same
  for (const s of sending) if (s.key === key && s.was === was) s.was = now; // left since, and waiting
};
/** Whether field `key`'s draft was typed over words other than `shown`, the file's now; not while its own write is still to be drawn. */
export const elsewhere = (key: string, shown: string) =>
  over.has(key) && over.get(key) !== shown && before.get(key) !== shown;
/** The words `box` of typed field `key` was made for: `shown`, but not while it has the cursor (a new box would lose it) or may
 * be about to get it. A draft typed in another box of the field is put in it, the cursor there or not: the next letter goes
 * after that. */
export const still = (box: string, shown: string, key = box) => {
  if (!has.has(box) && drafts.get(key) === shown) drafts.delete(key); // written as the page went (`sends`)
  const t = drafts.get(key);
  const other = t === undefined ? stale.has(box) : has.get(box) !== t;
  const held = moving() && (other || (drawn.get(box) ?? shown) !== shown);
  const free = !held && focused !== box;
  if (before.get(key) !== shown) before.delete(key);
  if (!base.has(box) || (free && !before.has(key))) base.set(box, shown);
  if (t === undefined) over.delete(key);
  else if (!over.has(key)) over.set(key, base.get(box)!);
  if (held) setTimeout(() => known.redraw());
  else if (other) (stale.delete(box), t !== undefined && has.set(box, t), remake(box));
  if (free) {
    if (t === undefined && (drawn.get(box) ?? shown) !== shown) has.delete(box); // made anew below
    drawn.set(box, shown);
  }
  return `${remade.get(box) ?? 0} ${drawn.get(box) ?? shown}`;
};
/** A refused write's text, kept and said for the next try unless newer typing replaced it (a late refusal). It was typed in
 * `box` over `was`: the page may have read another's words before the answer (theirs.tsx asks). Its own write over `was`,
 * gone through meanwhile, is not another's. */
export const keep = (key: string, v: string, box = key, was?: string) => {
  if (newer(key)) return;
  (drafts.set(key, v), tried.set(key, v));
  const [from, now] = landed.get(box) ?? [];
  if (was !== undefined) over.set(key, was === from ? now! : was);
  known.redraw();
};
const tried = new Map<string, string>(); // the refused text kept, until a write of the same field goes through
const newer = (key: string) => drafts.has(key) && drafts.get(key) !== tried.get(key); // than what is being written
const settled = (key: string) => void (newer(key) || drafts.delete(key), tried.delete(key)); // a later one waited, and was written
type Sent = { key: string; v: string; was: string };
/** Each field's words being written: `v` over `was`, and its `key` by now. */
export const sending = new Set<Sent>();
/** `ran` writes `s`: a page gone before the answer keeps it as the field's draft, as the write may go with it (loka-kl6f7). */
export const sends = (ran: Promise<boolean> | undefined, s: Sent) => {
  if (ran) sending.add(s);
  void ran?.finally(() => sending.delete(s));
  return ran; // not the later one: what comes of the write is done before the next press
};
export const id = (at: At, path: Step[]) => `${at.file}:${JSON.stringify(path)}`;
/** The field a Checks refusal row points at (checks.tsx): outlined, and scrolled to once (form.tsx). */
export const aim: { key: string; due: boolean } = { key: '', due: false };
export function aimAt(file: string, path: Step[]) {
  for (const k of [...opened]) if (/^(say|tray) /.test(k)) opened.delete(k); // one tray is open at a time, and it is this one's
  for (let i = 0; i <= path.length; i++)
    for (const fold of [[], ['#']]) opened.add(id({ file } as At, [...path.slice(0, i), ...fold])); // its row and folds open, an hour's too (schedule.tsx)
  Object.assign(aim, { key: id({ file } as At, path), due: true });
}
export const unaim = (key: string) =>
  key === aim.key && Object.assign(aim, { key: '', due: false }); // written, or no longer refused (checks.tsx)
export const toggle = (key: string) => (
  opened.has(key) ? opened.delete(key) : opened.add(key),
  known.redraw()
);
/** Resolves whether the write went through (roomedit `run`, which says `busy` when another gesture
 * writes); undefined when it only reveals. */
export const set = (
  at: At,
  path: Step[],
  value: unknown,
  busy = '',
): Promise<boolean> | undefined =>
  value === undefined
    ? void (reveal(id(at, path), true), known.redraw())
    : send(
        at,
        ops(path, value),
        () => (reveal(id(at, path), false), unaim(id(at, path)), settled(id(at, path))),
        busy,
      );
/** `o` with the ops it brings along (`At.pair`). */
export const own = (at: At, o: Ops) => at.pair?.(o) ?? o;
/** The field at `path` as the sheet labels it, for the Undo chip: a list's one element by its list, a part of a
 * sentence by the sentence. */
export const fieldName = (at: Pick<At, 'entry' | 'kind'>, path: Step[]) => {
  const all = path.slice(at.entry ?? 0, path.findLastIndex((s) => typeof s === 'string') + 1);
  const own = all.slice(0, all.findIndex((s) => Object.hasOwn(HEADED, s)) + 1 || undefined);
  const last = String(own.at(-1));
  const rule = at.kind === 'reactions' && own.length === 1 ? RULE[last] : undefined;
  return own.length
    ? unmarked(known.caption(at.kind, own) ?? HEADED[last] ?? rule ?? caption(own))
    : undefined;
};
/** One `/change` of `o` to the file, unless the gate refuses it: then the refusal shows, nothing sent.
 * Its Undo chip names the field written. */
export const send = (at: At, o: Ops, then = () => {}, busy = '') => {
  const what = at.undo ?? (o[0] && fieldName(at, o[0].path));
  return run(async () => (await sent(at, o)) ?? then(), busy, what);
};
/** What `send` writes, within a gesture already running: the gate's refusal, else nothing. */
export const sent = async (
  at: At,
  o: Ops,
  told = (_: Write[]) => {}, // the writes as sent
): Promise<string | undefined> => {
  const all = own(at, o);
  const no = at.gate?.(all);
  if (no !== undefined) return no;
  await deliver(at, all, async (w) => (await ed.change(...w), told(w)));
  return undefined;
};
/** Sends by `go` the writes of `all`, with what was held; held too while it lacks something (held.ts). */
async function deliver(at: At, all: Ops, go: (w: Write[]) => Promise<unknown>) {
  const held = [...holding];
  const back = (e: unknown) => (holding.splice(0, holding.length, ...held), Promise.reject(e)); // refused: held still
  const writes = at.sends ? at.sends(all) : ([[at.file, at.was, all]] as Write[]);
  if (!writes.length) known.redraw();
  const now = writes.map(([f, was, o]): Write => [
    f,
    f === at.file && was ? latest(f, at.was, o, typed()) : was, // `at.was`: a caller may have read it again (cutpages.tsx)
    o,
  ]);
  await go(now).catch(back);
}
/** New `kind` for the field at `path` of `doc`: the thing, shaped as the field takes it (fits.ts), then the field naming it. */
export const makes = (at: At, path: Step[], kind: Kind, doc?: unknown, named?: string) =>
  run(
    async () => {
      const nodes = known.nodes;
      const keys = held()
        .filter((t) => t.dir === kind.dir)
        .map((t) => t.key);
      const then: Naming[3] = async (key, file, change) => {
        const its = inside(at, path, doc);
        const inFile = file.endsWith(`/${key}.json`) ? [] : [kind.dir, key];
        const shape = Object.entries(fitted(its.path, kind.node, its.doc, its.file));
        const set = shape.map(([f, value]) => ({ path: [...inFile, f], value }));
        await change([[file, null, set]]);
        await deliver(at, own(at, ops(path, key)), change);
      };
      await ed.naming(kind.dir, nodes, keys, then, named);
      drafts.delete(id(at, path)); // the name typed there is written
    },
    '',
    fieldName(at, path),
  );
/** A write at `path`; at the root (a picked branch, a whole list) one op per top-level field. */
export const ops = (path: Step[], value: unknown) =>
  path.length
    ? [{ path, value }]
    : Array.isArray(value)
      ? value.map((v, i) => ({ path: [i], value: v }))
      : Object.entries(value as Obj).map(([k, v]) => ({ path: [k], value: v }));
export const drop = (at: At, path: Step[], value: unknown) =>
  value === undefined // only revealed: nothing on disk to delete
    ? (reveal(id(at, path), false), known.redraw())
    : send(at, [{ path, delete: true }]);
/** How a rule runs, for its sentences: all of it later, or some of it. */
export const runs = (kind: string, doc: Obj) => {
  const late = kind === 'reactions' && Object.hasOwn(doc, 'after');
  const steps = Array.isArray(doc.steps) ? (doc.steps as (Obj | null)[]) : [];
  return { late, waits: late || (kind === 'reactions' && steps.some((s) => s?.op === 'wait')) };
};
/** A root field's block: its name, Remove when it may go, and its value (form.tsx `block`). */
export type Block = (
  at: At,
  path: Step[],
  node: Obj | undefined,
  value: unknown,
  removable: boolean,
) => ReactNode;
const SAME = /^The words for its ((display )?name|title|(short )?description)\.$/; // says no more than the field's name
/** Written for whoever reads the schema: its marks, its keys, what the engine does. */
const TECHNICAL =
  /[`{}[\]_@§]|\d to \d+ of|\b(keys?|cartridge|entity|authored|policy|time units?|clock units?|canonical|conserved|artifact|escrow|integer|schema|alias|null|iff|target|definition|instance|actor|engine|mv|id)\b|\w\.[a-z]/i;
/** A field's schema description, when it adds to its name in an author's words: beside its `$ref`, else its definition's. */
export function about(at: At, node: Obj | undefined) {
  if (!at.notes) return undefined;
  const d = node?.description ?? resolve(node, at.defs, at.seen)?.[0].description;
  return typeof d === 'string' && !SAME.test(d) && !TECHNICAL.test(d) ? d : undefined;
}
