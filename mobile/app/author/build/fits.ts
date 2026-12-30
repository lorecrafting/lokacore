// size: allow 313, one rule for each field that names a thing, read together
// What a field that names a thing takes, beyond its kind, and what New writes there so the thing fits
// (docs/system/book-ui.md "Author mode"): the compiler refuses a fact of another shape.
import type { FactUsage } from '../../../../kernel/ts/play/fact_usage.ts';
import { COMMANDS } from '../../../../kernel/ts/play/allowed.ts';
import { nodeOf } from '../../../../kernel/ts/play/keys.ts';
import { choices, POOLS } from '../../../../kernel/ts/play/world_card.ts';
import type { At, Obj, Step } from './formwrite.ts';
import { standing } from './build.ts';
import { held, known } from './known.ts';
import { stem } from './refs.ts';
import { fitsType, fresh, settable, takes } from './factrow.ts';
import { fared, hasCommand, patrols, pays, refKey, world } from './given.ts';

/** The definition the field at `path` of `at`'s file is in, and where in it: an area's file holds many. */
export const inside = ({ entry = 0, kind, file }: At, path: Step[], doc: unknown) =>
  entry
    ? {
        path: path.slice(entry),
        doc: path.slice(0, entry).reduce<unknown>((d, s) => (d as Obj | undefined)?.[s], doc),
        file: `${kind}/${path[1]}.json`,
      }
    : { path, doc, file };
type Value = FactUsage['value_type'];
/** `scope` none: any but one kept for each person; `start`: what it must start at; `holds`: whether its bounds have
 * room for what its row puts in it, `most` being the most another fact of the row holds. */
type Fact = {
  type: 'bool' | 'int';
  scope?: 'player' | 'instance';
  each?: true;
  start?: unknown;
  holds?: (v: Value, row: Obj, most: (field: string) => number | undefined) => boolean;
};
const flag: Fact = { type: 'bool', scope: 'player' };
const no: Fact = { ...flag, start: false };
const each: Fact = { ...flag, each: true }; // one for each person
const count: Fact = { type: 'int', scope: 'player' };
const from0 = (v: Value, least: unknown) => v.minimum === 0 && v.maximum! >= Number(least ?? 0);
/** The fact each field takes, by its name or its last two, beside the compiler's own rule (lib/loka/content). */
const FACTS: Record<string, Fact> = {
  account: { ...count, start: 0, holds: (v, row) => from0(v, row.amount) }, // services.ex:335-343
  'bell_cue.fact': { type: 'bool' }, // bell_cue.ex:22-29
  contribution: {
    ...count,
    start: 0,
    holds: (v, row, most) => from0(v, row.increment) && !(v.maximum! > most('faction')!),
  }, // exchanges.ex:147-166
  credit: no, // dreams.ex:178-181
  'death_credit.fact': no, // combat.ex:266-269
  discovered: no, // topics.ex:27-37
  'durability.fact': {
    type: 'int',
    scope: 'instance',
    each: true,
    holds: (v) => v.minimum !== undefined && v.maximum !== undefined,
  }, // skills.ex:207-230
  entitlement: no, // dreams.ex:178-181
  'exchange.faction': {
    ...count,
    holds: (v, _, most) => v.minimum! <= 0 && v.maximum! >= (most('contribution') ?? 0),
  }, // exchanges.ex:147-166
  'expedition.faction': count, // expedition.ex:152-153
  'faction.fact': { ...count, holds: (v, row) => typeof row.value !== 'number' || fitsType(v, row.value) }, // ancestries.ex:82-95
  fight: each, // combat.ex:138-145
  identified: { type: 'bool' }, // derived.ex:88-101
  learned: flag, // spells.ex:47-60
  member: each, // combat.ex:138-145
  riding: each, // mounts.ex:34-38
  stay: each, // combat.ex:138-145
  stolen: { ...each, scope: 'instance' }, // theft.ex:50-55
  survived_fact: no, // expedition.ex:148-150
  'deadline.trust_fact': count, // quests.ex:104-112; the engine adds to it
  'patrol.trust_fact': no, // patrol.ex:92-96
}; // prettier-ignore
const wanted = (path: Step[]) => {
  const names = path.filter((s) => typeof s === 'string');
  const last = names.at(-1)!;
  if (names.join() === 'fact') return no; // a topic's own (topics.ex:27-37)
  return [names.slice(-2).join('.'), last].flatMap((n) => (Object.hasOwn(FACTS, n) ? [FACTS[n]!] : []))[0]; // prettier-ignore
};
/** The facts a field at `path` of `row` may not share: another field's of the row, another patrol's (patrol.ex:116-122),
 * and for a bank's account those the engine writes itself (position.ex:82-118; the rest are yes or no). */
const spoken = (path: Step[], row: Obj, file: string) => {
  const last = path.at(-1);
  const beside = Object.keys(row).filter((k) => k !== last && Object.hasOwn(FACTS, k)).map((k) => refKey(row[k])); // prettier-ignore
  const others = path[0] !== 'patrol' || stopped() ? [] : patrols().flatMap(([k, q]) => (k === holder(file) ? [] : [refKey((q.patrol as Obj).trust_fact)])); // prettier-ignore
  return (key: string) =>
    [...beside, ...others].includes(key) || (last === 'account' && /^(position$|skill_|uses_)/.test(key)); // prettier-ignore
};
/** Whether the field at `path` says who a kill was of, or where. */
export const killing = (path: Step[], kind: string) =>
  path.includes('death_credit') && kind !== 'fact';
const step = (o: Obj, s: Step) => (o?.[s] ?? {}) as Obj;
/** The condition or step whose fact the field at `path` of `doc` names. */
const opOf = (path: Step[], doc: unknown) => {
  const op = path.at(-1) === 'fact' && path.slice(0, -1).reduce<Obj>(step, doc as Obj)?.op;
  return typeof op === 'string' ? op : undefined;
};
/** Whether the field at `path` names what refills a light. */
const refills = (path: Step[]) => path.slice(-2).join('.') === 'fuel.supply';
/** Whether the world does not compile: the last build that did then says nothing of the files as they are, so nothing is
 * left out by it, and the compiler says. */
export const stopped = () => standing({ diagnostics: known.said });
/** Who the field at `path` pays, always in a pool they have: a lesson its teacher (skills.ex `lesson`), a price the
 * one who takes it (transports.ex, services.ex). */
const payee = (path: Step[], doc?: Obj) =>
  path.includes('lesson_payment')
    ? refKey(doc?.npc)
    : path.join() === 'currency'
      ? refKey(doc?.recipient ?? doc?.provider)
      : undefined;
const paidTo = (path: Step[]) => ['recipient', 'provider'].includes(path.join());
/** Who `doc` may pay at `path`: those who have the pool it is paid in (services.ex `declared_stock?`), which no rat has.
 * A transport may move to one paid in another: turns.ts `fares` writes their pool with them. */
const funded = (path: Step[], keys: string[], doc?: Obj) => {
  const pool = refKey(doc?.currency);
  if (!pool || !paidTo(path)) return keys;
  const paid = (k: string) =>
    path.join() === 'recipient' ? fared(k).length > 0 : fared(k).includes(pool);
  return keys.filter((k) => !world().npcs?.[k] || paid(k)); // one not in the last build: the compiler says
};
/** The people who can be fought. */
export const foes = () => Object.entries(world().npcs ?? {}).flatMap(([k, p]) => (p.attack ? [k] : [])); // prettier-ignore
/** Who a kill's row may name, and where: a person who can be fought, in the room they are written in. */
function killed(kind: string, keys: string[], row: Obj) {
  const homes = (all: string[]) => all.map((k) => refKey(world().npcs?.[k]?.room));
  if (kind === 'room')
    return keys.filter((k) => homes(row.npc ? [refKey(row.npc)!] : foes()).includes(k));
  const all = foes();
  return keys.filter((k) => all.includes(k) && (!row.room || homes([k])[0] === refKey(row.room)));
}
/** The person whose file `file` is. */
const holder = (file: string) => file.slice(file.lastIndexOf('/') + 1, -'.json'.length);
/** The items of `keys` that the person of `file` holds: the only ones their death drops (death.ex drop_table). */
function carried(keys: string[], file: string) {
  const { items = {} } = world();
  return keys.filter((k) => !items[k] || refKey(items[k].location?.npc) === holder(file));
}
type Offer = { item?: unknown; stolen?: boolean; stock?: { items?: unknown[] } };
const offersOf = (doc: any): Offer[] => doc.shop?.offers ?? [];
/** Whether the field at `path` names what a shop sells, alone or by how many are left; a pattern has nothing of its own yet, so any will do. */
export const sold = (path: Step[], doc: unknown) =>
  /^shop,offers,\d+,(item|stock,items,\d+)$/.test(path.join()) && (doc as Obj)?.abstract !== true;
/** The items of `keys` a shop has to sell at `path`: what its keeper starts with, or for stolen goods what anyone does
 * (commerce.ex `stocked?`). */
function stocked(path: Step[], keys: string[], doc: unknown, file: string) {
  if (!offersOf(doc)[path[2] as number]?.stolen) return carried(keys, file);
  return keys.filter((k) => !world().items?.[k] || world().items![k]!.location?.npc);
}
/** Whether some of `keys` are left out at `path` as the shop has them not to sell. */
export const lacking = (path: Step[], keys: string[], doc: unknown, file: string) =>
  sold(path, doc) && !stopped() && stocked(path, keys, doc, file).length < keys.length;
/** The items of `keys` that no other offer of the shop sells, nor any by how many are left. */
function unsold(path: Step[], keys: string[], doc: unknown) {
  const [offers, own] = [offersOf(doc), path[2] as number];
  const taken = offers.flatMap((o, i) => [i !== own && o.item, ...(o.stock?.items ?? [])]);
  const [mine, others] = [refKey(path.reduce<any>((v, s) => v?.[s], doc)), taken.map(refKey)];
  return keys.filter((k) => k === mine || !others.includes(k));
}
/** The facts of `keys` that the field at `path` takes. */
function told(path: Step[], keys: string[], facts: FactUsage[], doc: unknown, file: string) {
  const want = wanted(path);
  const op = want ? undefined : opOf(path, doc);
  if (op) {
    const f = (k: string) => facts.find((o) => o.key === k);
    const daily = path.includes('daily_schedule');
    return settable(op, keys, facts).filter((k) => !f(k) || takes(op, f(k)!, daily));
  }
  if (!want) return keys;
  const row = path.slice(0, -1).reduce<Obj>(step, doc as Obj);
  const used = spoken(path, row, file);
  const of = (key?: string) => facts.find((f) => f.key === key);
  const most = (field: string) => of(refKey(row[field]))?.value_type.maximum;
  const fits = (f?: FactUsage) =>
    !f || // not in the last build: the compiler says
    (f.value_type.type === want.type &&
      (!want.scope || f.scopes.join() === want.scope) &&
      !!f.per_subject === !!want.each &&
      !f.npc_pair &&
      (want.start === undefined || f.value_type.default === want.start) &&
      (want.holds?.(f.value_type, row, most) ?? true));
  return keys.filter((k) => !used(k) && fits(of(k)));
}
/** Whether `path` is what the shop of a person trades in; a pattern has nothing of its own yet, so any will do. */
const trade = (path: Step[], doc: unknown) =>
  path.join() === 'shop,resource' && (doc as Obj)?.abstract !== true;
/** `keys` of `kind` that the field at `path` takes, in the file `doc`. */
export function fitting(
  path: Step[],
  kind: string,
  all: string[],
  facts: FactUsage[] = [],
  doc?: unknown,
  file = '',
) {
  // a list names a thing once, but a way goes through a room as often as it likes
  const list: unknown = path.slice(0, -1).reduce<any>((v, s) => v?.[s], doc);
  const others = Array.isArray(list) && kind !== 'room' ? list.filter((_, i) => i !== path.at(-1)) : []; // prettier-ignore
  let keys = all.filter((k) => !others.some((o) => refKey(o) === k));
  const paid = payee(path, doc as Obj);
  if (paid && kind === 'npc') return keys.filter((k) => k === paid);
  if (stopped()) {
    if (kind === 'fact') return told(path, keys, [], doc, file);
    return sold(path, doc) ? unsold(path, keys, doc) : keys;
  }
  if (killing(path, kind))
    return killed(kind, keys, path.slice(0, -1).reduce<Obj>(step, doc as Obj));
  // a command's action never completes, so nothing may wait for it (reactions.ex `awaited`)
  if (path.join() === 'on,action') return keys.filter((k) => !world().actions?.[k]);
  if (kind === 'npc') keys = funded(path, keys, doc as Obj);
  // a shopkeeper trades in what they have that does not refill (commerce.ex `funded?`)
  if (trade(path, doc)) return keys.filter((k) => fared(holder(file)).includes(k));
  if (paid)
    return keys.filter((k) => (path.includes('lesson_payment') ? pays : fared)(paid).includes(k));
  if (kind === 'item' && refills(path)) {
    const { items = {} } = world();
    const { unit } = (doc as { fuel: Obj }).fuel; // one not in the last build: the compiler says
    return keys.filter((k) => !items[k] || (items[k].fuel?.kind === 'supply' && items[k].fuel.unit === unit)); // prettier-ignore
  }
  if (kind === 'item' && path.includes('drops')) return carried(keys, file);
  if (sold(path, doc)) return unsold(path, stocked(path, keys, doc, file), doc);
  return kind === 'fact' ? told(path, keys, facts, doc, file) : keys;
}
/** The fields a new thing of `kind` is given for the field at `path` to take it. */
export function fitted(
  path: Step[],
  kind: string,
  doc?: unknown,
  file = '',
): Record<string, unknown> {
  const op = kind === 'fact' ? opOf(path, doc) : undefined;
  if (op) return fresh(op, path.includes('daily_schedule'));
  const want = kind === 'fact' ? wanted(path) : undefined;
  if (want) {
    const row = path.slice(0, -1).reduce<Obj>(step, doc as Obj);
    const max = (field: string) => (path.at(-1) !== field && known.story?.facts.find((f) => f.key === refKey(row[field]))?.value_type.maximum) || undefined; // prettier-ignore
    const puts = [row.amount, row.increment, row.value, max('contribution')].filter((n) => typeof n === 'number'); // prettier-ignore
    const maximum = Math.min(Math.max(100, ...puts), max('faction') ?? Infinity); // an exchange's two (exchanges.ex:163)
    const value_type = { type: 'int', default: 0, minimum: Math.min(0, ...puts), maximum };
    return {
      scopes: [want.scope ?? 'player'],
      ...(want.type === 'int' && { value_type }),
      ...(want.each && { per_subject: true }),
    };
  }
  // A pattern holds nothing itself: what it drops starts in a room, until a person is made from it.
  const drops = path.includes('drops') && (doc as Obj)?.abstract !== true;
  if (kind === 'item' && (drops || sold(path, doc)))
    return { location: { in: 'npc', npc: holder(file) } };
  if (refills(path)) {
    const { unit, capacity } = (doc as { fuel: Obj }).fuel;
    return { fuel: { kind: 'supply', unit, capacity, initial: capacity } }; // one filling of it
  }
  // whoever is paid has the pool, though none of it yet
  const pool = kind === 'npc' && paidTo(path) && refKey((doc as Obj)?.currency);
  if (pool) return { resource_starts: { [pool]: 0 } };
  const body = path.filter((s) => typeof s === 'string').at(-1);
  // a body holds what the dead carried, and weighs nothing (content/starters/world.ex)
  return body === 'npc_corpse' || body === 'player_corpse' || body === 'corpse'
    ? { location: { in: 'template' }, mass_grams: 0, container: true }
    : {};
}

/** Whether `path` of a `kind` is the pool food or a drink restores: the engine lets it be Movement alone,
 * and only one that comes back by itself (food.ex `restores?`). */
const fed = (kind: string | undefined, path: Step[]) =>
  path.at(-1) === 'resource' && (kind === 'liquids' || path[0] === 'edible');
type Pools = { resources?: { mv?: { regen?: { by_position?: { standing?: number } } } } };
type Read = (file: string) => unknown;
const feeds = (read: Read) =>
  ((read('resources.json') as Pools)?.resources?.mv?.regen?.by_position?.standing ?? 0) > 0 ? ['mv'] : []; // prettier-ignore
/** The pools a field at `path` may name, of the world's `keys`. */
export const pooled = (
  read: Read,
  of: string | undefined,
  path: Step[],
  kind: string,
  keys: string[],
  doc?: unknown,
) =>
  fed(of, path)
    ? { kind, keys: feeds(read), only: true }
    : path.join() === 'currency' || trade(path, doc) // a new pool is nobody's yet, so nobody can be paid in it
      ? { kind, keys, only: true }
      : { kind, keys: kind === 'resource' ? [...new Set([...POOLS, ...keys])] : keys };
/** A liquid's fields greyed in a world with no such pool. */
export const dry = (kind: string, read: Read) =>
  kind === 'liquids' && !feeds(read).length
    ? ['resource', 'amount'].map((field) => ({ field, caps: [], needs: true }))
    : [];

// a way to travel, a service, a harvest or a run asks its action to run this one
const ASKED = ['use_transport', 'use_service', 'harvest', 'expedition'];
/** The built-in actions an action that runs `now` may run: those this game has (resolve.ex `command`), and for one of
 * ASKED, itself alone. */
export const runs = (now: unknown) =>
  ASKED.includes(String(now)) ? [String(now)] : COMMANDS.filter((c) => stopped() || hasCommand(c));

export type Aimed = { command?: string; target?: { kind?: string }; on?: { event?: string } };
/** The sort of an action (one a command runs has its own fields, any other is known by its target), or of a rule (its event). */
export const sort = (a?: Aimed) => (a?.command ? 'command' : (a?.target?.kind ?? a?.on?.event));
/** What `at`'s thing, saying `doc`, may extend: the others of its kind, those that are only patterns among them (extends.ex),
 * and for a spell, an action or a rule one of the same sort, as the two targets or events become one. */
export const patterns = (at: At, doc?: Aimed) => {
  const mine = stem(at.file);
  const its = (known.story as Record<string, Record<string, Aimed>> | undefined)?.[at.kind!];
  const aim = (!stopped() && ['actions', 'reactions'].includes(at.kind!) && sort(doc)) || undefined;
  const other = (k: string) => (aim && (sort(its?.[k]) ?? aim)) !== aim;
  const keys = held().flatMap((t) => (t.dir === at.kind ? [t.key] : []));
  return [...keys, ...choices(nodeOf(at.kind!), known.nodes)].filter(
    (k) => k !== mine && !other(k),
  );
};
