// The notebook's World tab (slices 6.1a-b, the panel's World button; split from world.tsx): the root files, then
// the populations, transports and barriers, each opening its def:<file> sheet, then each capability cartridge.json
// lacks with its Turn on.
import { View } from 'react-native';
import { worldFile } from '../../../../kernel/ts/play/world_card.ts';
import CAPS from '../../../../protocol/capability_registry.json' with { type: 'json' };
import { known } from './room.tsx';
import { ed, refusal, row, run } from './roomedit.tsx';
import { act } from './sheet.tsx';

export const WORDS = {
  tab: 'World',
  on: (cap: string) => `Turn on ${cap}`,
};
const FILES = ['cartridge.json', 'facts.json', 'resources.json', 'attributes.json', 'text.json']; // guard.ts ROOTS, the map's layout aside; the /story names none
type Read = (file: string) => { doc: unknown; was: string } | undefined;
type Cart = { requires?: { capabilities?: object } };

/** The World tab: each root file `read` finds, the story's world files, then the capabilities cartridge.json lacks. */
export function worldRows(read: Read) {
  const cart = read('cartridge.json');
  const caps = (cart?.doc as Cart | undefined)?.requires?.capabilities ?? {};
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
      {cart &&
        CAPS.filter((c) => c.key !== 'dev' && !Object.hasOwn(caps, c.key)).map((c) =>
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
          ),
        )}
    </View>,
  ];
}
