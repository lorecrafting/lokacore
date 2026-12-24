// `node kernel/ts/play/fight.ts <artifact> [--seeds N] [--rounds R] [--wield item] [--target npc] [--share i/n] [--plain]` (docs/system/cartridge.md#fight-matrix-and-encounter-rating-balance-tool-7):
// fights every armed NPC and every population plan at each level and build over many seeds with
// the real round code, and prints each cell's outcomes and each target's rating as one canonical
// JSON document. A report for authors, not a check.
import { readFileSync } from 'node:fs';
import { type FightsReport } from './numbers.ts';
import type { EntityId, PopulationPlan } from '../src/contracts.gen.ts';
import { decode, encode, type Json } from '../src/foundation/canonical.ts';
import { id } from '../src/foundation/id_source.ts';
import { INSTALLED, loadCartridge, newWorld, type Cartridge, type World } from '../src/index.ts';
import { units } from '../src/mechanics/calendar.ts';
import { living } from '../src/mechanics/death/shared.ts';
import { refString } from '../src/runtime/decision.ts';
import { gen } from '../test/sim.ts';
import { median } from './flows.ts';
import { fight, type Find, type Matrix, type Outcome, type Row } from './one_fight.ts';

type Cell = ReturnType<typeof cell>;

const byKey = ([a]: [string, unknown], [b]: [string, unknown]) => (a < b ? -1 : 1);

type Options = {
  seeds?: number;
  rounds?: number;
  wield?: string;
  target?: string;
  plain?: boolean;
  share?: [i: number, of: number];
};
/** The fight matrix and ratings (cartridge.md "Fight matrix and encounter rating"); `target`, an NPC's key: its fights
 * alone, and those of the plans that make it. `share`: every `of`-th target from the `i`-th, to run them side by side. */
export function fights(c: Cartridge, opts: Options = {}): FightsReport & { cartridge: string } {
  const { seeds = 32, rounds = 100, wield, target: only, plain = false } = opts;
  const [i, of] = opts.share ?? [0, 1];
  const alone = withoutAllies(c);
  const worlds = Array.from({ length: seeds }, (_, s) => genesis(alone, s + 1));
  const builds = ['none', ...Object.keys(c.attributes ?? {}).sort()];
  const m = { c, worlds, rounds, builds, wield, plain };
  const w0 = worlds[0]!;
  type Foe = [name: string, find: Find, plan?: PopulationPlan];
  const npcs = Object.entries(w0.entityIds)
    .filter(([, e]) => w0.entities[e]?.kind === 'npc' && !!w0.entities[e].attack && living(w0, e))
    .filter(([ref]) => !only || ref.endsWith(`:npc/${only}`))
    .sort(byKey)
    .map(([ref]): Foe => [ref, (w) => w.entityIds[ref] as EntityId]); // ids differ per seed
  const plans = Object.entries(c.populations ?? {})
    .filter(([, plan]) => !only || plan.npc.key === only)
    .sort(byKey)
    .map(([ref, plan]): Foe => [ref, (w) => member(w, ref), plan]);
  const targets = [...npcs, ...plans]
    .filter((_, at) => at % of === i)
    .map((foe) => target(m, ...foe));
  return { cartridge: `${c.manifest.id}@${c.manifest.version}`, seeds, rounds, targets };
}

// One target's cells, level by level, then build by build, and its rating.
function target(m: Matrix, name: string, find: Find, plan?: PopulationPlan) {
  const spec = m.c.world?.levelling;
  const cells = [];
  for (let l = 1; l <= (spec ? spec.thresholds.length + 1 : 1); l++)
    for (const build of m.builds) {
      const outs = [];
      for (let s = 0; s < m.worlds.length && outs.at(-1)?.end !== 'refused'; s++)
        outs.push(fight(m, s, find, row(m.c, l, build), plan));
      cells.push(cell(l, build, outs, !!plan));
    }
  return { target: name, rating: rating(m.c, cells, plan), cells };
}

// The levelling row of `build` at level `l`: every point on that one attribute.
function row(c: Cartridge, l: number, build: string): Row | undefined {
  const spec = c.world?.levelling;
  if (!spec) return undefined;
  const points = spec.points_per_level * (l - 1);
  return {
    experience: l > 1 ? spec.thresholds[l - 2]! : 0,
    allocated: build !== 'none' && points ? { [build]: points } : {},
  };
}

// The first cell in level, then build order with win_pct at least 50.00 names the level and build.
function rating(c: Cartridge, cells: Cell[], plan?: PopulationPlan) {
  const first = cells.find((x) => 'win_pct' in x && Number(x.win_pct) >= 50);
  const one = cells[0]!;
  return {
    first_win_level: first?.level ?? null,
    first_win_build: first?.build ?? null,
    death_pct_level_1: 'death_pct' in one ? one.death_pct : null,
    ...(plan && {
      chance: plan.chance ?? null,
      opportunities_per_day: (units(c).day / plan.wander_interval).toFixed(2),
    }),
  };
}

// The tool's pinned limit: the player fights alone, so no listed ally takes a turn.
function withoutAllies(c: Cartridge): Cartridge {
  if (!c.world?.combat?.allies) return c;
  const { allies: _, ...combat } = c.world.combat;
  return { ...c, world: { ...c.world, combat } };
}

// A new world for the seed, its RNG drawn as flows.ts draws it.
function genesis(c: Cartridge, seed: number) {
  const g = gen(seed);
  const rng = [g.draw(), g.draw(), g.draw(), (g.draw() | 1) >>> 0];
  return newWorld(c, id('loka-fights', String(seed), 0) as World['context'], rng);
}

// A plan's lowest-EntityId living member.
const member = (w: World, plan: string) =>
  Object.entries(w.state.population_slots ?? {})
    .flatMap(([k, slot]) =>
      refString((decode(k) as { plan: never }).plan) === plan &&
      slot.member_id &&
      living(w, slot.member_id)
        ? [slot.member_id]
        : [],
    )
    .sort()[0] as EntityId | undefined;

function cell(level: number, build: string, outs: Outcome[], plan: boolean) {
  const refused = outs.find((o) => o.end === 'refused');
  if (refused) return { level, build, refused: refused.code };
  const count = (end: Outcome['end']) => outs.filter((o) => o.end === end).length;
  const won = outs.flatMap((o) => (o.end === 'win' ? [o] : []));
  const [n, wins, deaths] = [outs.length, count('win'), count('death')];
  return {
    level,
    build,
    n,
    wins,
    deaths,
    timeouts: count('timeout'),
    fleds: count('fled'),
    ...(plan && { unborn: count('unborn') }),
    win_pct: pct(wins, n),
    death_pct: pct(deaths, n),
    fled_pct: pct(count('fled'), n),
    ...(won.length && {
      rounds: spread(won.map((o) => o.rounds)),
      hp_left: spread(won.map((o) => o.hp)),
    }),
  };
}

/** `k` of `n` as a percent with two places, a decimal string as flows.ts's rates. */
export const pct = (k: number, n: number) => ((k * 100) / n).toFixed(2);
const spread = (xs: number[]) => ({
  min: Math.min(...xs),
  median: median([...xs]),
  max: Math.max(...xs),
});

if (import.meta.main) {
  const [file, ...rest] = process.argv.slice(2);
  const flag = (name: string, fallback: number) => {
    const i = rest.indexOf(name);
    return i < 0 ? fallback : Number(rest[i + 1]);
  };
  const [seeds, rounds] = [flag('--seeds', 32), flag('--rounds', 100)];
  const word = (name: string) => (rest.includes(name) ? rest[rest.indexOf(name) + 1] : undefined);
  const [weapon, npc] = [word('--wield'), word('--target')];
  // `--wield` with no value is a mistyped flag, not "this weapon changes nothing": both would print
  // the bare report, so the author could not tell them apart (review 759 #3). `--seeds` refutes an
  // empty value the same way.
  for (const [name, value, needs] of [
    ['--wield', weapon, 'an item'],
    ['--target', npc, 'an NPC'],
  ])
    if (rest.includes(name!) && !value?.trim()) {
      console.error(
        `usage: node kernel/ts/play/fight.ts <artifact> [${name} key] needs ${needs} key`,
      );
      process.exit(2);
    }
  const share = (rest.includes('--share') ? (word('--share') ?? '') : '0/1')
    .split('/')
    .map(Number) as [number, number];
  const shared =
    share.length === 2 && share.every(Number.isInteger) && share[0] >= 0 && share[0] < share[1];
  if (!file || !shared || ![seeds, rounds].every((x) => Number.isInteger(x) && x > 0)) {
    console.error(
      'usage: node kernel/ts/play/fight.ts <artifact> [--seeds N] [--rounds R] [--wield item] [--target npc] [--share i/n] [--plain]',
    );
    process.exit(2);
  }
  const loaded = loadCartridge(readFileSync(file), INSTALLED);
  if (!loaded.ok) {
    console.error(JSON.stringify(loaded.diagnostic));
    process.exit(1);
  }
  console.log(
    encode(
      fights(loaded.cartridge as Cartridge, {
        ...{ seeds, rounds, share, plain: rest.includes('--plain') },
        ...(weapon && { wield: weapon }),
        ...(npc && { target: npc }),
      }) as unknown as Json,
    ),
  );
}
