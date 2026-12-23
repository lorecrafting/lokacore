// The notebook's World tab (slices 6.1a-b; split from world.tsx): the root files, then
// the populations, transports and barriers, each opening its def:<file> sheet, then the capabilities cartridge.json
// lacks that this world's kinds need, each with its Turn on, and `All modules…` for the rest (audit F11.5).
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { blocked, INSTALLED } from '../../../../kernel/ts/play/allowed.ts';
import { addable } from '../../../../kernel/ts/play/card.ts';
import { nodeOf } from '../../../../kernel/ts/play/keys.ts';
import REGISTRY from '../../../../kernel/ts/play/registry.json' with { type: 'json' };
import { worldFile } from '../../../../kernel/ts/play/world_card.ts';
import CAPS from '../../../../protocol/capability_registry.json' with { type: 'json' };
import { fileName } from './refs.ts';
import { known } from './known.ts';
import { ed, refusal, row, run } from './roomedit.tsx';
import { act } from './sheet.tsx';
import { opened, toggle } from './formwrite.ts';
import { numberRows, WORDS as BALANCE } from './numbers.tsx';
import { worldRows as otherWorlds, WORDS as WORLDS } from './worlds.tsx';

export const WORDS = {
  tab: 'World',
  on: (cap: string) => `Turn on ${cap}`,
  all: 'All modules…',
  fewer: 'Fewer modules',
};
// guard.ts ROOTS, the map's layout aside, by what they hold; the /story names none
const FILES = {
  'cartridge.json': 'World settings',
  'facts.json': 'Facts',
  'resources.json': 'Resources',
  'attributes.json': 'Attributes',
  'text.json': 'Text',
};
const name = (file: string) => fileName(file, known.files, known.story, known.rooms);
type Read = (file: string) => { doc: unknown; was: string } | undefined;
type Cart = { requires?: { capabilities?: object } };
let all = false; // All modules… open

const DIRS = [...new Set(Object.keys(REGISTRY).map((p) => p.split('.')[0]!))];
type Said = { code?: string; capability?: unknown };

/** The capabilities `caps` lacks that a field of a kind this world has needs: Add…'s greyed Mechanics owners
 * (allowed.ts `blocked`), its kind a file's dir as Contents reads it or a graph node's (a bundled member has no
 * file); and each one the last compile's UNDECLARED_CAPABILITY names, a new file's too (the Checks tab's). */
const needed = (caps: object) => {
  const kinds = new Set(known.nodes.map((n) => n.kind));
  const dirs = new Set([
    ...Object.values(known.files).map((f) => f.split('/').at(-2) ?? f.split('.')[0]!),
    ...DIRS.filter((d) => kinds.has(nodeOf(d))),
  ]);
  const said = known.said as Said[];
  return new Set([
    ...[...dirs]
      .flatMap((k) => blocked(k, addable(k, REGISTRY, {}, []), caps))
      .flatMap((b) => b.caps),
    ...said.flatMap((d) =>
      d.code === 'UNDECLARED_CAPABILITY' && typeof d.capability === 'string' ? [d.capability] : [],
    ),
  ]);
};

/** Reports and the other worlds, each shut under its name; `body` is drawn, and asks, only while open. */
function folded(name: string, body: () => ReactNode) {
  const key = `world ${name}`;
  return [
    <View key={key} style={row}>
      {act(name, () => toggle(key), opened.has(key), key)}
    </View>,
    opened.has(key) && body(),
  ];
}
/** The World tab: each root file `read` finds, the story's world files, then the capabilities cartridge.json lacks. */
export function worldRows(read: Read) {
  const cart = read('cartridge.json');
  return [
    refusal(),
    <View key="files" style={row}>
      {Object.entries(FILES)
        .filter(([f]) => read(f))
        .map(([f, name]) => act(name, () => known.open(`def:${f}`), undefined, f))}
    </View>,
    <View key="world" style={row}>
      {[...new Set(Object.values(known.files))]
        .filter((f) => worldFile(f) && !worldFile(f, true))
        .sort()
        .map((f) => act(name(f), () => known.open(`def:${f}`), undefined, f))}
    </View>,
    <View key="caps" style={row}>
      {cart && modules(cart)}
    </View>,
    ...folded(BALANCE.tab, () => numberRows(known.story?.hash)),
    ...folded(WORLDS.tab, otherWorlds),
  ];
}

/** Turn on each capability the cartridge lacks but `dev` (loka-hcnlh.65), and those no kernel rule runs yet, as
 * the kernel then refuses the whole world (loka-hcnlh.188), that this world needs, then
 * `All modules…` for the rest, in registry order. */
function modules(cart: { doc: unknown; was: string }) {
  const caps = (cart.doc as Cart).requires?.capabilities ?? {};
  const lack = CAPS.filter(
    (c) =>
      c.key !== 'dev' &&
      Object.hasOwn(INSTALLED.capabilities, c.key) &&
      !Object.hasOwn(caps, c.key),
  );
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
