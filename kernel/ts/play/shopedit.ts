// The Person sheet's Shop as one gesture: what a shop needs to compile (commerce.ex `funded?`, `stocked?`),
// each part made only when missing, then the shop itself.
import { placed } from './card.ts';
import type { Run } from './mapedit.ts';
import { funded, paid } from './seed.ts';

type Pools = Record<string, Record<string, unknown>>;
export type Shop = {
  file: string; // the person's own file, holding no shop
  key: string;
  area?: string;
  item?: string; // one they hold already, the first offer
  free: { item: string; resource: string }; // keys nothing has yet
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
/** Makes the coin and the ware the world or the person lacks, then a shop selling the one for the other. */
export async function shop(s: Run, { file, key, area, item, free, commerce }: Shop) {
  await s.change<{ requires?: { capabilities?: object } }>('cartridge.json', (doc) =>
    'commerce' in (doc.requires?.capabilities ?? {})
      ? []
      : [{ path: ['requires', 'capabilities', 'commerce'], value: commerce }],
  );
  const pools = () =>
    s.read<{ resources: Pools }>('resources.json').then(
      ({ doc }) => doc.resources,
      (e: unknown) => {
        if (e instanceof TypeError) throw e; // unanswered, not absent
        return {};
      },
    );
  let resources: Pools = await pools();
  // every world's body pools (resources.ex @defaults) are no coin, though an override may be conserved
  const coin = () => paid(resources).find((k) => !['hp', 'ma', 'mv'].includes(k));
  if (!coin()) {
    await s.call('new', { kind: 'resources', name: free.resource });
    resources = await pools();
  }
  const resource = coin();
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
}
