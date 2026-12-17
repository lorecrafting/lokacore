// The in-place field's styles and button words (field.tsx), apart so field.tsx keeps its size.
import { size, space, type } from '../../book/tokens.ts';
import { ink } from './build.ts';

export const BLANK = { borderBottomWidth: size.rule, borderColor: ink('line') };
export const MARKED = {
  textDecorationLine: 'underline',
  textDecorationStyle: 'wavy' as 'dashed', // web draws wavy; RN's types stop at dashed
  textDecorationColor: ink('warning'),
} as const;
export const NOTE = { ...type.label, color: ink('warning') };
export const CAPTION = { ...type.label, color: ink('dim') };
/** A typed field's rule, at a touch target's height (audit F13.3). */
export const RULED = {
  minHeight: size.touch, // mutate-skip: layout
  borderBottomWidth: size.rule, // mutate-skip: layout
  borderColor: ink('action'), // mutate-skip: layout
};
/** Build's in-place field on a Book line: the line's own height, so opening it reflows nothing. */
export const FIELD = {
  width: '100%',
  borderBottomWidth: size.rule,
  borderColor: ink('action'),
} as const;
export const WORDS = { save: 'Save', cancel: 'Cancel' }; // placeholders: the owner writes these
export const CHOICE = {
  ...type.control,
  color: ink('action'),
  lineHeight: size.touch,
  paddingHorizontal: space.md,
};
/** Build's ghost line, drawn dim with a dashed bar: seeas.tsx's under the title, field.tsx's room line. */
export const GHOST = {
  ...type.small,
  color: ink('dim'),
  borderColor: ink('dim'),
  display: 'block' as 'flex', // web: its own line under the title; a flex box draws no ellipsis
  lineHeight: size.touch,
  borderLeftWidth: size.speechBar,
  borderStyle: 'dashed',
  paddingLeft: space.sm,
} as const;
