// An unavailable card's reason as one sentence (book-ui.md, Unavailable actions): the code's own
// sentence (SENTENCE, the log's too), a Book word's, a cartridge's line with its stop, else the log's frame.
import { LABEL } from './labels.ts';
import { BUY, NOTED, SENTENCE, reason } from './words.ts';

const SAID: Record<string, string> = {
  ...Object.fromEntries(Object.entries(SENTENCE).map(([k, v]) => [reason(k, k), v])),
  [NOTED.permission_denied!]: "It's not yours.",
  [BUY.not_owned!]: "It's sold out.",
  [BUY.insufficient_resource!]: "You can't afford it.",
  [LABEL.notHere]: "You can't do that here.",
  '': "You can't do that.",
};
// A sentence may open or end in speech.
const said = (r: string) =>
  `${/^["“]?[A-Z]/.test(r) ? r : `You can't do that—${r}`}${/[.!?]["”]?$/.test(r) ? '' : '.'}`;
export const reasonSentence = (r = '') => SAID[r] ?? said(r);
// A permanent refusal hides its card; the player cannot change it (book-ui.md, Unavailable actions).
const HIDDEN = ['cannot_be_hurt'].map((k) => reason(k, k));
export const hides = (r = '') => HIDDEN.includes(r);
