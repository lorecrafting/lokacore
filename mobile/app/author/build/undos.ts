// The writes Undo goes back through: the strip's chip names the last (Build.tsx), and those before it are kept for when
// that one is taken back (final review F24). In storage, as a write's compile reloads the page.
import { stores } from './build.ts';
import type { Wrote } from './field.tsx';
import type { api } from './page.ts';

const KEPT = 'loka-build-undo';
const LEVELS = 30; // mutate-skip: how far back Undo goes, uncalibrated
export type Gesture = { ids: number[]; what: string }; // a sheet's gesture: its journal ids, oldest first, and its name
export type Done = Wrote | Gesture;
const idsOf = (d: Done) => ('ids' in d ? d.ids : [d.id]);
let past: Done[] = []; // oldest first
type Move = { from: string; to: string };
/** Each Move to area by its journal id, and each Undo of one: taken back, the thing is only elsewhere (newborn.ts `undone`).
 * ponytail: none is ever dropped, some 100 bytes each. */
export const moves = new Map<number, Move>();
/** The moves another tab stored stay. */
const store = (w?: Done) =>
  stores(
    KEPT,
    JSON.stringify({ w, past, moves: [...new Map([...(kept().moves ?? []), ...moves])] }),
  );
const kept = (): { w?: Done; past?: Done[]; moves?: [number, Move][] } => {
  try {
    return JSON.parse(localStorage.getItem(KEPT) ?? 'null') ?? {};
  } catch {
    return {}; // a damaged entry: no chip
  }
};
/** Write `id` was a move: known after a reload too, whatever chip is up. */
export const moved = (id: number, m: Move) => (moves.set(id, m), store(kept().w));

/** `w` is the last write now; a gesture is told of again with each of its writes. */
export function keepLast(w: Done) {
  past = past.filter((p) => idsOf(p)[0] !== idsOf(w)[0]);
  store(w);
}
/** The last write's chip is put away: `w`, if one showed, stands behind what comes next. */
export function setBehind(w?: Done) {
  if (w) past = [...past, w].slice(-LEVELS);
  store();
}
/** Build is left: none is kept, a hidden one included (loka-hcnlh.167). */
export function forgetAll() {
  if (!localStorage.getItem(KEPT)) return;
  past = [];
  store();
}
type Row = { id: number; by: string; of?: number };
/** The ids of Build's own writes that no undo has taken back, newest first. */
export function standing(rows: Row[]) {
  const back = new Set<number>(); // an undo taken back itself takes nothing back
  return rows.flatMap(({ id, by, of }) => {
    if (by !== 'editor' || back.has(id)) return [];
    if (of === undefined) return [id];
    back.add(of);
    return [];
  });
}
/** Whether the author server's journal still has `ids` as its newest standing writes (ids never repeat across restarts,
 * write.ts), so a kept chip names nothing else; undefined when it cannot be read (no journal, not a list, the call cut). */
export const journaled = (ask: typeof api, ids: number[]) =>
  ask('/journal')
    .then(([s, rows]) => {
      if (s !== 200) return undefined;
      const mine = standing(rows);
      return ids.every((id) => mine.includes(id)) && ids.includes(mine[0]!);
    })
    .catch(() => undefined);
/** The answer of a /new that was `cut`: it may have landed all the same, and pressed again would make a second thing. The
 * journal's newest row says so. */
export async function landed(ask: typeof api, sent: { kind: string; name: string }, cut: unknown) {
  const [, rows] = await ask('/journal').catch(() => [0, null]);
  if (rows?.[0]?.what !== `new ${sent.kind} ${sent.name}`) throw cut;
  return [200, rows[0]] as [number, any];
}
/** The last write a reload kept, while `journaled` still holds it; those before it are kept either way. */
export async function restored(ask: typeof api) {
  const { w, past: before = [], moves: were = [] } = kept();
  past = before;
  for (const [id, m] of were) moves.set(id, m);
  return w && (await journaled(ask, idsOf(w))) ? w : undefined;
}
/** `w` was taken back: the write before it that still stands. */
export async function before(ask: typeof api, w: Done): Promise<Done | undefined> {
  const [status, rows] = await ask('/journal').catch(() => [0, []] as [number, Row[]]);
  if (status !== 200) return;
  const live = new Set(standing(rows));
  past = past.filter((p) => p !== w && idsOf(p).every((id) => live.has(id)));
  return past.at(-1);
}
