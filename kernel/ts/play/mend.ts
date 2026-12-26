// What Build's Checks says of the reports (docs/system/book-ui.md#author-mode): only what there is to mend, each with
// the line to press for. The reports themselves (ledger.ts, reach.ts) stay on the command line.
import type { Obj } from '../src/content/cartridge_refs.ts';
import { ledger } from './ledger.ts';
import type { contentGraph, reachReport } from './reach.ts';
import { keysIn } from './story_counts.ts';
import type { Mend, MendLine } from './storylist.ts';

// The places a definition works from with nobody there: a store, a vault, a shrine, a road travelled. Any other (a way,
// a rule that waits for the player to come in, where an item starts) needs the room to be reached.
const WORKS =
  /^\.(craft|benefit|from|to|destination|recovery_rooms|expedition|patrol|death\.shrine|water|disposition\.arrest)\b|steps\[|\bon\.witness/;
const LIVES = /^\.(room|daily_schedule|schedule_cases)\b/;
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
  return {
    rooms: unreachable.rooms.filter((r) => !works.has(r)),
    ...money(c),
    unsaid: Object.keys((c.text ?? {}) as Obj).filter((k) => !named.has(k) && !ENGINE.test(k)),
  };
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
  const least = ({ amount, buy_discount: d }: Obj) =>
    d ? Math.max(d.minimum, Math.floor((amount * d.numerator) / d.denominator)) : amount;
  const most = Object.fromEntries(currencies.map((m) => [m.resource, m.maximum]));
  const given = [...coins.faucets.filter((r) => r.amount > 0), ...coins.unclassified];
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
