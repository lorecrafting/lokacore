// The page of a person or an item that has no name yet, or is not in the game (thing.tsx): just made, its file still read, or gone.
import type { ReactNode } from 'react';
import { Text } from 'react-native';
import { space, type } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { known } from './known.ts';
import { refusal, working } from './roomedit.tsx';

const WORDS = {
  gone: 'Not in the game now. If you did not take it back, see Checks.',
  npc: 'New person',
  item: 'New item',
};
/** Whether the last /story, with no write on its way, has no such thing. */
const gone = (file?: string) => !file && !!known.story && !working();
/** What titles `key`, written in `file` and called `name` (its key while it has none). */
export const calling = (kind: 'npc' | 'item', key: string, name: string, file?: string) =>
  name === key && !gone(file) ? WORDS[kind] : name;
/** In the place of its page: that it is gone, or nothing yet, for the frame to say it loads. */
export const unread = (file?: string): ReactNode => [
  refusal(),
  gone(file) ? (
    <Text
      key="gone"
      style={{ ...type.small, color: ink('dim'), paddingHorizontal: space.md }} // mutate-skip: looks
    >
      {WORDS.gone}
    </Text>
  ) : undefined,
];
