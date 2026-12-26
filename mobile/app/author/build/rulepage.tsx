// A rule's own page as it plays (loka-mgcff.8; the mock-up, docs/design/build-quiet.html): its title is when it happens, then
// a path of what must hold and what it does, each a pencil away from the sentence that is pressed word by word
// (sentence.tsx); then how often, where that is said. Drawn with quiet.tsx's parts alone.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { say, told } from '../../../../kernel/ts/play/say.ts';
import { space } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { opened, type Obj } from './formwrite.ts';
import { keyOf } from './saidline.tsx';
import { length } from './abilitysaid.ts';
import { afterFields, areaName } from './homes.tsx'; // a cycle: read at render time only
import type { Piece } from './itemsaid.ts';
import {
  clocked,
  ending,
  followsSaid,
  gap,
  holds,
  part,
  pathsOf,
  runs,
  saying,
  unsaid,
  valued,
  type Made,
} from './madepage.tsx';
import { WORDS as SAID } from './sentence.tsx';
import * as quiet from './quiet.tsx';
import { names } from './sentencepick.tsx';

export const WORDS = {
  when: 'Edit when it happens',
  if: 'Edit only if',
  then: 'Edit what it does',
  often: 'Edit how often',
  title: (on: string) => `When ${on}`,
  none: '…',
};
const PARTS = ['on', 'when', 'steps']; // each a line of its own
const OFTEN = ['once', 'cooldown', 'after', 'silent', 'zone', 'extends'];

/** How often it happens, and where; nothing for one that says none of it. */
export function oftenSaid(d: Obj, v: ReturnType<typeof valued>): Piece[][] {
  const time = (k: string) => [v(length(d[k]), k), clocked(d[k])];
  return [
    ...(d.once ? [['It happens only ', v('once', 'once'), '.']] : []),
    ...(d.cooldown === undefined
      ? []
      : [['It does not happen again for ', ...time('cooldown'), '.']]),
    ...(d.after === undefined ? [] : [['It happens ', ...time('after'), ' later.']]),
    ...(d.zone ? [['It is for every room of ', v(areaName(String(d.zone)), 'zone'), '.']] : []),
    ...(d.silent ? [['It is ', v('quiet', 'silent'), ': it tells the player nothing.']] : []),
    ...followsSaid(d, v),
  ];
}
export const ruleTitle = ({ whole }: Made) =>
  WORDS.title(whole.on ? told(say(whole.on as Obj, names)) : WORDS.none);

/** The last two stops of a rule's path: what must hold, and what it does. `name`: the rule's, on a page of several. */
export const holdsThen = (m: Made, must: boolean, name = ''): quiet.Stop[] => [
  {
    ...{ key: 'if', head: SAID.if },
    children: part(m, 'when', WORDS.if + name, holds(m.whole.when, gap(m, 'when')), false),
  },
  {
    ...{ key: 'then', head: SAID.then },
    children: part(m, 'steps', WORDS.then + name, runs(m, m.whole.steps), must),
  },
];

/** `kind`: what kind of thing it is, under the title as on every page. */
export function rulePage(m: Made, drop: ReactNode, kind?: ReactNode): ReactNode[] {
  const { f, whole } = m;
  const often = oftenSaid(whole, valued(m));
  const places = Object.fromEntries([
    ...PARTS.map((k) => [k, '']),
    // one that names a thing has no line until it is chosen: its field stands among the rest
    ...OFTEN.filter((k) => !['zone', 'extends'].includes(k) || (f.doc[k] ?? whole[k])).map((k) => [k, 'often']), // prettier-ignore
  ]);
  const theirs = [f.doc.extends, f.doc.abstract].some((x) => x !== undefined); // what it does can be another's to write
  const own = PARTS.filter((k) => !theirs || Object.hasOwn(f.doc, k));
  const said = [...own.map((k) => [k]), ...pathsOf(often)];
  const then = !theirs && unsaid(m, whole.steps);
  const when = part(
    m,
    'on',
    WORDS.when,
    [quiet.title(ruleTitle(m)), kind],
    !theirs && !whole.on,
    true,
  );
  return [
    <View key="when" style={!opened.has(keyOf(m.file, ['on'])) && STAYS}>
      {when}
    </View>,
    <View key="path" style={INSET}>
      {quiet.path(holdsThen(m, then))}
    </View>,
    often.length ? saying(m, 'often', WORDS.often, often).line : null,
    afterFields(f.at, f.doc, m.ref),
    ending(m, { places, said }, drop),
  ];
}
/** The title stays over the page however long, as another page's does; open, its fields may be taller than the window. The
 * paper reaches over the margin, where the pencils of what goes under it stand. */
const STAYS = {
  position: 'sticky' as 'relative', // web
  top: 0,
  zIndex: 3,
  backgroundColor: ink('bg'),
  marginHorizontal: space.md - space.page,
  paddingHorizontal: space.page - space.md,
} as const; // mutate-skip: layout
const INSET = { paddingHorizontal: space.md } as const; // mutate-skip: layout
