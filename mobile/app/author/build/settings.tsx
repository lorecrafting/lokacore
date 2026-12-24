// The world's settings as pages (docs/design/build-open-page.md, World; slice 19): cartridge.json's fields and its `world`'s,
// each in the part an author looks for it in, one shown at a time. Pools and Attributes are files of their own.
import { View } from 'react-native';
import type { Shape } from '../../../../kernel/ts/play/generic.ts';
import { shapeOf } from '../../../../kernel/ts/play/generic.ts';
import { space } from '../../book/tokens.ts';
import { field } from './form.tsx'; // a cycle: read at render time only
import { aim, opened, unaim, type At, type Obj, type Ops } from './formwrite.ts';
import { known } from './known.ts';
import { row } from './roomedit.tsx';
import { act, tabbed } from './sheet.tsx';
import { naming } from './world.tsx';

export const FILE = 'cartridge.json';
/** Each part with its fields: cartridge.json's own, then those of its `world`. The first takes any that no part names. */
const PARTS: [name: string, own: string[], world: string[]][] = [
  ['The game', [], []],
  ['Time and weather', ['time_policy', 'calendar'], ['bell_cue']],
  ['Stats', [], ['derived', 'carry', 'bands', 'water', 'gear_budget']],
  ['Combat and death', [], ['combat', 'death', 'death_credit', 'theft', 'group']],
  ['Levels', [], ['levelling']],
  ['Movement', [], ['movement', 'mount', 'trails']],
];
const STATS: [name: string, file: string][] = [['Pools', 'resources.json'], ['Attributes', 'attributes.json']]; // prettier-ignore
export const NAMES = PARTS.map(([name]) => name);
const keyOf = (name: string) => `settings ${name}`; // in the sheet's open set, so a reload keeps it
/** Picks part `name`: a field a Checks row still points at, which may have no box, no longer says which part shows. */
export const show = (name: string) => (unaim(aim.key), turnTo(name));
function turnTo(name: string) {
  for (const n of NAMES) opened.delete(keyOf(n));
  opened.add(keyOf(name));
}
/** The part shown. */
const shown = () => NAMES.find((n) => opened.has(keyOf(n))) ?? NAMES[0]!;
/** The part the field at `path` is in. */
export const partOf = (path: string[]) =>
  PARTS.find(([, own, world]) =>
    path[0] === 'world' ? world.includes(path[1]!) : own.includes(path[0]!),
  )?.[0] ?? NAMES[0]!;

type Fields = Extract<Shape, { as: 'object' }>;
/** `s`'s fields that are in part `name`, as a node of their own, and `value`'s. */
function share(s: Fields, value: Obj, name: string, under: string[]) {
  const mine = (k: string) => (under.length || k !== 'world') && partOf([...under, k]) === name;
  const pick = (o: Obj) => Object.fromEntries(Object.entries(o).filter(([k]) => mine(k)));
  const node = { type: 'object', properties: pick(s.props), required: s.required.filter(mine) };
  return [node as Obj, pick(value)] as const;
}
/** The writes `o` in `world`, which starts with the first field given it and goes with its last. */
const worldly = (world: Obj | undefined) => (o: Ops) => {
  const [x] = o;
  if (!x || x.path.length !== 2) return o;
  const k = String(x.path[1]);
  if (!world && !x.delete) return [{ path: ['world'], value: { [k]: x.value } }];
  const last = !!world && Object.keys(world).every((has) => has === k);
  return x.delete && last ? [{ path: ['world'], delete: true as const }] : o;
};
/** cartridge.json's page: its parts' names, then one's fields. `read` reads a root file's doc. */
export function settings(at: At, root: Obj, doc: Obj, read: (file: string) => unknown) {
  if (aim.due && aim.key.startsWith(`${FILE}:`))
    turnTo(partOf(JSON.parse(aim.key.slice(FILE.length + 1)))); // a Checks row's field
  const [s] = shapeOf(root, doc, at.defs, at.seen);
  if (s.as !== 'object') return field(at, [], root, doc);
  const world = (doc.world ?? {}) as Obj;
  const inWorld = {
    ...naming(read)(at),
    flush: true as const,
    pair: worldly(doc.world as Obj | undefined),
  };
  const [w] = shapeOf(s.props.world, world, at.defs, at.seen);
  const name = shown();
  return [
    <View key="parts" style={row}>
      {NAMES.map((n) => tabbed(n, () => (show(n), known.redraw()), undefined, n === name))}
    </View>,
    <View key={name}>
      {field(at, [], ...share(s, doc, name, []))}
      {w.as === 'object' && (
        <View style={{ paddingHorizontal: space.md }}>
          {field(inWorld, ['world'], ...share(w, world, name, ['world']))}
        </View>
      )}
      {name === 'Stats' && (
        <View style={row}>
          {STATS.filter(([, file]) => read(file)).map(([label, file]) =>
            act(label, () => known.open(`def:${file}`)),
          )}
        </View>
      )}
    </View>,
  ];
}
