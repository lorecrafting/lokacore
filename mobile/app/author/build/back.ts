// A reload that comes while a box is typed in (one asked for, or a compile sent out as its first letter was typed) puts the
// author back in it: its words are kept as drafts (formwrite.ts, linedraft.ts); its caret, and which line of the Book was
// open, here. Of a box only left, the caret alone, for when they come back to it. A box with words already in it, unsaved,
// has the Hold from its focus (hold.ts).
import { drafts, hiding, lines, placed } from './formwrite.ts';
import { go, onPage } from './field.tsx';
import { isBox, typing } from './hold.ts';
import { keepRefusal, takeRefusal } from './refused.tsx';

const KEY = 'loka-build-caret';
type Box = HTMLTextAreaElement;
const boxOf = (t: Box) => t.dataset.box ?? t.id; // a form's, or a line's
const caret = (t: Box) => ({ box: boxOf(t), at: [t.selectionStart, t.selectionEnd] as const });
type At = ReturnType<typeof caret> & { on?: boolean }; // `on`: the author is still to be put back in it
let was: At | null = null; // the box a reload took the author from, until they go to another
let left: At | null = null; // the box last left on this page
let from: Box | undefined; // as it was drawn then: one drawn anew since has lost its caret

hiding.add(keepRefusal);
hiding.add(() => {
  const t = globalThis.document?.activeElement;
  const on = isBox(t) && !t.readOnly && !!boxOf(t); // read-only: it is being saved
  // `was`: a second reload, before the first has put them back
  const at = on ? { ...caret(t), on } : (left ?? was);
  if (at) sessionStorage.setItem(KEY, JSON.stringify(at));
});
/** As the page loads; again as a new game drawn in place sets Build up anew, with nothing stored since and nothing to forget. */
export function back() {
  takeRefusal();
  const stored = globalThis.sessionStorage?.getItem(KEY);
  if (!stored) return;
  was = JSON.parse(stored) as At;
  sessionStorage.removeItem(KEY);
  if (was.on && lines.has(was.box)) reopen(was.box);
}
// As a box takes the focus, so that no letter comes before the caret; each time, as a page still filling in draws its boxes
// anew. A form's is named by its draft's key and the page it is on. One that comes with words selected (Tab, a number's box)
// keeps that, as what is typed next takes their place, and its older caret is forgotten.
const taken = (t: Box) => {
  const box = boxOf(t);
  const again = from !== t && left?.box === t.dataset.box; // a form's: the Book's line opens where it is pressed
  const chosen = t.selectionStart !== t.selectionEnd;
  const at = chosen ? (left = null) : was?.box === box ? was : again ? left : null;
  was = at && { ...at, on: false };
  if (was && was.at[0] !== null) (placed.add(t), t.setSelectionRange(...was.at));
  if (lines.has(box) || [...drafts.keys()].some((k) => box.startsWith(k))) typing();
};
const listen = (type: string, run: (t: Box) => void) =>
  globalThis.document?.addEventListener?.(
    type,
    (e) => void (isBox(e.target) && run(e.target)),
    true,
  );
listen('focusin', taken);
listen('input', (t) => void (was &&= caret(t)));
listen('focusout', (t) => void (boxOf(t) && ((left = caret(t)), (from = t), (was &&= left))));
/** A form draws its own box again; the Book's line is opened as soon as the page has it. */
function reopen(id: string, tries = 80) {
  const [key, i = 0] = id.split('\n'); // a page's line (field.tsx `walk`)
  if (isBox(document.activeElement)) return;
  if (onPage(key)) go(key, undefined, +i);
  else if (tries)
    setTimeout(() => reopen(id, tries - 1), 50); // mutate-skip: a pause
  else was = null; // its page is not coming
}
