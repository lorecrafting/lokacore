// What is typed after Tab from a name, while that saves and the next line's box opens. It goes into a real box off sight, so
// the browser takes a letter, a paste, a composed letter and Backspace there as in any; and each change is kept as that
// line's draft (linedraft.ts), so one that does not open, or a reload in between, loses nothing.
// ponytail: a letter still being composed as the next box opens goes over as far as it is; hand over at compositionend if
// a slow save ever meets one.
import { asSaved, paragraphed, unwritten } from '../prose_rules.ts';
import { ahead as catching, AHEAD, leaves } from './focus.ts';
import { cursor, drafts, hiding } from './formwrite.ts';
import { typing } from './hold.ts';
import { known } from './known.ts';
import { dropLine, keepLine, keptLine } from './linedraft.ts';

/** A box off sight, not on the page yet. */
function offSight(id: string, label: string) {
  const box = Object.assign(document.createElement('textarea'), { id, ariaLabel: label });
  Object.assign(box.style, { position: 'fixed', top: '0', left: '-100vw' });
  return box;
}

let ahead: { id: string; box: HTMLTextAreaElement } | undefined;
/** Takes them for line `id` of `file`, now `words`, while `run` leaves the box `left` and opens that line; `run` is told
 * whether the author is still there, and answers the line whose field stands then, if any. */
export async function typeAhead(
  left: HTMLElement,
  { id, file, words }: { id: string; file: string; words: string },
  run: (there: () => boolean) => Promise<string | undefined>,
) {
  const kept = keptLine(id, words);
  const box = offSight(id, id.slice(id.lastIndexOf('.') + 1)); // back.ts finds it by its id
  box.value = kept?.typed ?? (unwritten(words) ? '' : words);
  box.oninput = () => keepLine(id, kept?.over ?? words, asSaved(id, file, box.value, words));
  box.onkeydown = (e) => {
    if (e.key === 'Escape') (dropLine(id), box.blur()); // cancels, as in the line's own box
    if (e.key === 'Tab' || (e.key === 'Enter' && !paragraphed(id, file, words))) e.preventDefault();
  };
  const there = () => document.activeElement === box;
  box.onblur = () => there() || box.remove(); // there: the window's own blur
  ahead = { id, box };
  const going = run(there); // first: the save is under way when the blur of `left` asks for one
  document.body.append(box);
  box.focus({ preventScroll: true });
  let on: string | undefined;
  try {
    on = await going;
  } finally {
    if (on !== id) {
      const back = on && there(); // not saved: the author is back in the box that says why
      ahead = undefined;
      box.blur();
      if (back) {
        (left as HTMLTextAreaElement).readOnly = false; // the redraw that says the save is over is still to come
        left.focus();
      }
    }
  }
}
/** Line `id`'s own box has the focus: what was typed for it, and the caret, go over. */
export function typeOut(id: string) {
  const from = ahead?.id === id ? ahead.box : undefined;
  if (!from) return;
  ahead = undefined;
  const box = document.activeElement as HTMLTextAreaElement;
  if (box.value !== from.value) {
    box.select();
    document.execCommand(from.value ? 'insertText' : 'delete', false, from.value);
  }
  box.setSelectionRange(from.selectionStart, from.selectionEnd);
}

const [ENTER, TAB] = ['\u2028', '\u2029']; // as pressed in the box below; a pasted line break is none
const words = (typed: string) => typed.replace(/[\u2028\u2029]/g, ' ').trim();
type Unmade = { by: string; typed: string } | undefined;
let unmade: Unmade; // typed for what was then refused: for the next press of the same
let keeps = () => {};
const hides = () => keeps();
const boxes = () =>
  [...document.querySelectorAll<HTMLTextAreaElement>('[data-box]')].filter(
    (b) => !b.readOnly && !b.closest('[inert]'),
  );
/** Where the cursor goes from here: the first box of a page made since (formwrite.ts `cursor`). */
function newCursor() {
  const was = cursor();
  return () => (cursor() === was ? undefined : cursor());
}
/** Takes what is typed from a press that opens a page with a box to write in, till that box, `to`, is drawn and nothing is
 * `busy`. The answer is told whether the page was made. The Hold is taken at once, as the reload would come between. */
// size: allow 59, one closure over the box off sight: its keys, its end and where its words go
export function typeNew(busy: () => boolean, to = newCursor()) {
  const left = document.activeElement as HTMLElement | null;
  const label = left?.ariaLabel ?? left?.textContent;
  const by = JSON.stringify([known.sheets(), label, (left as HTMLInputElement | null)?.value]);
  const box = offSight(AHEAD, 'Words for the new page');
  box.value = unmade?.by === by ? unmade.typed : '';
  unmade = undefined;
  hiding.add(hides);
  let made: boolean | undefined;
  let early: Unmade; // the author left before the answer
  const keep = (typed: string) => {
    const key = to();
    if (key && made !== false) (drafts.set(key, (drafts.get(key) ?? '') + typed), known.redraw());
    else early = unmade = { by, typed };
  };
  keeps = () => {
    keeps = () => {};
    if (words(box.value)) keep(words(box.value));
  };
  // before the first letter these are the press again, not words
  box.onbeforeinput = (e) => {
    const enter = e.inputType === 'insertLineBreak';
    if (enter || (!box.value && e.data === ' ')) e.preventDefault();
    if (enter && box.value) mark(ENTER);
  };
  const mark = (key: string) => box.setRangeText(key, box.selectionStart, box.selectionEnd, 'end');
  box.onkeydown = (e) => {
    if (e.key === 'Escape') box.blur();
    if (e.key !== 'Tab') return;
    e.preventDefault();
    if (!e.shiftKey && box.value) mark(TAB);
  };
  let composing = false; // é of two presses goes over whole
  for (const type of ['compositionstart', 'compositionend'])
    box.addEventListener(type, () => void (composing = type === 'compositionstart'));
  box.onblur = () => {
    if (catching()) return; // the window's own blur
    keeps();
    box.remove();
  };
  leaves(left);
  document.body.append(box);
  box.focus({ preventScroll: true });
  typing();
  const land = (tries = 160) => {
    if (!catching()) return;
    const on = busy() || composing ? undefined : boxes().find((b) => b.dataset.box === to());
    if (on) return over(box.value, on);
    if (tries) setTimeout(() => land(tries - 1), 50);
    else box.blur();
  };
  return (ok: boolean) => {
    made = ok;
    if (ok && early && early === unmade) ((unmade = undefined), keep(early.typed));
    if (ok || !catching()) return ok && land();
    box.blur();
    left?.focus();
  };
}
/** What was typed goes to box `on` as if typed there: Enter and Tab too, each on to the next box when more follows. */
function over(typed: string, on: HTMLTextAreaElement) {
  keeps = () => {};
  const into = (box: HTMLTextAreaElement) => {
    on = box;
    on.focus();
    on.setSelectionRange(on.value.length, on.value.length);
  };
  const inIt = () => document.activeElement === on;
  into(on);
  const parts = typed.split(/([\u2028\u2029])/);
  for (const [i, part] of parts.entries()) {
    if ((part === ENTER || part === TAB) && inIt()) {
      const key = part === TAB ? 'Tab' : 'Enter';
      const own = on.dispatchEvent(
        new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
      );
      const next = document.activeElement as HTMLTextAreaElement;
      if (catching())
        return next.setRangeText(parts.slice(i + 1).join(''), 0, next.value.length, 'end'); // on to a page of its own (onward.tsx)
      if (part === TAB || !own)
        on.blur(); // a one-line box is left
      else if (inIt()) document.execCommand('insertText', false, '\n');
    } else if (part && part !== ENTER && part !== TAB) {
      if (!inIt()) into(boxes()[boxes().indexOf(on) + 1] ?? on);
      document.execCommand('insertText', false, part);
    }
  }
  if (/[\u2028\u2029]$/.test(typed) && !inIt()) into(boxes()[boxes().indexOf(on) + 1] ?? on);
}
