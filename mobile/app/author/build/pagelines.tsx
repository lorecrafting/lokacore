// A `.cut` page of many lines in Build (loka-hcnlh.51): the page keeps its own key, and each of its
// lines is a press of its own that opens that one line (/line anchors a page at the line it is asked).
import type { ReactNode } from 'react';
import { Text } from 'react-native';

export const PAGE = /^scene\.\w+\.steps\.(\d+)\.text$/; // a `.cut` page, compiled to its scene's steps
const many = (key: string, words?: string) => PAGE.test(key) && !!words?.includes('\n');

/** The words /line is asked for: a many-line page's line `i`, else the key's whole words. */
export const lineOf = (key: string, words: string, i: number) =>
  many(key, words) ? (words.split('\n')[i] ?? '') : words;

/** A many-line page's words once its line `i` is `line`, the others kept: what the Book shows of the
 * key at once (kernel/ts/play/told.ts). None for any other key: its one line is the words. */
export const withLine = (
  key: string,
  words: string | undefined,
  i: number | undefined,
  line: string,
) =>
  many(key, words)
    ? words!
        .split('\n')
        .map((l, n) => (n === i ? line : l))
        .join('\n')
    : undefined;

/** Enter or Space on the line itself: a link's own key bubbles up from inside and is not ours. */
const keyed = (press: () => void) => (e: KeyboardEvent) =>
  e.target === e.currentTarget &&
  (e.key === 'Enter' || e.key === ' ') &&
  (e.preventDefault(), press());
/** A line's press that opens its field, `said` its words as read aloud. */
export const pressed = (said: string, marked: boolean, run: () => void) => ({
  accessibilityRole: 'button' as const,
  accessibilityLabel: `${said}${marked ? ', unconfirmed' : ''}, edit`,
  onPress: run,
  ...({ onKeyDown: keyed(run) } as object), // web Text has no key press
});

/** A many-line page's drawn lines, each its own Text: a press that opens it (`edit(i)`), or the
 * open field `[i, field]` in place of line `i`. `walk(i)` is line i's ref: the walk keys land on it. */
export function rows(
  shown: string,
  marked: boolean,
  edit: (i: number) => void,
  walk: (i: number) => (n: never) => void,
  [at, field]: readonly [number?, ReactNode?] = [], // none open
) {
  return shown.split('\n').flatMap((w, i) => [
    i > 0 && '\n',
    <Text key={i} ref={walk(i)} {...(i === at ? {} : pressed(w, marked, () => edit(i)))}>
      {i === at ? field : w}
    </Text>,
  ]);
}
