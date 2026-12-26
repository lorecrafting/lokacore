// A service's, a door's and a topic's own page (loka-mgcff.23; docs/design/build-quiet.html), as worldpage.tsx draws a
// transport's: the words the player reads there, then what it is in a few sentences whose values change in place.
import type { ReactNode } from 'react';
import { nameless, rest, wordsAt } from './abilitypage.tsx';
import type { Obj } from './abilitysaid.ts';
import { given } from './given.ts';
import type { Piece } from './itemsaid.ts';
import { known } from './known.ts';
import { clocked, inShort, naming, valued, type Made } from './madepage.tsx';
import { barrierSaid, serviceSaid, topicSaid } from './servicesaid.ts';
import { sayable } from './worldpage.tsx';

const WORDS = {
  used: 'Edit the words when it is used',
  nowhere: 'It is on no way and no item yet.',
};

export function servicePage(m: Made, drop: ReactNode): ReactNode[] {
  const said = sayable(m, serviceSaid(m.whole, valued(m), naming(m).named, inShort, clocked));
  // a price of none is not said, so it is under Everything else
  const is = `provider benefit${m.whole.price === 0 ? '' : ' currency price'}`.split(' ');
  return [
    nameless(m),
    wordsAt(m, ['narration'], WORDS.used),
    ...rest(m, 'services', said, { is, words: ['narration'] }, drop),
  ];
}

/** The rooms a door stands between, or the item it is the lid of. */
function whereSaid(m: Made): Piece[][] {
  const { named } = naming(m);
  const key = m.ref?.split('/').at(-1);
  if (!key) return []; // a pattern, or one the story has not listed yet
  const doors = known.rooms.flatMap((r) =>
    r.exits.filter((e) => e.barrier === key).map((e) => [r.key, e.to].sort().join(' ')),
  );
  const items = Object.entries((given?.canon()?.items ?? {}) as Record<string, Obj>);
  const lids = items.filter(([, i]) => i.barrier?.key === key);
  if (!doors.length && !lids.length) return !m.unread ? [[WORDS.nowhere]] : [];
  return [
    ...[...new Set(doors)].map((two) => {
      const [a, b] = two.split(' ').map((r) => named('room', r));
      return ['It stands between ', a!, ' and ', b!, '.'];
    }),
    ...lids.map(([i]) => ['It is the lid of ', named('item', i.split('/').at(-1)), '.']),
  ];
}
export function barrierPage(m: Made, drop: ReactNode): ReactNode[] {
  const said = [...whereSaid(m), ...sayable(m, barrierSaid(m.whole, valued(m), naming(m).named))];
  const is = 'initial key_item opens_when tags'.split(' ');
  return [nameless(m), ...rest(m, 'barriers', said, { is }, drop)];
}

export function topicPage(m: Made, drop: ReactNode): ReactNode[] {
  const said = sayable(m, topicSaid(m.whole, valued(m), naming(m).named));
  return [nameless(m), ...rest(m, 'topics', said, { is: ['fact'] }, drop)];
}
