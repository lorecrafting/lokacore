// What World settings says the game keeps and leaves out (settings.tsx; loka-mgcff.19): its facts, pools, attributes,
// restocks and ambient lines, then, in words, each capability cartridge.json lacks, those this world's kinds need first
// (audit F11.5).
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { blocked, INSTALLED } from '../../../../kernel/ts/play/allowed.ts';
import { addable } from '../../../../kernel/ts/play/card.ts';
import { nodeOf } from '../../../../kernel/ts/play/keys.ts';
import REGISTRY from '../../../../kernel/ts/play/registry.json' with { type: 'json' };
import CAPS from '../../../../protocol/capability_registry.json' with { type: 'json' };
import { opened, toggle } from './formwrite.ts';
import { brings } from './homes.tsx';
import { known } from './known.ts';
import { HAS } from './mechanic.tsx';
import { times } from './personsaid.ts';
import { oneName } from './refs.ts';
import { ed, row, run } from './roomedit.tsx';
import { card, rowOf } from './settingsrows.tsx';
import { list } from './settingssaid.ts';
import { act, sheets } from './sheet.tsx';

export const WORDS = { on: 'Turn one on' };
type Read = (file: string) => { doc: unknown; was: string } | undefined;
type Cart = { requires?: { capabilities?: object } };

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

/** How many `field` of root file `file` there are. */
const many = (read: Read, file: string, field?: string) => {
  const doc = read(file)?.doc as Record<string, object> | undefined;
  return Object.keys((field ? doc?.[field] : doc) ?? {}).length;
};
/** `file`'s own sheet, in a card: less its last line, which names the file. */
const within = (file: string) => less(sheets.def!.body(file));
const less = (n: ReactNode): ReactNode =>
  Array.isArray(n) ? n.map(less) : (n as { key?: string } | null)?.key === 'source' ? null : n;
/** The definitions of `kind`, a row each: the pressed one's fields under it. */
const listed = (kind: string) => () =>
  known.nodes
    .filter((n) => n.kind === kind && known.files[n.ref])
    .map(({ ref }) => {
      const key = `kept ${ref}`;
      return (
        <View key={key}>
          <View style={row}>
            {act(
              brings(ref) ?? oneName(ref, known.files, known.story, known.rooms),
              () => toggle(key),
              opened.has(key),
              key,
            )}
          </View>
          {opened.has(key) && within(known.files[ref]!)}
        </View>
      );
    });
/** What the game keeps, each a count that opens it. */
export function keeps(read: Read) {
  const own = (kind: string) => known.nodes.filter((n) => n.kind === kind && known.files[n.ref]).length; // prettier-ignore
  const facts = many(read, 'facts.json', 'facts');
  const parts = [
    [facts, 'fact', undefined],
    [many(read, 'resources.json', 'resources'), 'pool', () => within('resources.json')],
    [many(read, 'attributes.json', 'attributes'), 'attribute', () => within('attributes.json')],
    [own('replenish'), 'restock', listed('replenish')],
    [own('emote'), 'ambient line', listed('emote')],
  ] as const;
  const there = parts.filter(([n]) => n);
  const words = many(read, 'text.json');
  if (!there.length && !words) return null;
  const said = there.map(([n, one, body]) =>
    body
      ? card(times(n, one), one)
      : { text: times(n, one), key: one, open: false, press: () => known.open('facts') },
  );
  const last = words ? [`its own words for ${times(words, 'line')}`] : [];
  return rowOf(
    'keeps',
    ['It keeps ', ...joined([...said, ...last]), '.'],
    Object.fromEntries(there.flatMap(([, one, body]) => (body ? [[one, body]] : []))),
  );
}
/** `parts` with `, ` and `and` between. */
export const joined = <T,>(parts: (string | T)[], and = ' and ') =>
  parts.flatMap((p, i) => (i ? [i === parts.length - 1 ? and : ', ', p] : [p]));

const capsOf = (doc: unknown) => (doc as Cart).requires?.capabilities ?? {};
/** The modules cartridge `doc` lacks: not `dev` (loka-hcnlh.65), nor one no kernel rule runs yet, as the kernel then
 * refuses the whole world (loka-hcnlh.188). */
export const lacking = (doc: unknown) =>
  CAPS.filter(
    (c) =>
      c.key !== 'dev' &&
      Object.hasOwn(INSTALLED.capabilities, c.key) &&
      !Object.hasOwn(capsOf(doc), c.key),
  );
/** What the cartridge lacks, in words, and the turning on of each. */
export function leaves(cart: { doc: unknown; was: string }) {
  const lack = lacking(cart.doc);
  if (!lack.length) return null;
  const need = needed(capsOf(cart.doc));
  const [first, rest] = [lack.filter((c) => need.has(c.key)), lack.filter((c) => !need.has(c.key))];
  const on = (c: (typeof CAPS)[number]) => () =>
    void run(() =>
      ed.change([
        'cartridge.json',
        cart.was,
        [{ path: ['requires', 'capabilities', c.key], value: c.version }],
      ]),
    );
  return rowOf(
    'leaves',
    [`It leaves out ${list([...first, ...rest].map((c) => HAS[c.key]!))}. `, card(WORDS.on)],
    {
      [WORDS.on]: () => (
        <View style={row}>
          {[...first, ...rest].map((c) => act(HAS[c.key]!, on(c), undefined, `on ${c.key}`))}
        </View>
      ),
    },
  );
}
/** The files no page shows but by their fields: the words by key, and each area kept in one file. */
export const files = (read: Read) => (
  <View key="files" style={row}>
    {[
      ...(read('text.json') ? ['text.json'] : []),
      ...new Set(Object.values(known.story?.bundled ?? {})),
    ].map((f) => act(f, () => known.open(`def:${f}`)))}
  </View>
);
