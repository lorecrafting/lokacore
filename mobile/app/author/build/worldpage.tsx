// A spawn's, a transport's, a building's, a liquid's and a bleed's own page (loka-mgcff.9; the mock-up,
// docs/design/build-quiet.html): the words the player reads there, then what it is in a few sentences whose values change in
// place. A bleed is a path, as it begins, takes and ends. Drawn with quiet.tsx's parts alone.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { nameless, pathOf, rest, stopAt, wordsAt } from './abilitypage.tsx';
import { lastsSaid, some } from './abilitysaid.ts';
import { deep } from './first.tsx';
import { id, opened } from './formwrite.ts';
import type { Piece } from './itemsaid.ts';
import { aimed, clocked, gap, naming, told, valueAt, valued, type Made } from './madepage.tsx';
import * as quiet from './quiet.tsx';
import { keyOf } from './saidline.tsx';
import { pairOf, personOf } from './spawn.tsx';
import { openTray } from './tray.ts';
import { buildingSaid, liquidSaid, spawnSaid, takesSaid, transportSaid } from './worldsaid.ts';

const WORDS = {
  travel: 'Edit the words as they travel',
  looks: 'Edit what it looks like',
  other: 'Edit how it reads otherwise',
  if: (when: string) => `If ${when}:`,
  begins: 'It begins',
  begin: 'Edit how it begins',
  again: 'When a hit starts it again',
  repeat: 'Edit what they read when it starts again',
  while: 'While it lasts',
  tick: 'Edit what it takes',
  ends: 'It ends',
  end: 'Edit how it ends',
  bleed: ['A bleed. Only the player has it, and a new hit starts how long it lasts again.'],
};

/** `said` without the sentences a pattern, or what its pattern still gives, leaves with nothing to say. */
function sayable(m: Made, said: Piece[][]) {
  if (!m.unread) return said;
  const missing = (p: Piece) =>
    typeof p !== 'string' && 'path' in p && valueAt(m.whole, p.path) === undefined;
  return said.filter(
    (s) => !s.some(missing) || s.some((p) => typeof p !== 'string' && !missing(p)),
  );
}

export function spawnPage(m: Made, drop: ReactNode): ReactNode[] {
  const { whole } = m;
  const { second } = pairOf(whole);
  // the words are the person's, whose page changes them
  const words = told(m.f.at, personOf(whole.npc)?.[1].description);
  const said = sayable(m, spawnSaid(whole, second, valued(m), naming(m).named, clocked));
  const is = 'npc area home cap day_target night_target night_start night_end replacement_delay wander_interval birth_when wander_when chance floor item corpse'; // prettier-ignore
  return [
    words && words !== '~' && quiet.line('words', false, undefined, quiet.words(words)),
    ...rest(m, 'populations', said, { is: is.split(' ') }, drop),
  ];
}
export function transportPage(m: Made, drop: ReactNode): ReactNode[] {
  const said = sayable(m, transportSaid(m.whole, valued(m), naming(m).named));
  const is = 'room detail destination reverse fare currency recipient recovery_rooms action'.split(' '); // prettier-ignore
  return [
    nameless(m),
    wordsAt(m, ['narration'], WORDS.travel),
    ...rest(m, 'transports', said, { is, words: ['narration'] }, drop),
  ];
}
/** How it reads otherwise, each when and its words; changed in one list. A pattern's is its own page's to change. */
function variants(m: Made) {
  const path = ['variants'];
  const key = keyOf(m.file, path);
  if (aimed(m, path)) opened.add(key);
  const all = some(m.whole.variants);
  all.forEach((_, i) => opened.add(id(m.f.at, ['variants', i]))); // each stands open in the list
  const list = opened.has(key) && deep(m.f, path, 'open'); // none until Add's first is written
  if (list) {
    const line = quiet.line(WORDS.other, true, () => openTray(), list);
    return [<View key="variant 0">{line}</View>]; // the first line's place, so its pencil keeps the focus
  }
  const turn = 'variants' in m.f.doc ? () => openTray(key) : undefined;
  const { named } = naming(m);
  return all.map((o, i) => (
    <View key={`variant ${i}`}>
      {quiet.line(WORDS.other, false, turn, [
        <View key="if">{quiet.sentence([WORDS.if(named('condition', o.when))], false)}</View>,
        <View key="words">{quiet.words(told(m.f.at, o.description) ?? '…')}</View>,
      ])}
    </View>
  ));
}
export function buildingPage(m: Made, drop: ReactNode): ReactNode[] {
  const { named } = naming(m);
  const is = 'locks max_per_owner weathering ruin tags'.split(' ');
  return [
    nameless(m),
    wordsAt(m, ['description'], WORDS.looks),
    variants(m),
    ...rest(m, 'structures', sayable(m, buildingSaid(m.whole, valued(m), named)), { is, words: ['description', 'variants'] }, drop), // prettier-ignore
  ];
}
export function liquidPage(m: Made, drop: ReactNode): ReactNode[] {
  const said = sayable(m, liquidSaid(m.whole, valued(m), naming(m).named));
  const is = 'unit_label drink_amount grams_per_unit amount resource applies cures'.split(' ');
  return [nameless(m), ...rest(m, 'liquids', said, { is }, drop)];
}
export function bleedPage(m: Made, drop: ReactNode): ReactNode[] {
  const { whole } = m;
  const v = valued(m);
  /** When, `said` of field `k`; its pattern's while that is not known. */
  const when = (k: string, said: typeof lastsSaid) =>
    whole[k] === undefined && gap(m, k) ? [gap(m, k)!] : said(whole, v, clocked);
  const stops = { tick_every: 'tick', hp_loss: 'tick', duration: 'expired' };
  return [
    pathOf([
      stopAt(m, 'applied', WORDS.begins, WORDS.begin, []),
      stopAt(m, 'refreshed', WORDS.again, WORDS.repeat, []),
      stopAt(m, 'tick', WORDS.while, WORDS.tick, when('tick_every', takesSaid)),
      stopAt(m, 'expired', WORDS.ends, WORDS.end, when('duration', lastsSaid)),
    ]),
    ...rest(m, 'bleeds', [WORDS.bleed], { is: [], stops, said: ['narration', ...Object.keys(stops)].map((k) => [k]) }, drop), // prettier-ignore
  ];
}
