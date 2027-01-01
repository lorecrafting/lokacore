// An older save in a release with other rules or another engine (docs/system/save.md, When the rules changed).
import type { DefinitionRef, WorldContextId } from '../../../kernel/ts/src/contracts.gen.ts';
import { rulesHash } from '../../../kernel/ts/src/content/cartridge.ts';
import { encode, type Json } from '../../../kernel/ts/src/foundation/canonical.ts';
import { KernelError } from '../../../kernel/ts/src/foundation/error.ts';
import { id } from '../../../kernel/ts/src/foundation/id_source.ts';
import { positionOf } from '../../../kernel/ts/src/mechanics/position/shared.ts';
import { refString, type State, type World } from '../../../kernel/ts/src/runtime/decision.ts';
import { NIL, startWorld } from '../../../kernel/ts/src/runtime/fresh.ts';
import { gameView, INSTALLED } from '../../../kernel/ts/src/runtime/world.ts';
import type { Release } from './authority.ts';
import { damaged } from './shape-save.ts';
import { load, transaction, type Db, type Meta } from './store.ts';

/**
 * An older release whose kept saves were played in this one before it went out. `into` is this one's rules_hash as
 * it was tried: beside any other cartridge the entry carries nothing.
 */
export type Carried = { rules_hash: string; kernel_api: string; into: string };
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
      carries?.some(
        (c) =>
          c.rules_hash === pin.rules_hash &&
          c.kernel_api === pin.kernel_api &&
          c.into === rulesHash(cartridge),
      ),
  );

/** A state as the save keeps it: rows by section. */
type Rows = Record<string, Record<string, unknown> | undefined>;
const rowsOf = (state: State) => state as unknown as Rows;
type Added = readonly (readonly [section: string, key: string, row: unknown])[];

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

/** The starting rows the release has and the save lacks, as they are at the save's clock. */
function lacking(saved: Rows, start: Rows, now: Rows, isNew: (id: string) => boolean): Added {
  const has = (rows: Rows, section: keyof State, key: string) =>
    Object.hasOwn(rows[section] ?? {}, key);
  return ROWS.flatMap(([section, ofNew]) =>
    Object.entries(now[section] ?? {})
      .filter(([key]) => has(start, section, key) && !has(saved, section, key))
      .filter(([key]) => !ofNew || isNew(key))
      .map(([key, row]) => [section, key, row] as const),
  );
}

/** A new game's player stands: a pool added to one who sits, rests or sleeps recovers at that position's rate. */
function paced(world: World, key: string, row: unknown) {
  if ((row as { rate?: number }).rate === undefined) return row;
  const { resource } = JSON.parse(key) as { resource: DefinitionRef };
  const rates = world.cartridge.resources![refString(resource)]!.regen!.by_position;
  const position = positionOf(world, world.character) as keyof typeof rates;
  return { ...(row as object), rate: rates[position] };
}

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

/** The save in the release's world, in memory, with the rows that takes; undefined when it does not fit. */
function tried(db: Db, { fresh }: Release, { world_context_id }: Pin, names: readonly string[]) {
  const context = world_context_id as WorldContextId;
  const at = (clock?: number) =>
    startWorld(fresh.cartridge, context, fresh.state.rng, names, clock);
  let added: Added = [];
  try {
    const start = at();
    const isNew = new Set(
      start.names.slice(names.length).map((_, i) => id(context, NIL, names.length + i)),
    );
    const grow = (state: State) => {
      const [first, now] = [start.world, at(state.clock).world].map((w) => rowsOf(w.state));
      added = lacking(rowsOf(state), first!, now!, (key) => isNew.has(key as never)).map(
        ([section, key, row]) => [section, key, paced({ ...start.world, state }, key, row)],
      );
      const grown = { ...rowsOf(state) };
      for (const [section, key, row] of added) grown[section] = { ...grown[section], [key]: row };
      return grown as unknown as State;
    };
    const loaded = load(db, start.world, unsaved, false, grow);
    if (!loaded || !plays(loaded.world, start.world)) return undefined;
    return { meta: loaded.meta, names: start.names, added };
  } catch (e) {
    if (e instanceof TypeError || e instanceof KernelError) return undefined;
    throw e; // SQLite's own, or I/O: it says nothing of the fit
  }
}
const unsaved = () => {
  throw new Error('no save to fit'); // mutate-skip: never reached, `pin` came from the save row this would make
};

/** The save's identity once its pin has moved, in one transaction with the rows a fit adds (save.md). */
export function repin(db: Db, meta: Meta, to: Record<string, unknown>, added: Added = []): Meta {
  const pin = { ...meta.pin, ...to } as Meta['pin'];
  const writes = () => {
    for (const [section, key, row] of added)
      db.runSync('INSERT INTO state_row VALUES (?, ?, ?)', section, key, encode(row as Json));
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
 * written. `spare` first makes a whole copy of the save as it is; without one there is no fit.
 */
export function fitted(db: Db, releases: readonly Release[], pin: Pin, spare?: (db: Db) => void) {
  const release = spare && !opens(releases, pin) && carrier(releases, pin);
  const names = release ? listed(pin) : undefined;
  const next = release && names && tried(db, release, pin, names);
  if (!next) return pin;
  try {
    spare(db);
  } catch {
    return pin;
  }
  return repin(db, next.meta, { ...pinOf(release), names: next.names }, next.added).pin;
}
