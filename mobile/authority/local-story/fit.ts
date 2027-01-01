// An older save in a release with other rules or another engine (docs/system/save.md, When the rules changed).
import type {
  DefinitionRef,
  EntityId,
  FuelRow,
  LiquidRow,
  WorldContextId,
} from '../../../kernel/ts/src/contracts.gen.ts';
import { rulesHash } from '../../../kernel/ts/src/content/cartridge.ts';
import { encode, type Json } from '../../../kernel/ts/src/foundation/canonical.ts';
import { key, same } from '../../../kernel/ts/src/foundation/compose.ts';
import { KernelError } from '../../../kernel/ts/src/foundation/error.ts';
import { fuelAt } from '../../../kernel/ts/src/foundation/fuel.ts';
import { id } from '../../../kernel/ts/src/foundation/id_source.ts';
import { capped, type Stored } from '../../../kernel/ts/src/foundation/resource.ts';
import { positionOf } from '../../../kernel/ts/src/mechanics/position/shared.ts';
import { resourceSpec } from '../../../kernel/ts/src/mechanics/resource.ts';
import {
  bodyOf,
  refString,
  type State,
  type World,
} from '../../../kernel/ts/src/runtime/decision.ts';
import { NIL, startWorld } from '../../../kernel/ts/src/runtime/fresh.ts';
import { gameView, INSTALLED } from '../../../kernel/ts/src/runtime/world.ts';
import type { Host, Release } from './authority.ts';
import { CatchUpRefusedError, ClockDriver } from './elapsed.ts';
import { natural } from './elapsed-store.ts';
import type { Story } from './save.ts';
import { damaged } from './shape-save.ts';
import { corrupt, load, transaction, UPSERT, type Db, type Meta } from './store.ts';

/**
 * An older release whose kept saves were played in this one before it went out. `into` is this one's rules_hash as
 * it was tried: beside any other cartridge the entry carries nothing.
 */
export type Carried = { rules_hash: string; kernel_api: string; into: string };
const SHAPE = { into: /^[0-9a-f]{64}$/, kernel_api: /^\d+\.\d+$/, rules_hash: /^[0-9a-f]{64}$/ };

/**
 * The list as the release `into` may use it. One entry that is not whole, is there twice or was tried in another
 * release, and nothing is carried: an older save is then refused, and kept.
 */
export function carriedInto(into: string, list: unknown): readonly Carried[] {
  const whole = (c: Record<string, unknown> | null) =>
    !!c &&
    Object.keys(c).sort().join() === Object.keys(SHAPE).join() &&
    Object.entries(SHAPE).every(([k, form]) => typeof c[k] === 'string' && form.test(c[k])) &&
    c.into === into;
  const good = Array.isArray(list) && list.every(whole);
  const pairs = good && new Set(list.map((c) => `${c.rules_hash} ${c.kernel_api}`));
  return pairs && pairs.size === list.length ? list : [];
}
type Pin = Meta['pin'];

/** What a pin says of the release it names (10 §32). */
export const pinOf = ({ content_hash, fresh: { cartridge } }: Release) => ({
  content_hash,
  rules_hash: rulesHash(cartridge),
  kernel_api: INSTALLED.kernel_api,
  capability_lock: cartridge.lock,
  rule_ir: cartridge.manifest.requires.rule_ir,
});

/** A save's starting names, in ordinal order, or undefined where they are no such list. */
export const listed = ({ names }: Pin) =>
  Array.isArray(names) &&
  names.every((name) => typeof name === 'string') &&
  new Set(names).size === names.length
    ? (names as string[])
    : undefined;

const carrier = (releases: readonly Release[], pin: Pin) =>
  releases.find(
    ({ carries, fresh: { cartridge } }) =>
      pin.cartridge_id === cartridge.manifest.id &&
      pin.cartridge_version === cartridge.manifest.version &&
      carriedInto(rulesHash(cartridge), carries).some(
        (c) => c.rules_hash === pin.rules_hash && c.kernel_api === pin.kernel_api,
      ),
  );

/** A state as the save keeps it: rows by section. */
type Rows = Record<string, Record<string, unknown> | undefined>;
const rowsOf = (state: State) => state as unknown as Rows;
type Changed = readonly (readonly [section: string, key: string, row: unknown])[];

// A pool, a fuel, a liquid or a population's slot can be new to an old thing; the rest comes with a new name alone.
const ROWS: readonly (readonly [section: keyof State, ofNew: boolean])[] = [
  ['containers', true],
  ['created', true],
  ['jobs', true],
  ['resources', false],
  ['fuel', false],
  ['liquids', false],
  ['population_plans', false],
  ['population_slots', false],
];

function put(state: State, rows: Changed): State {
  const all = { ...rowsOf(state) };
  for (const [section, key, row] of rows) all[section] = { ...all[section], [key]: row };
  return all as unknown as State;
}

/** The starting rows the release has and the save lacks, as they are at the save's clock. */
function lacking(saved: Rows, start: Rows, now: Rows, isNew: (id: string) => boolean): Changed {
  const has = (rows: Rows, section: keyof State, key: string) =>
    Object.hasOwn(rows[section] ?? {}, key);
  return ROWS.flatMap(([section, ofNew]) =>
    Object.entries(now[section] ?? {})
      .filter(([key]) => has(start, section, key) && !has(saved, section, key))
      .filter(([key]) => !ofNew || isNew(key))
      .map(([key, row]) => [section, key, row] as const),
  );
}

// Damage is never put right by the way: a row no release could have written is left for the load to refuse.
const paced = (row: Stored) =>
  natural(row.at) &&
  (!('rate' in row || 'remainder' in row) || (natural(row.rate!) && natural(row.remainder!)));

/**
 * A pool's row as the release's numbers allow it. Above the maximum it is the maximum. One that recovers at another
 * pace than the player's position has here starts that pace now, from its stored value: what it earned since then
 * cannot be told, for the old pace's interval is not in the save.
 */
function pool(world: World, at: string, row: Stored): Stored {
  const { resource, entity_id } = JSON.parse(at) as {
    resource: DefinitionRef;
    entity_id: EntityId;
  };
  const born = world.state.created?.[entity_id]?.origin;
  const spec =
    born?.kind === 'spawned'
      ? world.populationSpecs[key(born.by)]?.hp
      : resourceSpec(world, entity_id, resource);
  if (!spec || !paced(row)) return row;
  const fit = capped(row, spec.maximum)!;
  if (entity_id !== bodyOf(world, world.character)) return fit;
  const { regen } = spec;
  const rate = regen?.by_position[positionOf(world, world.character) as 'standing'];
  if (fit.rate === rate && !(regen && fit.remainder! >= regen.every)) return fit;
  const now = { value: fit.value, at: Math.max(fit.at, world.state.clock) }; // one from the future stays damage
  return rate === undefined ? now : { ...now, rate, remainder: 0 };
}

const LIMITED: Record<string, (world: World, at: string, row: never) => unknown> = {
  resources: pool,
  fuel(world, item, row: FuelRow) {
    const spec = world.fuelSpecs[item];
    if (!spec || row.remaining <= spec.capacity) return row;
    const burnt = fuelAt(row, spec, world.state.clock);
    return { ...burnt, remaining: Math.min(burnt.remaining, spec.capacity) };
  },
  liquids(world, item, row: LiquidRow) {
    const most = world.liquidSpecs[item]?.capacity;
    return row.quantity > most ? { ...row, quantity: most } : row;
  },
};

/** The rows the release's numbers do not allow, as it allows them. */
const corrected = (world: World): Changed =>
  Object.entries(LIMITED).flatMap(([section, fit]) =>
    Object.entries(rowsOf(world.state)[section] ?? {})
      .map(([at, row]) => [section, at, fit(world, at, row as never)] as const)
      .filter(([, at, row]) => !same(row, rowsOf(world.state)[section]![at])),
  );

// What an ordinary load takes for granted, since the release that wrote the save had it.
const SOURCES = { reaction: 'reactions', order: 'services', scene: 'scenes' } as const;
function plays(world: World, start: World) {
  const { state, cartridge } = world;
  const known = (ref: DefinitionRef) => {
    const map = SOURCES[ref.kind as keyof typeof SOURCES];
    return !map || Object.hasOwn(cartridge[map] ?? {}, refString(ref));
  };
  return (
    !damaged(world) &&
    Object.values(state.jobs ?? {}).every((row) => known(row.job)) &&
    Object.values(state.choices ?? {}).every((row) => known(row.source)) &&
    Object.keys(state.population_slots ?? {}).every((slot) =>
      Object.hasOwn(start.state.population_slots ?? {}, slot),
    ) &&
    !!gameView(world)
  );
}

/** The world once the time away owed now is settled, by the clock that settles it at every open; nothing is saved. */
function settled(s: Omit<Story, 'db'>, db: Db): World | undefined {
  const { time } = s.host;
  if (!time || !s.world.cartridge.manifest.time_policy) return s.world;
  const reads: Db = {
    getFirstSync: (q, ...p) => db.getFirstSync(q, ...p),
    getAllSync: (q, ...p) => db.getAllSync(q, ...p),
    execSync() {},
    runSync() {},
    isInTransactionSync: () => false,
  };
  const trial: Story = { ...s, db: reads, untraced: true };
  const clock = new ClockDriver(trial, time, () => {});
  let status = clock.pulse('resume', s.meta.run_id);
  while (status.kind === 'catching_up') status = clock.pulse('drain', s.meta.run_id);
  return status.kind === 'ready' ? trial.world : undefined;
}

/** The save in the release's world, in memory, with the rows that takes; undefined when it does not fit. */
function tried(db: Db, release: Release, pin: Pin, names: readonly string[], host: Host) {
  const { fresh } = release;
  const context = pin.world_context_id as WorldContextId;
  const at = (clock?: number) =>
    startWorld(fresh.cartridge, context, fresh.state.rng, names, clock);
  let rows: Changed = [];
  try {
    const start = at();
    const isNew = new Set(
      start.names.slice(names.length).map((_, i) => id(context, NIL, names.length + i)),
    );
    const grow = (state: State) => {
      const [first, now] = [start.world, at(state.clock).world].map((w) => rowsOf(w.state));
      const added = lacking(rowsOf(state), first!, now!, (key) => isNew.has(key as never));
      const grown = put(state, added);
      const changed = corrected({ ...start.world, state: grown });
      rows = [...added, ...changed];
      return put(grown, changed);
    };
    const loaded = load(db, start.world, unsaved, false, grow);
    if (!loaded || !plays(loaded.world, start.world)) return undefined;
    const story = {
      releases: [release] as const,
      fresh: start.world,
      host,
      behind: false,
      ...loaded,
    };
    const later = settled(story, db);
    if (!later || !plays(later, start.world)) return undefined;
    return { meta: loaded.meta, names: start.names, rows };
  } catch (e) {
    if (e instanceof TypeError || e instanceof KernelError || e instanceof CatchUpRefusedError)
      return undefined;
    throw e; // SQLite's own, or I/O: it says nothing of the fit
  }
}
const unsaved = () => {
  throw new Error('no save to fit'); // mutate-skip: never reached, `pin` came from the save row this would make
};

/** Whether a save that no release opens is damaged whatever the release: a table, its identity or a row does not parse. */
export function broken(db: Db, fresh: World): boolean {
  try {
    return !load(db, fresh, unsaved, true, (state) => state); // dev: what parses and does not fit throws
  } catch (e) {
    if (corrupt(e)) throw e;
    return false; // mutate-skip: what falling off the end answers too
  }
}

/** The save's identity once its pin has moved, in one transaction with the rows a fit writes (save.md). */
export function repin(db: Db, meta: Meta, to: Record<string, unknown>, rows: Changed = []): Meta {
  const pin = { ...meta.pin, ...to } as Meta['pin'];
  const writes = () => {
    for (const [section, key, row] of rows) db.runSync(UPSERT, section, key, encode(row as Json));
    db.runSync('UPDATE save SET pin = ?', encode(pin));
  };
  if (!transaction(db, writes))
    throw new Error('outcome of the pin move unknown; reopen the story');
  return { ...meta, pin };
}

/**
 * The release `pin` names, else one whose words alone differ from it (save.md, When only words changed). Under any
 * other kernel_api, or none (a pin from before loka-daha), it replays under another contract: none.
 */
export const opens = (releases: readonly Release[], pin: Meta['pin']) =>
  pin.kernel_api !== INSTALLED.kernel_api
    ? undefined
    : (releases.find((r) => r.content_hash === pin.content_hash) ??
      releases.find((r) => rulesHash(r.fresh.cartridge) === pin.rules_hash));

/**
 * The save's pin, moved into the release that carries it when one does and the save fits; else as it was, and nothing
 * written. `spare` first makes a whole copy of the save as it is. Without one the open throws, and offers no Start
 * over: nothing is wrong with the save.
 */
export function fitted(db: Db, releases: readonly Release[], pin: Pin, host: Host) {
  const release = host.spare && !opens(releases, pin) && carrier(releases, pin);
  const names = release ? listed(pin) : undefined;
  const next = release && names && tried(db, release, pin, names, host);
  if (!next) return pin;
  try {
    host.spare!(db);
  } catch {
    throw new Error('no whole copy of the save could be made'); // not the cause: its words may read as damage
  }
  return repin(db, next.meta, { ...pinOf(release), names: next.names }, next.rows).pin;
}
