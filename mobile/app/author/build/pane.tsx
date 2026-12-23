// The frame's sizes (docs/system/book-ui.md, Page and pane): the page at the left and one pane at the
// right of a fixed line, the spine; below WIDE the pane covers the page.
import { useWindowDimensions } from 'react-native';
import { size, space, type } from '../../book/tokens.ts';
import { ROW } from './build.ts';

export const CONTROL = { minWidth: size.touch, minHeight: ROW, justifyContent: 'center' } as const;

/** From here page and pane stand side by side: a page wider than a phone's beside a pane as wide as one. */
export const WIDE = size.column + 4 * space.page;
/** The page's width: half the window once that holds a whole page column, until then the column, but never
 * more than 11/20 of the window. What is open never moves it. */
export const spine = (window: number) =>
  Math.round(Math.max(window / 2, Math.min(size.column, (window * 11) / 20)));
/** The spine, or undefined where the pane covers the page. */
export function useSpine() {
  const { width } = useWindowDimensions();
  return width >= WIDE ? spine(width) : undefined;
}
/** The pane's reading measure and its margins, the page's own; a sheet's rows pad themselves `space.md` of it. */
export const INSET = { paddingHorizontal: space.page - space.md, maxWidth: size.column } as const;
/** Rows as low as a line and its air where a mouse points at them, on a wide window; else a touch target (ROW). */
export const roomy = (wide: boolean) => {
  const fine = wide && globalThis.matchMedia?.('(pointer: fine)').matches;
  const low = type.control.lineHeight + space.lg;
  globalThis.document?.documentElement?.style.setProperty(
    '--loka-row',
    `${fine ? low : size.touch}px`,
  );
};
