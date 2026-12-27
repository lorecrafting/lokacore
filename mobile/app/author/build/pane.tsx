// The frame's sizes (docs/system/book-ui.md, Page and pane): the page in the middle, and at its right, when asked for,
// one pane; below WIDE the pane covers the page.
import { useWindowDimensions } from 'react-native';
import { buildType, size, space } from '../../book/tokens.ts';
import { ROW } from './build.ts';

export const CONTROL = { minWidth: size.touch, minHeight: ROW, justifyContent: 'center' } as const;

/** The page's width in Build beside a pane: the Book's own, in the middle as it stands in play, so Build turns no line. */
export const COLUMN = size.column;
/** The least a pane is: a small phone's width. From 1440 it stands in the page's margin, and opening it moves nothing. */
export const PANE = 320; // uncalibrated design value
/** The window beside the page where no pane stands, its padding a pane's rule: they share the window evenly. */
export const ASIDE = { flex: 1, paddingLeft: size.rule } as const; // mutate-skip: layout
/** From here page and pane stand side by side; below it the pane covers the page. */
export const WIDE = COLUMN + PANE;
export const useWide = () => useWindowDimensions().width >= WIDE;
/** The pane's reading measure and its margins, the page's own; a sheet's rows pad themselves `space.md` of it. */
export const INSET = { paddingHorizontal: space.page - space.md, maxWidth: size.column } as const;
/** Rows as low as a line and its air where a mouse points at them, on a wide window; else a touch target (ROW). */
export const roomy = (wide: boolean) => {
  const fine = wide && globalThis.matchMedia?.('(pointer: fine)').matches;
  const low = buildType.strip.lineHeight + space.lg;
  const root = globalThis.document?.documentElement?.style;
  root?.setProperty('--loka-row', `${fine ? low : size.touch}px`);
  root?.setProperty('--loka-in', `${wide ? RULED : 0}px`);
  root?.setProperty('--loka-air', `${wide ? space.page : space.page / 2 - size.rule}px`); // mutate-skip: layout
};
const RULED = space.page + size.rule;
const [LINES, AIR] = [`var(--loka-in, ${RULED}px)`, `var(--loka-air, ${space.page}px)`];
/** A path's lines are set in by its rule; on a phone the rule stands in the page's margin and they on its edge. */
export const PATHED = {
  marginLeft: `calc(${LINES} - ${AIR} - ${size.rule}px)` as never,
  paddingLeft: AIR as never,
  ['--loka-pencil' as never]: `calc(${space.md - space.page}px - ${LINES})`,
};
/** Its dots, `wide` px each, on that rule. */
export const onRule = (wide: number) => `calc(-1 * ${AIR} - ${(wide + size.rule) / 2}px)` as never; // mutate-skip: layout
