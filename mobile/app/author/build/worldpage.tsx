// A spawn's, a transport's, a building's, a liquid's and a bleed's own page (loka-mgcff.9; the mock-up,
// docs/design/build-quiet.html): the words the player reads there, then what it is in a few sentences whose values change in
// place. A bleed is a path, as it begins, takes and ends. Drawn with quiet.tsx's parts alone.
import type { ReactNode } from 'react';
import { nameless, pathOf, rest, stopAt, wordsAt } from './abilitypage.tsx';
import { lastsSaid, some } from './abilitysaid.ts';
import type { Piece } from './itemsaid.ts';
import { clocked, gap, naming, valueAt, valued, type Made } from './madepage.tsx';
import * as quiet from './quiet.tsx';
import { pairOf, personOf } from './spawn.tsx';
import { told } from './itempage.tsx'; // a cycle: read at render time only
import { buildingSaid, liquidSaid, spawnSaid, takesSaid, transportSaid } from './worldsaid.ts';

const WORDS = {
  travel: 'Edit the words as they travel',
  looks: 'Edit what it looks like',
  other: (n: number) => `Edit how it reads otherwise, ${n}`,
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
    words && words !== '~' && quiet.words(words),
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
export function buildingPage(m: Made, drop: ReactNode): ReactNode[] {
  const { named } = naming(m);
  const others = some(m.whole.variants);
  const is = 'variants locks max_per_owner weathering ruin tags'.split(' ');
  return [
    nameless(m),
    wordsAt(m, ['description'], WORDS.looks),
    ...others.map(
      (o, i) =>
      wordsAt(m, ['variants', i, 'description'], WORDS.other(i + 1), WORDS.if(named('condition', o.when))), // prettier-ignore
    ),
    ...rest(m, 'structures', sayable(m, buildingSaid(m.whole, valued(m), named)), { is, words: ['description'] }, drop), // prettier-ignore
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
  const heard = ['applied', 'refreshed', 'tick', 'expired'].map((k) => ['narration', k]);
  return [
    pathOf([
      stopAt(m, 'applied', WORDS.begins, WORDS.begin, []),
      stopAt(m, 'refreshed', WORDS.again, WORDS.repeat, []),
      stopAt(m, 'tick', WORDS.while, WORDS.tick, when('tick_every', takesSaid)),
      stopAt(m, 'expired', WORDS.ends, WORDS.end, when('duration', lastsSaid)),
    ]),
    ...rest(m, 'bleeds', [WORDS.bleed], { is: [], stops, said: [...heard, ...Object.keys(stops).map((k) => [k])] }, drop), // prettier-ignore
  ];
}
