// size: allow 315, every setting's Add stands with the page that offers it
// The world's settings (loka-mgcff.10; docs/design/build-quiet.html): what it says of itself, a heading and a sentence a part
// (settingssaid.ts), then, shut, what it may also have, and rows (settingsrows.tsx): what the game keeps and leaves out, each
// other field of cartridge.json and its `world` in the part an author looks for it in, the worlds, and the files.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { Shape } from '../../../../kernel/ts/play/generic.ts';
import { shapeOf } from '../../../../kernel/ts/play/generic.ts';
import { space } from '../../book/tokens.ts';
import { foes } from './fits.ts';
import { field } from './form.tsx'; // a cycle: read at render time only
import {
  aim,
  id,
  opened,
  toggle,
  unaim,
  type At,
  type Obj,
  type Ops,
  type Step,
} from './formwrite.ts';
import { load } from './generic.tsx'; // a cycle: read at render time only
import { timed, waitGoes } from './given.ts';
import { full } from './held.ts';
import { heading } from './homes.tsx';
import { addsKey, restKey } from './itempage.tsx';
import { known } from './known.ts';
import { aimed, naming as calling, pathsOf, saying, valued, type Made } from './madepage.tsx';
import { addOne, begin, needsFights } from './mechanic.tsx';
import { setNew } from './newstep.ts';
import { numberRows, WORDS as BALANCE } from './numbers.tsx';
import { foot, words as read } from './quiet.tsx';
import { reveals } from './reveal.ts';
import { row } from './roomedit.tsx';
import { leftSaid } from './rowsaid.ts';
import { keyOf, words } from './saidline.tsx'; // a cycle: read at render time only
import { SETTINGS } from './settingscaptions.ts';
import { card, isOpen, openCard, programmerRow, rowOf, valuesRow } from './settingsrows.tsx';
import { SECTIONS } from './settingssaid.ts';
import { act, greyed, unless } from './sheet.tsx';
import { openTray } from './tray.ts';
import { naming } from './world.tsx';
import { worldRows, WORDS as WORLDS } from './worlds.tsx';
import { files, joined, keeps, leaves } from './worldtab.tsx';

export const FILE = 'cartridge.json';
/** Each part with its fields: cartridge.json's own, then those of its `world`. The first takes any that no part names. */
const PARTS: [name: string, own: string[], world: string[]][] = [
  ['The game', [], []],
  ['Name', ['title'], []],
  ['Time and weather', ['time_policy', 'calendar'], ['bell_cue']],
  ['Stats', [], ['derived', 'carry', 'bands', 'water', 'gear_budget']],
  ['Combat and death', [], ['combat', 'death', 'death_credit', 'theft', 'group']],
  ['Levels', [], ['levelling']],
  ['Movement', [], ['movement', 'mount', 'trails']],
  ['Files', ['id', 'version', 'api_version', 'supported_profiles', 'requires'], []],
];
/** Those with a row of their own words; the rest stand in one. */
const APART = ['The game', 'Name', 'Files'];
export const NAMES = PARTS.map(([name]) => name);
/** Opens part `name`: a field a Checks row still points at, which may have no box, no longer says which part shows. */
export const show = (name: string) => (unaim(aim.key), turnTo(name));
/** Opens part `name`'s card, and so all that no sentence says. */
const turnTo = (name: string) => (openCard(name), void opened.add(restKey(FILE)));
/** The part the field at `path` is in. */
export const partOf = (path: string[]) =>
  PARTS.find(([, own, world]) =>
    path[0] === 'world' ? world.includes(path[1]!) : own.includes(path[0]!),
  )?.[0] ?? NAMES[0]!;
/** The others as the search finds them, by name or by what they set, in the words of their fields (search.tsx). */
export const seekable = () => [
  ...PARTS.filter(([name]) => !APART.includes(name)).map(([label, own, world]) => {
    const said = Object.keys(SETTINGS).filter((k) => partOf(k.split('.')) === label);
    return { label, key: [...own, ...world, ...said.map((k) => SETTINGS[k])].join(' ') };
  }),
  { label: BALANCE.tab, key: [BALANCE.pools, BALANCE.levels, BALANCE.fights].join(' ') },
  { label: WORLDS.tab, key: 'open, start or copy a world' },
];

type Fields = Extract<Shape, { as: 'object' }>;
/** The writes `o` in `world`, which goes with its last field. */
const worldly = (world: Obj | undefined) => (o: Ops) => {
  const [x] = o;
  if (!x || x.path.length !== 2) return o;
  const k = String(x.path[1]);
  const last = !!world && Object.keys(world).every((has) => has === k);
  return x.delete && last ? [{ path: ['world'], delete: true as const }] : o;
};
/** What `at` draws of the object at `path`, `s`: `value`'s fields and those asked for. */
const here = (at: At, path: string[], s: Fields, value: Obj) => (k: string) =>
  Object.hasOwn(value, k) || s.required.includes(k) || reveals().includes(id(at, [...path, k]));
/** Part `name`'s fields of the object at `path`, those with something written. */
function share(at: At, path: string[], s: Fields, value: Obj, name: string) {
  const has = here(at, path, s, value);
  const mine = (k: string) =>
    (path.length || k !== 'world') && has(k) && partOf([...path, k]) === name;
  const pick = (o: Obj) => Object.fromEntries(Object.entries(o).filter(([k]) => mine(k)));
  const node = { type: 'object', properties: pick(s.props), required: s.required.filter(mine) };
  return field(at, path, node, pick(value));
}
/** The settings too many files make up for one field's Add. */
const WHOLE: Record<string, 'fights' | 'death'> = { combat: 'fights', death: 'death' };
/** What a setting begins with: the event a seen theft sends is ours to name, as no part of Build lists events. */
const STARTS: Record<string, Obj> = { theft: { noticed: 'theft_seen' } };
/** The setting `k` of `doc` waits for, `combat` its fights: what a kill sets is read only where there are fights, and
 * water drowns who carries too much for too long (water.ex). */
const waits = (k: string, doc: Obj): string | undefined => {
  const world = (doc.world ?? {}) as Obj;
  if (k === 'death_credit' && !world.combat) return 'combat';
  if (k !== 'water') return undefined;
  if (!world.death) return 'combat';
  return !world.carry ? 'world.carry' : !doc.time_policy ? 'time_policy' : undefined;
};
const NO_CLOCK = 'not while an action takes time, or runs the game’s own wait';
/** The Add of each field of the object at `path` that has nothing written, part `name`'s alone where one is given; its part
 * stands open once it is there. */
function adding(at: At, path: string[], s: Fields, doc: Obj, name?: string) {
  const value = path.length ? ((doc.world ?? {}) as Obj) : doc;
  const has = here(at, path, s, value);
  const start = (k: string) => () => {
    opened.delete(addsKey(FILE));
    opened.add(id(at, [...path, k]));
    turnTo(partOf([...path, k]));
  };
  return Object.keys(s.props)
    .filter((k) => k !== 'world' && !has(k) && (!name || partOf([...path, k]) === name))
    .flatMap((k) => {
      const [name, whole] = [SETTINGS[[...path, k].join('.')] ?? k, WHOLE[k]];
      const wait = path.length ? waits(k, doc) : undefined;
      if (wait === 'combat')
        return greyed(name, needsFights(), `add ${k}`, () => (start('combat')(), begin('fights')));
      if (k === 'death_credit' && !foes().length)
        return greyed(name, 'needs a person with Attack first', `add ${k}`);
      if (wait) return greyed(name, `needs ${SETTINGS[wait]} first`, `add ${k}`);
      if (k === 'time_policy' && timed()) return greyed(name, NO_CLOCK, `add ${k}`);
      if (!whole) return addOne({ ...at, seed: (f) => STARTS[f] ?? at.seed?.(f) }, s, k, name, start(k), path); // prettier-ignore
      return act(`＋ ${name}`, () => (start(k)(), begin(whole)), undefined, `add ${k}`, undefined, whole === 'fights' ? waitGoes() : undefined); // prettier-ignore
    });
}
/** Adds one more line to the ending's words, as its list's own Add does. */
function lineMore(at: At, doc: Obj) {
  const lines = ((doc.world as Obj)?.ending as { afterword?: unknown[] } | undefined)?.afterword;
  const path = ['world', 'ending', 'afterword'];
  const add = () => {
    opened.delete(addsKey(FILE));
    void setNew(at, [...path, lines!.length], { prose: '~' });
  };
  return lines
    ? [unless(full(FILE, path), '＋ Another afterword line', add, 'add afterword line')]
    : [];
}
/** What the world plays by, one sentence a section, and the paths those have. */
function sections(m: Made, doc: Obj) {
  const { named, leads } = calling(m);
  const parts = SECTIONS.map(
    ([name, say]) => [name, say(doc, valued(m), named).filter((p) => p.length)] as const,
  ).filter(([, said]) => said.length);
  const lines = parts.flatMap(([n, p]) => [
    <View key={n}>{heading(n)}</View>,
    saying(m, n, `Edit ${n.toLowerCase()}`, p, { leads }).line,
  ]);
  return { lines: [...lines, ...afterword(m, doc)], said: pathsOf(parts.flatMap(([, p]) => p)) };
}
/** The words the ending leaves the player with, each line under its own pencil. */
const afterword = ({ f }: Made, doc: Obj): ReactNode[] =>
  ((doc.world as Obj)?.ending as { afterword?: unknown[] } | undefined)?.afterword?.flatMap(
    (_, i) => [
      !i && <View key="Ending">{heading('Ending')}</View>,
      <View key={`afterword ${i}`}>
        {
          words(
            { file: FILE, f },
            ['world', 'ending', 'afterword', i],
            `Edit afterword line ${i + 1}`,
            read,
          ).line
        }
      </View>,
    ],
  ) ?? [];
const POOLS = ['world', 'death', 'restore'];
/** What would be drawn with nothing to do there: a clock with no other to pick, and a group whose every field is `said`. */
const idle = (doc: Obj, said: (string | number)[][]) => [
  ...((doc.time_policy as Obj)?.profile === 'real_elapsed' ? [['time_policy', 'profile']] : []),
  ...(['hp', 'mv'].every((k) => said.some((p) => p.join() === [...POOLS, k].join())) ? [POOLS] : []), // prettier-ignore
];
const fold = (key: string, body: () => ReactNode) => ({
  ...{ open: opened.has(key), turn: () => toggle(key), body },
});
/** Where the fields of `world` are drawn, those `hide` names left to their sentences. */
const worldAt = (m: Made, hide: string[]) => ({
  ...{ ...m.f.at, hide, flush: true as const, seed: undefined, mech: undefined },
  pair: worldly(m.whole.world as Obj | undefined),
});
/** Shows the part of the field a Checks row aimed at, unless a sentence of `said` has it. */
function turnToAimed(m: Made, said: (string | number)[][]) {
  if (aim.due && aim.key.startsWith(`${FILE}:`) && !said.some((p) => aimed(m, p)))
    turnTo(partOf(JSON.parse(aim.key.slice(FILE.length + 1))));
}
/** Lets the player line up moves, in a world of fights without any; `w`: the world's fields. */
function movesMore(at: At, doc: Obj, w: Fields) {
  const path = ['world', 'combat'];
  const combat = (doc.world as Obj)?.combat;
  const [s] = shapeOf(w.props.combat, combat, at.defs, at.seen);
  if (!combat || s.as !== 'object' || Object.hasOwn(combat, 'queue')) return [];
  const first = () => {
    opened.delete(addsKey(FILE));
    openTray(keyOf(FILE, ['Fights', '', ...path, 'queue']));
  };
  return addOne(at, s, 'queue', SETTINGS['world.combat.queue']!, first, path);
}
/** cartridge.json's page. `read` reads a root file's doc. */
export function settings(
  at: At,
  root: Obj,
  doc: Obj,
  read: (file: string) => unknown,
  drop?: ReactNode,
) {
  const [s] = shapeOf(root, doc, at.defs, at.seen);
  if (s.as !== 'object') return field(at, [], root, doc);
  const f = { at: naming(read)(at), doc, props: s.props, need: s.required };
  const m: Made = { file: FILE, f, whole: doc, unread: false };
  const { lines, said } = sections(m, doc);
  turnToAimed(m, said);
  const world = (doc.world ?? {}) as Obj;
  const [w] = shapeOf(s.props.world, world, at.defs, at.seen);
  const hide = [...(at.hide ?? []), ...[...said, ...idle(doc, said)].map((p) => id(at, p))]; // a sentence has them
  const inWorld = worldAt(m, hide);
  const chips = (name?: string) => [...adding(at, [], s, doc, name), ...(w.as === 'object' ? adding(inWorld, ['world'], w, doc, name) : [])]; // prettier-ignore
  const part = (name: string) => () => [
    <View key={name}>
      {share({ ...at, hide }, [], s, doc, name)}
      {w.as === 'object' && (
        <View style={{ paddingHorizontal: space.md }}>
          {share(inWorld, ['world'], w, world, name)}
        </View>
      )}
    </View>,
    <View key="adds" style={row}>
      {chips(name)}
    </View>,
  ];
  const adds = [...lineMore(inWorld, doc), ...(w.as === 'object' ? movesMore(inWorld, doc, w) : []), ...chips()]; // prettier-ignore
  return [
    ...lines,
    foot(
      adds.length ? fold(addsKey(FILE), () => <View style={row}>{adds}</View>) : undefined,
      fold(restKey(FILE), () => rows(doc, more(at, doc, hide), part, drop)),
    ),
  ];
}
const small = (words: string) => words[0]!.toLowerCase() + words.slice(1);
/** Where each field of `doc` is that has something written. */
const written = (doc: Obj) =>
  [...Object.keys(doc).map((k) => [k]), ...Object.keys(doc.world ?? {}).map((k) => ['world', k])] // prettier-ignore
    .filter((p) => p.join() !== 'world');
/** The fields the first part has that something is written in, in words, those of `hide` left to their sentences. */
const more = (at: At, doc: Obj, hide: string[]) =>
  written(doc)
    .filter((p) => partOf(p) === NAMES[0] && !hide.includes(id(at, p)))
    .map((p) => SETTINGS[p.join('.')])
    .filter((words) => words !== undefined)
    .map(small);
/** What is typed in the card `name` of `doc` and not saved, its words in text.json too, said while it is shut. */
const leftIn = (doc: Obj) => (name: string) => {
  const has = (key: unknown) =>
    written(doc).some((p) => partOf(p) === name && JSON.stringify(p.reduce<any>((v, k) => v[k], doc)).includes(JSON.stringify(key))); // prettier-ignore
  const its = (file: string, path: Step[]) =>
    file === FILE ? partOf(path.map(String)) === name : file === 'text.json' && has(path[0]);
  return isOpen(name) ? '' : leftSaid(its);
};
/** Everything else, a sentence a row: the game, what it plays by, the worlds, and last the files. */
function rows(doc: Obj, also: string[], part: (name: string) => () => ReactNode, drop: ReactNode) {
  const cart = load(FILE);
  const [first] = NAMES as [string];
  const left = leftIn(doc);
  const set = (words: string) => ({ ...card(words, first), key: words }); // each its own value, the one card
  const parts = NAMES.filter((n) => !APART.includes(n)).map((n) => [n, part(n)] as const);
  return [
    heading('The game'),
    rowOf('name', ['It is called ', card(String(doc.title), 'Name'), `.${left('Name')}`], {
      Name: part('Name'),
    }),
    (also.length || left(first) || isOpen(first)) &&
      rowOf(
        'more',
        [
          'Also set: ',
          ...joined(also.length ? also.map(set) : [set('nothing more')]),
          `.${left(first)}`,
        ],
        { [first]: part(first) },
      ),
    keeps(load),
    cart && leaves(cart, load),
    heading('The rest'),
    valuesRow(
      'rest',
      { ...Object.fromEntries(parts), [BALANCE.tab]: () => numberRows(known.story?.hash) },
      left,
    ),
    heading(WORLDS.tab),
    ...worldRows(),
    programmerRow(
      `For a programmer: key ${doc.id}, version ${doc.version}, format ${doc.api_version}, file ${FILE}.${left('Files')}`,
      'Change',
      { Files: () => [part('Files')(), files(load), drop] },
    ),
  ];
}
