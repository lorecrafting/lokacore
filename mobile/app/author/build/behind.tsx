// Behind this page (docs/design/build-quiet.html; loka-mgcff.4): all of a room that its page does not say, in one line that
// counts it, shut until pressed.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { MapRoom } from '../../../../kernel/ts/play/map.ts';
import { about } from './about.tsx';
import { day } from './day.tsx';
import { opened, toggle } from './formwrite.ts';
import { counted, happens } from './homes.tsx';
import { known } from './known.ts';
import * as quiet from './quiet.tsx';
import { ghostSheet } from './room.tsx';
import { ghostLines, hidden, others } from './seeas.tsx';

const WORDS = {
  behind: (what: string[]) => `Behind this page: ${what.join(', ') || 'nothing yet'}`,
};
/** Room `room`'s line, there before the map (`r`) has come, so nothing moves when it does. Open, it holds what it
 * counted: the Add `first`, what is not shown now, its other descriptions, its rules and the rest that lives here, the
 * day to come, and the room's own rare parts. */
export function behind(room: string, r: MapRoom | undefined, first: () => ReactNode) {
  const key = `behind ${room}`;
  const all = (at: MapRoom) => [
    <View key="hidden">{ghostLines(known.open, ghostSheet)}</View>,
    others(at.key, () => known.open(`room:${at.key}`)),
    happens(at),
    day(at),
    about(at),
  ];
  return quiet.fold(
    WORDS.behind(r ? [...counted(r), ...hidden()] : ['…']),
    opened.has(key),
    () => toggle(key),
    () => [first(), r && all(r)],
  );
}
