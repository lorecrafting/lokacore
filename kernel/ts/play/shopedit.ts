// The Person sheet's Shop as one gesture: what a shop needs to compile (commerce.ex `funded?`, `stocked?`),
// each part made only when missing, then the shop itself.
import { placed } from './card.ts';
import { keyOf, untaken } from './keys.ts';
import type { Run } from './mapedit.ts';
import { funded, paid } from './seed.ts';
import { POOLS } from './world_card.ts';

type Pools = Record<string, Record<string, unknown>>;
export type Shop = {
  file: string; // the person's own file, holding no shop
  key: string;
  area?: string;
  item?: string; // one they hold already, the first offer
  free: { item: string }; // a key nothing has yet
  money?: string; // what the author calls the world's money, where it has none
  commerce: number; // the capability's version (protocol/capability_registry.json)
};

/** A new item `name`, held by person `npc`. */
async function ware(s: Run, name: string, npc: string, area?: string) {
  const told = await s.call('new', { kind: 'items', name, ...(area && { area }) });
  const made = told.files?.find((f) => f.endsWith(`items/${name}.json`));
  if (!made) throw new Error(`no items/${name}.json was made`);
  const { location } = placed({}, 'items', 'npc', npc) as { location: unknown };
  await s.change(made, () => [{ path: ['location'], value: location }]);
}
/** The world's money: its first pool a shop can be paid in. Every world's body pools (resources.ex @defaults) are no coin,
 * though an override may be conserved. */
const coinOf = (resources: Pools) => paid(resources).find((k) => !POOLS.includes(k));
/** The world's pools; none where it has no file of them. */
const poolsOf = (s: Pick<Run, 'read'>) =>
  s.read<{ resources?: Pools }>('resources.json').then(
    ({ doc }) => doc.resources ?? {},
    (e: unknown) => {
      if (e instanceof TypeError) throw e; // unanswered, not absent
      return {};
    },
  );
/** Makes the coin and the ware the world or the person lacks, then a shop selling the one for the other. False, nothing
 * written, where the world has no money and none was named: a pool's key is the only name it has, and is never changed. */
export async function shop(s: Run, { file, key, area, item, free, money, commerce }: Shop) {
  let resources = await poolsOf(s);
  if (!coinOf(resources) && !money) return false;
  await s.change<{ requires?: { capabilities?: object } }>('cartridge.json', (doc) =>
    'commerce' in (doc.requires?.capabilities ?? {})
      ? []
      : [{ path: ['requires', 'capabilities', 'commerce'], value: commerce }],
  );
  if (!coinOf(resources)) {
    const name = untaken(keyOf(money!, 'money'), [...POOLS, ...Object.keys(resources)]);
    await s.call('new', { kind: 'resources', name });
    resources = await poolsOf(s);
  }
  const resource = coinOf(resources);
  if (!item) await ware(s, free.item, key, area);
  const words = () => ({ prose: '~' });
  const offers = [{ item: item ?? free.item, buy: 1, sell: 1 }];
  const sells = { resource, offers, bought: words(), sold: words() };
  await s.change<Record<string, unknown>>(file, (doc) => {
    if (doc.shop) throw new Error(`${key} already has a shop`); // the page's copy was older
    const { resource_starts } = funded({ ...doc, shop: sells }, resources);
    return [
      { path: ['shop'], value: sells },
      { path: ['resource_starts'], value: resource_starts },
    ];
  });
  return true;
}
