// The page of a person or an item that has no name yet, or is not in the game (thing.tsx): just made, its file still read, or gone.
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { buildType, space } from '../../book/tokens.ts';
import { ink, standing } from './build.ts';
import { known } from './known.ts';
import { refusal, working } from './roomedit.tsx';

const WORDS = {
  gone: 'Not in the game now. If you did not take it back, see Checks.',
  room: 'New room',
  npc: 'New person',
  item: 'New item',
};
/** Whether the last /story has no such thing, none is being written, and what was just made is refused, not on its way (the
 * server may speak, of its Hold, before it compiles: that message is no answer). */
const gone = (id: string, file?: string) =>
  !file &&
  !!known.story &&
  !working() &&
  (known.born !== id || standing({ diagnostics: known.said }));
/** What titles `key`, written in `file` and called `name` (its key while it has none). */
export const calling = (kind: 'room' | 'npc' | 'item', key: string, name: string, file?: string) =>
  name === key.replaceAll('_', ' ') && !gone(`${kind}:${key}`, file) ? WORDS[kind] : name;
/** In the place of its page: that it is gone, or nothing yet, for the frame to say it loads. */
export const unread = (id: string, file?: string): ReactNode => [
  refusal(),
  gone(id, file) ? (
    <Text
      key="gone"
      style={{ ...buildType.note, color: ink('dim'), paddingHorizontal: space.md }} // mutate-skip: looks
    >
      {WORDS.gone}
    </Text>
  ) : undefined,
];
