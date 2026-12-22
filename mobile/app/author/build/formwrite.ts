// The generic form's state and writes (form.tsx draws): the file at its read hash, the blocks open,
// each typed draft, and each gesture's `/change` ops (mapedit.ts `change`).
import type { ReactNode } from 'react';
import type { Blocked } from '../../../../kernel/ts/play/allowed.ts';
import { resolve, type Defs, type Shape } from '../../../../kernel/ts/play/generic.ts';
import { reveal } from './reveal.ts';
import { known } from './room.tsx';
import { ed, run } from './roomedit.tsx';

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
  pair?: (ops: Ops) => Ops; // a write with the ops it brings along (generic.tsx: an action's check and failure)
  kind?: string; // the file's dir, which the Rules block offers branches by (rules.tsx)
  pick?: (path: Step[], value: unknown) => string[] | undefined; // a reference field's keys (world.tsx)
  long?: (at: At, path: Step[], value: unknown, s: Shape) => ReactNode; // a long-list field, drawn whole (world.tsx); undefined: typed
  fresh?: (path: Step[], key: string) => unknown; // a map's new entry, when not its least value (world.tsx)
  keyed?: true; // drawing a map entry's value: a list there is named by no field (form.tsx field)
  hide?: string[]; // fields drawn elsewhere, by id: a picked branch's tag (rules.tsx), a step's words (cutscene.tsx)
};
// Web reloads the page on each compiled write (App.tsx): what the form held comes back from
// sessionStorage, saved as the page hides (loka-hcnlh.102 F19); native neither reloads nor saves.
const FORM = 'loka-build-form';
const was = JSON.parse(globalThis.sessionStorage?.getItem(FORM) ?? '{}');
export const opened = new Set<string>(was.opened); // the folded blocks and Add… menus open, by file and path
export const drafts = new Map<string, string>(was.drafts); // each typed field, as typed
let focused: string | undefined = was.focused; // the typed field with the cursor, by file and path
const saved = new Map<string, number>(was.saved); // each field written lately, by file and path: until when
/** `key`'s caption says Saved: written less than 2 s ago (audit F4.5). */
export const isSaved = (key: string) => (saved.get(key) ?? 0) > Date.now();
globalThis.addEventListener?.('pagehide', () =>
  globalThis.sessionStorage?.setItem(
    FORM,
    JSON.stringify({
      opened: [...opened],
      drafts: [...drafts],
      focused,
      saved: [...saved].filter(([k]) => isSaved(k)),
      ...(aim.due && { aim }), // a new shop's sheet scrolls to it once the reload draws it
    }),
  ),
);
const fade = (key: string) => setTimeout(() => known.redraw(), (saved.get(key) ?? 0) - Date.now());
[...saved.keys()].forEach(fade); // a write's reload: the rest of its 2 s
/** A field's write went through: its caption says Saved for 2 s (audit F4.5), across the reload. */
export const wrote = (key: string) => (
  saved.set(key, Date.now() + 2000),
  fade(key),
  known.redraw()
);
/** A typed field's focus: the field that had it when the page hid takes it again on the reload. */
export const focusing = (key: string, onBlur: () => void) => ({
  autoFocus: focused === key,
  onFocus: () => void (focused = key),
  onBlur: () => (focused === key && (focused = undefined), onBlur()),
});
/** A refused write's text, kept for the next try unless newer typing replaced it (a late refusal). */
export const keep = (key: string, v: string) => drafts.has(key) || void drafts.set(key, v);
export const id = (at: At, path: Step[]) => `${at.file}:${JSON.stringify(path)}`;
/** The field a Checks refusal row points at (checks.tsx): outlined, and scrolled to once (form.tsx). */
export const aim: { key: string; due: boolean } = was.aim ?? { key: '', due: false };
export function aimAt(file: string, path: Step[]) {
  path.forEach((_, i) => opened.add(id({ file } as At, path.slice(0, i)))); // its folds open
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
    : send(at, ops(path, value), () => (reveal(id(at, path), false), unaim(id(at, path))), busy);
/** `o` with the ops it brings along (`At.pair`). */
export const own = (at: At, o: Ops) => at.pair?.(o) ?? o;
/** One `/change` of `o` to the file, unless the gate refuses it: then the refusal shows, nothing sent.
 * Its Undo chip names the field written (its path's last name), as the sheet shows it. */
export const send = (at: At, o: Ops, then = () => {}, busy = '') => {
  const w = own(at, o);
  const what = o[0]?.path.findLast((s): s is string => typeof s === 'string');
  return run(async () => at.gate?.(w) ?? ed.change([at.file, at.was, w]).then(then), busy, what);
};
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
/** A root field's block: its name, Remove when it may go, and its value (form.tsx `block`). */
export type Block = (
  at: At,
  path: Step[],
  node: Obj | undefined,
  value: unknown,
  removable: boolean,
) => ReactNode;
/** A field's schema description: beside its `$ref`, else on the definition it names (an Alias item). */
export function about(at: At, node: Obj | undefined) {
  const d = node?.description ?? resolve(node, at.defs, at.seen)?.[0].description;
  return typeof d === 'string' ? d : undefined;
}
