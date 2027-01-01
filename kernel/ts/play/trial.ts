// A write that may stop the world, tried on a copy before it is made (docs/system/cartridge.md#author-preview):
// a fact, pool or attribute taken out, or whose a fact is turned (the player's or the world's,
// one for each thing or pair). The compile and the loader say whether it stands, never what the last good compile named.
// A door asks its copy two things more: what uses the way, and on which side of a lock its key belongs.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { OPPOSITE, reach } from '../src/content/cartridge_barriers.ts';
import type { Obj } from '../src/content/cartridge_refs.ts';
import type { DefinitionRef } from '../src/contracts.gen.ts';
import { INSTALLED, loadCartridge } from '../src/index.ts';
import { refString } from '../src/runtime/decision.ts';
import { compiler } from './compile_run.ts';
import { type Bytes, placed, refuse } from './guard.ts';
import { dirOf } from './index.ts';

type Files = Map<string, Bytes>;
const WHOSE = ['scopes', 'per_subject', 'npc_pair'];

/** The key of the row of `<section>.json` that `now` takes out, or of the fact it turns another's. */
export const risked = (section: string, was: any, now: any) =>
  Object.entries<any>(Object(was?.[section])).find(([key, row]) => {
    const kept = Object(now[section])[key];
    const turned = () => WHOSE.some((f) => !isDeepStrictEqual(row?.[f], kept[f]));
    return !kept || (section === 'facts' && turned());
  })?.[0];

/** The source file of the thing at the loader's `path` (`.cartridge.npcs["c@1:npc/warden"].…`), or its folder and key;
 * none for a fact, refused as it is itself. */
function thingAt(path: string, source: Files) {
  const [, section, key] = /^\.cartridge\.(\w+)\["[^"]*\/(\w+)"\]/.exec(path) ?? [];
  if (!section || section === 'facts') return [];
  const own = (rel: string) => {
    const at = placed(rel);
    return at?.key === key && at.dir === dirOf(section);
  };
  return [[...source.keys()].find(own) ?? `${dirOf(section)}/${key}`];
}
/** What `run` makes of a copy of `source` in the system's temporary folder, which goes with it. */
export async function onCopy<T>(source: Files, run: (copy: string, dir: string) => Promise<T>) {
  const dir = mkdtempSync(join(tmpdir(), 'loka-trial-'));
  try {
    for (const [rel, bytes] of source) {
      const path = join(dir, 'source', rel);
      mkdirSync(dirname(path), { recursive: true });
      if (bytes !== null) writeFileSync(path, bytes);
    }
    return await run(join(dir, 'source'), dir);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
type Built = { cartridge: Obj } | { faults: string[] };
/** `source` compiled: its cartridge, or what the errors are in, none when they name none. */
const built = (source: Files) =>
  onCopy(source, async (copy, dir): Promise<Built> => {
    const artifact = join(dir, 'artifact.json');
    const run = await compiler(copy, false)(artifact);
    if (run.status === 0) {
      const loaded = loadCartridge(readFileSync(artifact), INSTALLED);
      return loaded.ok
        ? { cartridge: loaded.cartridge as unknown as Obj }
        : { faults: thingAt(loaded.diagnostic.path, source) };
    }
    const said = join(dir, 'diagnostics.json');
    const all: { severity: string; rel?: string | null }[] = existsSync(said)
      ? JSON.parse(readFileSync(said, 'utf8'))
      : [];
    return { faults: all.flatMap((d) => (d.severity === 'error' && d.rel ? [d.rel] : [])) };
  });
/** What the errors of a compile of `source` are in; undefined when the world runs. */
const faults = async (source: Files) => {
  const made = await built(source);
  return 'faults' in made ? made.faults : undefined;
};
/** Refuses `after` for source file `file` when it would stop a world that runs, naming what needs `key`; one that does not
 * run now takes any write. False when the source changed meanwhile, so the answer is an old one: ask again. */
export async function tried(snapshot: () => Files, file: string, after: string, key: string) {
  const source = snapshot();
  const left = await faults(new Map(source).set(file, after));
  const stops = left && !(await faults(source));
  if (!isDeepStrictEqual(source, snapshot())) return false;
  if (!stops) return true;
  const named = left.filter((f) => f !== file);
  if (!named.length) refuse(400, 'Something still needs it.');
  return refuse(400, `${key} is still named by ${named.join(', ')}: change those first`);
}

/** What a door on `room`'s exit `dir` asks first. `room`: of the two it parts, the one the player reaches without passing
 * it, by the compiler's own rule (barriers.ex `reach`), where a lock's key goes; `room` when both are, or neither (no lock
 * there is then refused). `used`: what walks or dives this way, which the compiler then lets no door on (population.ex,
 * water.ex). Nothing in a world that does not run: its last good compile may tell of ways and spawns since changed. */
export async function side(source: Files, room: string, dir: string) {
  const made = await built(source);
  if (!('cartridge' in made)) return {};
  const c = made.cartridge;
  const near = Object.keys(c.rooms).find((r) => r.endsWith(`/${room}`)) ?? '';
  const to = c.rooms[near]?.exits[dir]?.to;
  if (!to) return {};
  const far = refString(to);
  const { [OPPOSITE[dir]]: _, ...exits } = c.rooms[far].exits; // only the way back could lead round the door to `near`
  const { rooms } = reach({ ...c, rooms: { ...c.rooms, [far]: { ...c.rooms[far], exits } } });
  const home = !rooms.has(near) && rooms.has(far) ? to.key : room;
  return { room: home, used: usedBy(c, [near, far]) };
}
function usedBy(c: Obj, pair: string[]) {
  const both = (way?: DefinitionRef[]) => {
    const [i, j] = pair.map((ref) => (way ?? []).findIndex((r) => refString(r) === ref));
    return i >= 0 && j >= 0 && Math.abs(i - j) === 1;
  };
  const spawn = Object.values<Obj>(c.populations ?? {}).find(
    (p) => both(p.area) || both(p.scavenge?.corridor),
  );
  if (spawn) return `The spawn ${spawn.key.replaceAll('_', ' ')}`;
  const dives: Obj[] = c.world?.water?.routes ?? [];
  return dives.some((r) => both([r.surface, r.bottom])) ? "A dive in the world's water" : undefined;
}
