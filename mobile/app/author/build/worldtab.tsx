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
/** The definitions of `kind` the author's files have, an area's one file too. */
const own = (kind: string) =>
  known.nodes.filter(
    (n) => n.kind === kind && (known.files[n.ref] ?? known.story?.bundled?.[n.ref]),
  );
/** The definitions of `kind`, a row each: the pressed one's fields under it. */
const listed = (kind: string) => () =>
  own(kind).map(({ ref }) => {
    const key = `kept ${ref}`;
    const file = known.files[ref]; // none: its area's one file has it, and opens
    return (
      <View key={key}>
        <View style={row}>
          {act(
            brings(ref) ?? oneName(ref, known.files, known.story, known.rooms),
            () => (file ? toggle(key) : known.open(`def:${known.story?.bundled?.[ref]}`)),
            file ? opened.has(key) : undefined,
            key,
          )}
        </View>
        {file && opened.has(key) && within(file)}
      </View>
    );
  });
/** How many things of each mechanic, by its capability, the world keeps, turned on or not. */
const kept = (read: Read) => ({
  fact: many(read, 'facts.json', 'facts'),
  resource: many(read, 'resources.json', 'resources'),
  attribute: many(read, 'attributes.json', 'attributes'),
  emote: own('emote').length,
});
/** What the game keeps, each a count that opens it; a file that is there and empty is still said. */
export function keeps(read: Read) {
  const n = kept(read);
  const parts = [
    [n.fact, 'fact', undefined],
    [n.resource, 'pool', () => within('resources.json')],
    [n.attribute, 'attribute', () => within('attributes.json')],
    [own('replenish').length, 'restock', listed('replenish')],
    [n.emote, 'ambient line', listed('emote')],
  ] as const;
  const file = { fact: 'facts.json', pool: 'resources.json', attribute: 'attributes.json' } as Record<string, string>; // prettier-ignore
  const there = parts.filter(([n, one]) => n || (file[one] && read(file[one])));
  const words = many(read, 'text.json');
  if (!there.length && !words) return null;
  const said = there.map(([n, one, body]) => {
    const text = n ? times(n, one) : `no ${one}s`;
    return body
      ? card(text, one)
      : { text, key: one, open: false, press: () => known.open('facts') };
  });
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
/** What the cartridge lacks, in words, and the turning on of each; one it keeps things of is not said to be left out. */
export function leaves(cart: { doc: unknown; was: string }, read: Read) {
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
  const n: Record<string, number> = kept(read);
  const named = (has: boolean) =>
    [...first, ...rest].filter((c) => !!n[c.key] === has).map((c) => HAS[c.key]!);
  const [out, off] = [named(false), named(true)];
  const said = [
    ...(out.length ? [`leaves out ${list(out)}`] : []),
    ...(off.length ? [`has not turned on the ${list(off)} it keeps`] : []),
  ];
  return rowOf('leaves', [`It ${said.join(', and ')}. `, card(WORDS.on)], {
    [WORDS.on]: () => (
      <View style={row}>
        {[...first, ...rest].map((c) => act(HAS[c.key]!, on(c), undefined, `on ${c.key}`))}
      </View>
    ),
  });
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
