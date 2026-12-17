// The notebook's World tab (slices 6.1a-b, the panel's World button; split from world.tsx): the root files, then
// the populations, transports and barriers, each opening its def:<file> sheet, then the capabilities cartridge.json
// lacks that this world's kinds need, each with its Turn on, and `All modules…` for the rest (audit F11.5).
import { View } from 'react-native';
import { blocked } from '../../../../kernel/ts/play/allowed.ts';
import { addable } from '../../../../kernel/ts/play/card.ts';
import REGISTRY from '../../../../kernel/ts/play/registry.json' with { type: 'json' };
import { worldFile } from '../../../../kernel/ts/play/world_card.ts';
import CAPS from '../../../../protocol/capability_registry.json' with { type: 'json' };
import { known } from './room.tsx';
import { ed, refusal, row, run } from './roomedit.tsx';
import { act } from './sheet.tsx';

export const WORDS = {
  tab: 'World',
  on: (cap: string) => `Turn on ${cap}`,
  all: 'All modules…',
  fewer: 'Fewer modules',
};
const FILES = ['cartridge.json', 'facts.json', 'resources.json', 'attributes.json', 'text.json']; // guard.ts ROOTS, the map's layout aside; the /story names none
type Read = (file: string) => { doc: unknown; was: string } | undefined;
type Cart = { requires?: { capabilities?: object } };
let all = false; // All modules… open

/** The capabilities `caps` lacks that a field of a kind this world has source files of needs: Add
 * mechanic…'s greyed owners (allowed.ts `blocked`), its kind a file's dir as Contents reads it. */
const needed = (caps: object) =>
  new Set(
    [...new Set(Object.values(known.files).map((f) => f.split('/').at(-2) ?? f.split('.')[0]!))]
      .flatMap((k) => blocked(k, addable(k, REGISTRY, {}, []), caps))
      .flatMap((b) => b.caps),
  );

/** The World tab: each root file `read` finds, the story's world files, then the capabilities cartridge.json lacks. */
export function worldRows(read: Read) {
  const cart = read('cartridge.json');
  return [
    refusal(),
    <View key="files" style={row}>
      {FILES.filter((f) => read(f)).map((f) => act(f, () => known.open(`def:${f}`)))}
    </View>,
    <View key="world" style={row}>
      {[...new Set(Object.values(known.files))]
        .filter((f) => worldFile(f) && !worldFile(f, true))
        .sort()
        .map((f) => act(f, () => known.open(`def:${f}`)))}
    </View>,
    <View key="caps" style={row}>
      {cart && modules(cart)}
    </View>,
  ];
}

/** Turn on each capability the cartridge lacks but `dev` (loka-hcnlh.65) that this world needs, then
 * `All modules…` for the rest, in registry order. */
function modules(cart: { doc: unknown; was: string }) {
  const caps = (cart.doc as Cart).requires?.capabilities ?? {};
  const lack = CAPS.filter((c) => c.key !== 'dev' && !Object.hasOwn(caps, c.key));
  const need = needed(caps);
  const on = (c: (typeof CAPS)[number]) =>
    act(
      WORDS.on(c.key),
      () =>
        void run(() =>
          ed.change([
            'cartridge.json',
            cart.was,
            [{ path: ['requires', 'capabilities', c.key], value: c.version }],
          ]),
        ),
      undefined,
      `on ${c.key}`,
    );
  const rest = lack.filter((c) => !need.has(c.key));
  return [
    ...lack.filter((c) => need.has(c.key)).map(on),
    rest.length
      ? act(all ? WORDS.fewer : WORDS.all, () => ((all = !all), known.redraw()), all, 'all modules')
      : null,
    ...(all ? rest.map(on) : []),
  ];
}
