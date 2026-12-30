// What Build's Checks says of the reports (docs/system/book-ui.md#author-mode): only what there is to mend, each with
// the line to press for. The reports themselves (ledger.ts, reach.ts) stay on the command line.
import { reach } from '../src/content/cartridge_barriers.ts';
import type { Obj } from '../src/content/cartridge_refs.ts';
import { ledger } from './ledger.ts';
import type { contentGraph, reachReport } from './reach.ts';
import { keysIn } from './story_counts.ts';
import type { Mend, MendLine, Story } from './storylist.ts';

type Edge = Story['graph']['edges'][number];

// The places a definition works from with nobody there: a store, a vault, a shrine, a road travelled. Any other (a way,
// a rule that waits for the player to come in, where an item starts) needs the room to be reached.
const WORKS =
  /^\.(craft|benefit|from|to|destination|recovery_rooms|expedition|patrol|death\.shrine|water|disposition\.arrest)\b|steps\[|\bon\.witness/;
// Of those, the rooms the player is brought to: the ways out of them are open too.
const BRINGS = /^\.(destination|death\.shrine|water|disposition\.arrest)\b/;
const LIVES = /^\.(room|home|daily_schedule|schedule_cases)\b/;
// The lines the engine and the Book say of themselves (`service.no_funds`, `band.hurt`): no definition names them.
const ENGINE =
  /^(action|band|combat|condition|liquid|place|resource|service|shop|transport)\.|^item\.recovered$/;

export function mend(
  c: Obj,
  { edges }: ReturnType<typeof contentGraph>,
  { unreachable }: ReturnType<typeof reachReport>,
): Mend {
  const works = new Set(edges.flatMap((e) => (WORKS.test(e.path) ? [e.to] : [])));
  for (const e of edges) if (LIVES.test(e.path) && works.has(e.from)) works.add(e.to);
  const named = new Set(Object.entries(c).flatMap(([k, v]) => (k === 'text' ? [] : keysIn(v))));
  const brought = edges.filter((e) => BRINGS.test(e.path)).map((e) => e.to);
  const open = reach(c, true, brought).rooms;
  const rooms = unreachable.rooms.filter((r) => !works.has(r) && !open.has(r));
  return {
    rooms,
    ...money(c),
    ...ending(c, edges, new Set(rooms)),
    unsaid: Object.keys((c.text ?? {}) as Obj).filter((k) => !named.has(k) && !ENGINE.test(k)),
  };
}

/** What keeps the story from its end (`world.ending`): no rule that brings it, or none whose own act the player can get to.
 * `shut`: the rooms nobody can. ponytail: a rule's `when` is not weighed, only the room or person its act belongs to. */
function ending(c: Obj, edges: Edge[], shut: Set<string>): Pick<Mend, 'endless' | 'unended'> {
  if (!c.world?.ending) return { endless: [], unended: [] };
  const rules = Object.entries((c.reactions ?? {}) as Obj).filter(([, r]) =>
    r.steps.some((s: Obj) => s.op === 'end_story'),
  );
  const to = (from: string, path: RegExp) =>
    edges.filter((e) => e.from === from && path.test(e.path)).map((e) => e.to);
  const gone = (who: string) => {
    const homes = to(who, LIVES);
    return homes.length > 0 && homes.every((r) => shut.has(r));
  };
  const barred = (site: string) =>
    to(site, /^\.(target\.(room|npc)|npc)$/).some((x) => shut.has(x) || gone(x));
  const never = ([, { on }]: [string, Obj]) => {
    const all = sites(c, on);
    return all.length > 0 && all.every(barred);
  };
  return {
    endless: rules.length ? [] : ['world.ending'],
    unended: rules.every(never) ? rules.map(([ref]) => ref) : [],
  };
}
/** The actions or talks whose act `on` waits for; none where it waits for any. */
function sites(c: Obj, on: Obj): string[] {
  const those = (all: Obj = {}, mine: (d: Obj) => unknown) =>
    Object.keys(all).filter((ref) => mine(all[ref]));
  if (on.action) return those(c.scripted_actions, (d) => d.key === on.action);
  const tries = (d: Obj) => d.check?.key === on.check;
  if (on.check)
    return [
      ...those(c.scripted_actions, tries),
      ...those(c.dialogues, (d) => Object.values((d.choices ?? {}) as Obj).some(tries)),
    ];
  return on.choice ? those(c.dialogues, (d) => Object.hasOwn(d.choices ?? {}, on.choice)) : [];
}

function money(c: Obj): Pick<Mend, 'dear' | 'ungiven' | 'loss'> {
  const { currencies, coins } = ledger(c);
  const offers = (r: Obj): Obj[] => c.npcs[r.ref].shop.offers;
  const offered = (r: Obj) => offers(r).findIndex((o) => r.item.endsWith(`/${o.item.key}`));
  const line = (r: Obj, side = 'buy'): MendLine => {
    if (r.site === 'service' || r.site === 'transport')
      return { at: r.ref, path: [r.site === 'service' ? 'price' : 'fare'] };
    if (r.site === 'lesson')
      return { at: r.ref, path: ['choices', r.choice, 'lesson_payment', 'amount'] };
    return { at: r.ref, path: ['shop', 'offers', offered(r), side], of: r.item };
  };
  const least = (r: Obj) =>
    lowest(r, r.site === 'shop_buy' ? offers(r)[offered(r)]!.stock?.buy : []);
  const most = Object.fromEntries(currencies.map((m) => [m.resource, m.maximum]));
  const given = [
    ...coins.faucets.filter((r) => r.amount > 0),
    ...coins.unclassified.filter((r) => gives(c, r)),
  ];
  const asked = coins.sinks.filter((r) => r.amount > 0);
  return {
    dear: asked.filter((r) => least(r) > most[r.resource as string]).map((r) => line(r)),
    ungiven: currencies.flatMap(({ resource, player_start }) =>
      player_start === 0 &&
      !c.resources[resource].gain &&
      asked.some((r) => r.resource === resource) &&
      !given.some((r) => r.resource === resource)
        ? [resource]
        : [],
    ),
    // a fence takes only what was stolen, never what it sold
    loss: coins.faucets
      .filter((f) => f.site === 'shop_sell' && !offers(f)[offered(f)]!.stolen)
      .filter((f) =>
        coins.sinks.some(
          (b) => b.ref === f.ref && b.item === f.item && least(b) < (f.amount as number),
        ),
      )
      .map((f) => line(f, 'sell')),
  };
}

/** The least the player can pay on row `r`; `by`: the shop's prices by how many it has left, which stand in for its own. */
function lowest({ amount, buy_discount: d }: Obj, by: number[] = []) {
  const price = Math.min(amount, ...by);
  return d ? Math.max(d.minimum, Math.floor((price * d.numerator) / d.denominator)) : price;
}

/** Whether the definition `from` may give the money it names at `path`: not where it asks how much there is, or takes some. */
function gives(c: Obj, { from, path }: { from: string; path: string }) {
  if (/\.(costs?|check|wage)\b/.test(path)) return false;
  const home = Object.values(c).find((s) => Object(s)[from])?.[from] ?? c[from];
  const keys = path.match(/[^.[\]]+/g)!.slice(0, -1);
  const { op, by } = Object(keys.reduce((o, k) => Object(o)[k], home)) as Obj;
  return op !== 'resource_compare' && !(by <= 0);
}
