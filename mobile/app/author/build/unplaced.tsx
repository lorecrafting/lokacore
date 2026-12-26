// What was begun on a page and has no place there any more (held.ts `settle`): its words stay, until Remove.
import { View } from 'react-native';
import { fieldName, holding, type Held, type Step } from './formwrite.ts';
import { known } from './known.ts';
import { note } from './note.tsx';
import { HEADED } from './order.ts';
import { act } from './sheet.tsx';

export const WORDS = {
  lost: (said: string) =>
    `What this was in has changed, so it was not written${said && `: ${said}`}.`,
  remove: 'Remove',
};
const TAGS = ['op', 'type', 'event']; // say which form a part has, and are no word of the author's
const leaves = (path: Step[], v: unknown): [Step[], unknown][] =>
  v !== null && typeof v === 'object'
    ? Object.entries(v).flatMap(([k, x]) => leaves(k === 'prose' ? path : [...path, Array.isArray(v) ? Number(k) : k], x)) // prettier-ignore
    : v === undefined || v === '~' || v === '' || TAGS.includes(String(path.at(-1)))
      ? []
      : [[path, v]];
/** A part of a sentence is named by itself: its sentence's name says nothing of it. */
const own = (path: Step[]) => path.some((s) => Object.hasOwn(HEADED, s)) ? [path.findLast((s) => typeof s === 'string')!] : path; // prettier-ignore
const said = (h: Held, kind?: string) =>
  h.ops
    .flatMap((o) => leaves(o.path as Step[], o.value))
    .map(([path, v]) => [fieldName({ kind }, own(path)), String(v)].filter(Boolean).join(' '))
    .join(', ');
/** `kind`: its folder's, when it has one. */
export const unplaced = (file?: string, kind = file?.split('/').at(-2)) =>
  holding.flatMap((h, i) =>
    h.lost && h.file === file
      ? [
          <View key={`lost ${i}`}>
            {note(WORDS.lost(said(h, kind)))}
            {act(
              WORDS.remove,
              () => (holding.splice(holding.indexOf(h), 1), known.redraw()),
              undefined,
              `remove lost ${i}`,
            )}
          </View>,
        ]
      : [],
  );
