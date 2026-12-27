import { Children, type ComponentProps, type ReactNode } from 'react';
import { Text } from 'react-native';
import { type } from './tokens.ts';
type Props = ComponentProps<typeof Text>;
/** A walk by a way; none by one the player is not shown. */
export type Walk = (dir: string) => (() => void) | undefined;
/**
 * The one author seam into the Book (docs/rnd/in-game-builder-mode-2026-11-19.md §6.2, owner ruling 2):
 * the builder (author/build/seam.ts) sets `line`, only in the author preview, to see each line and add
 * props to its own Text, never a wrapper. A release never sets it: one property read per line. Lint
 * mobile-book-author-seam keeps every other Book file off it.
 */
const authorSeam: {
  line?: (p: Props, key?: string) => Props;
  ways?: (map: ReactNode, walk: Walk) => ReactNode | undefined;
  beside?: (ids: string[]) => ReactNode;
  under?: (ids?: string[]) => ReactNode;
  still?: (pressed: unknown) => boolean;
  thing?: (id: string) => ReactNode;
  reopen?: () => string | undefined;
} = {};
export { authorSeam };
/** The footer's small map with what the builder draws around it; undefined in play and in a release.
 * `walk`: the footer's own walk by a way, none by one the player is not shown. */
export const aroundMap = (map: ReactNode, walk: Walk) => authorSeam.ways?.(map, walk);
/** What the builder draws beside the sentence that names `ids` in the page's list, under it, and under that list; as
 * above. */
export const besideList = (ids: string[]) => authorSeam.beside?.(ids);
export const underList = (ids?: string[]) => authorSeam.under?.(ids);
/** What the builder draws at the end of a person's or an item's own page; as above. */
export const underThing = (id: string) => authorSeam.thing?.(id);
/** The item whose page was open when the builder's own write reloaded the game; none in play and in a release. */
export const reopened = () => authorSeam.reopen?.();
/** A press on what the builder draws on the page: its page does not follow its end for it. */
export const staysPut = (pressed: unknown) => !!authorSeam.still?.(pressed);
// The owner's `~` (words still to write) as a word of its own: never shown, in play or Build (ruling 9,
// owner 2026-12-10 "no ~ anywhere"). A ruled gap stands in; the builder's marks after it stay.
const MARK = /(?<![\p{L}\p{N}])~(?![\p{L}\p{N}])/gu;
const RULED = { textDecorationLine: type.named.textDecorationLine }; // a name's underline, solid
const gap = (i: number) => (
  <Text key={`unwritten${i}`} style={RULED} role="img" accessibilityLabel="unwritten">
    {'\u00a0\u00a0\u00a0\u00a0'}
  </Text>
);
export function ungapped(c: ReactNode): ReactNode {
  if (typeof c === 'string') {
    const parts = c.split(MARK);
    return parts.length > 1 ? parts.flatMap((s, i) => (i ? [gap(i), s] : [s])) : c;
  }
  if (!Array.isArray(c) || !c.some((x) => typeof x === 'string' && x.includes('~'))) return c;
  return Children.toArray(c).flatMap((x) => (typeof x === 'string' ? ungapped(x) : x));
}
// `unseen`: a line only a screen reader reads (Heard), so the seam never draws a second field for it; `lineKey`: its text
// key, where its words may not tell (a room line)
const Line = ({ unseen, lineKey, ...p }: Props & { unseen?: true; lineKey?: string }) => {
  const q = authorSeam.line && !unseen ? authorSeam.line(p, lineKey) : p;
  return (
    <Text allowFontScaling={false} {...q}>
      {ungapped(q.children)}
    </Text>
  );
};
/**
 * Every Book line: its size is already the Reading size (reading.ts), so the system never scales
 * it again.
 * - Use: every text the Book draws.
 * - Story: Note.stories.tsx
 */
export { Line as Text };
