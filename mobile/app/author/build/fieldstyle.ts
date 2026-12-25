// The in-place field's styles and button words (field.tsx), apart so field.tsx keeps its size.
import type { StyleProp, TextStyle } from 'react-native';
import { size, space, type } from '../../book/tokens.ts';
import { oneLine, withBreaks } from '../prose_rules.ts';
import { ink } from './build.ts';
import { aim } from './formwrite.ts';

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
  borderColor: ink('dim'), // mutate-skip: layout
};
/** Build's in-place field on a Book line: the line's own height, so opening it reflows nothing. */
export const FIELD = {
  width: '100%',
  borderBottomWidth: size.rule,
  borderColor: ink('action'),
} as const;
/** The lettering of `style`, for a box within the line it is on: a box takes none from what it stands in. */
export const face = (style: StyleProp<TextStyle>) => {
  const { fontFamily, fontSize, lineHeight, letterSpacing, color, textAlign } = Object.assign({}, ...[style].flat(9)) as TextStyle; // prettier-ignore
  return { fontFamily, fontSize, lineHeight, letterSpacing, color, textAlign };
};
/** One whose words may take more lines than they had. */
export const GROWS = { fieldSizing: 'content', resize: 'none' } as object;
export const WORDS = { save: 'Save', cancel: 'Cancel' }; // placeholders: the owner writes these
export const CHOICE = {
  ...type.control,
  color: ink('action'),
  lineHeight: size.touch,
  paddingHorizontal: space.md,
};
/** The pencil beside a line that opens where it stands: a drawing in the page's margin, as the line itself is the press. */
export const BESIDE = {
  position: 'absolute',
  left: -space.page + space.xs,
  color: ink('dim'),
  fontFamily: type.control.fontFamily, // the one drawing, whatever the line's own type
  fontSize: type.control.fontSize,
} as const; // mutate-skip: layout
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
/** A conversation's words: in the Book's face, as tall as they are. Leaving the box writes them. An answer's own are
 * `one` line, and Enter leaves it; in any other Enter starts a new one, and a blank line parts two paragraphs. */
export const spoken = (input: object, one: boolean) => ({
  multiline: true,
  rows: 1,
  ...(one && { blurOnSubmit: true, onSubmitEditing: () => {} }), // with a handler: react-native-web else takes Enter as a new line
  style: {
    ...input,
    ...type.body,
    color: ink('fg'),
    ...GROWS,
  } as object,
});
/** How the words `shown` in `field` of a `kind` file are typed: as `one` line, but not a speech, a description, a longer
 * text or any that hold a break; in a box as `tall` as they are, those and all of a conversation's. */
export const typing = (words: boolean, kind: string | undefined, field: string, shown: string) => {
  const talk = kind === 'dialogues';
  const long =
    talk || kind === 'quests'
      ? !['label', 'name'].includes(field)
      : /(description|text)$/.test(field);
  const one = !long && !shown.includes('\n');
  return { one, tall: words && (talk || !one) };
};
/** What such a box writes of what is typed in it. */
export const saidWords = (t: string, one: boolean) => (one ? oneLine(t).trim() : withBreaks(t));

/** The field a Checks refusal row points at (checks.tsx): outlined, and scrolled to once. */
export const aiming = (key: string, style: object) =>
  key === aim.key
    ? {
        ref: (el: unknown) => {
          if (el && aim.due)
            ((aim.due = false), (el as Element).scrollIntoView?.({ block: 'center' }));
        },
        style: { ...style, borderWidth: size.rule, borderColor: ink('warning') },
      }
    : { style };
