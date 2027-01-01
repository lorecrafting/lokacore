// What is typed after Tab from a name, while that saves and the next line's box opens. It goes into a real box off sight, so
// the browser takes a letter, a paste, a composed letter and Backspace there as in any; and each change is kept as that
// line's draft (linedraft.ts), so one that does not open, or a reload in between, loses nothing.
// ponytail: a letter still being composed as the next box opens goes over as far as it is; hand over at compositionend if
// a slow save ever meets one.
import { asSaved, paragraphed, unwritten } from '../prose_rules.ts';
import { ahead as catching, AHEAD, leaves } from './focus.ts';
import { cursor, drafts, hiding, holding, over, typeIn, uncursor, unmade } from './formwrite.ts';
import { isBox, landing, typing } from './hold.ts';
import { paused, pressing } from './press.ts';
import { known } from './known.ts';
import { dropLine, keepLine, keptLine } from './linedraft.ts';
import { fileOf } from './newborn.ts';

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
/** The boxes of the page that can be typed in, in their order. */
export const boxes = () =>
  [...document.querySelectorAll<HTMLTextAreaElement>('[data-box]')].filter(
    (b) => !b.readOnly && !b.closest('[inert]'),
  );
/** Where the cursor goes from here: the first box of a page made since (formwrite.ts `cursor`). */
function newCursor() {
  const was = cursor();
  return () => (cursor() === was ? undefined : cursor());
}
/** Enter and Tab in `box` are kept as marks among its words. */
function marks(box: HTMLTextAreaElement) {
  const first = box.value; // before the first letter these are the press again, not words
  box.onbeforeinput = (e) => {
    const enter = e.inputType === 'insertLineBreak';
    if (enter || (box.value === first && e.data === ' ')) e.preventDefault();
    if (enter && box.value) mark(ENTER);
  };
  const mark = (key: string) => box.setRangeText(key, box.selectionStart, box.selectionEnd, 'end');
  box.onkeydown = (e) => {
    if (e.key === 'Escape') box.blur();
    if (e.key !== 'Tab') return;
    e.preventDefault();
    if (!e.shiftKey && box.value) mark(TAB);
  };
}
/** Finds box `key`, once it is drawn; till then the box there may be of the step a new one goes before, with its words.
 * ponytail: an unwritten one's is taken for the new one's; left before the page is read again, its words ask to be saved. */
function drawnBox(there: HTMLElement[]) {
  return (key?: string) =>
    boxes().find((b) => b.dataset.box === key && !(b.value && there.includes(b)));
}
/** The author types elsewhere now: the cursor's box `at` is not `key`'s, and has words not saved. */
const writesIn = (at: HTMLElement, key?: string) =>
  isBox(at) && at.dataset.box !== key && drafts.has(draftOf(at.dataset.box ?? ''));
/** The cursor to go back to `at`, with what is selected there now: its end stays the end, of the words put in it too. */
function backTo(at: HTMLElement) {
  const box = at as HTMLTextAreaElement;
  const { selectionStart: from, selectionEnd: to, value } = box;
  const now = (n: number) => (n === value.length ? box.value.length : n);
  return () => {
    (document.activeElement as HTMLElement).blur();
    box.focus();
    if (typeof from !== 'number') return; // a button has none
    const select = () => box.setSelectionRange(now(from), now(to));
    select();
    setTimeout(() => box.selectionEnd! - box.selectionStart! === box.value.length && select()); // a number selects itself whole a moment after (form.tsx)
  };
}
/** Whether a letter is being composed in `box`: é of two presses goes over whole. */
function composes(box: HTMLTextAreaElement) {
  let on = false;
  for (const type of ['compositionstart', 'compositionend'])
    box.addEventListener(type, () => void (on = type === 'compositionstart'));
  return () => on;
}
/** The draft box `box` shows: its page's copy and its sheet's (form.tsx `box`) have one. */
const draftOf = (box: string) => box.slice(0, box.lastIndexOf(']') + 1) || box;
/** What goes between `text` and the words `typed` after it: those an Add (`adds`) finds kept from an earlier one are not run into
 * its own. Enter and Tab type on in a box that is there, as any typing does. */
const between = (text: string, typed: string, adds: boolean) =>
  adds && /\S$/.test(text) && /^\S/.test(typed) ? ' ' : '';
/** What is typed for box `to`, kept as its draft: typed on after that, the draft has it whole, and once. A page gone before the
 * Add went through keeps what is in `box`, or `waits` for the Add pressed again, as field `will`'s, where it would stand. Kept
 * for what is not known to be made, it is typed over nothing: a line another program made there is asked about (theirs.tsx;
 * loka-kl6f7). */
function keptFor(
  to: () => string | undefined,
  box: HTMLTextAreaElement,
  waits: () => boolean,
  adds: boolean,
  will?: string,
) {
  let kept: { key: string; typed: string } | undefined;
  /** How many of the last letters of `text` are these already. */
  const had = (text = '') => (kept && text.endsWith(kept.typed) ? kept.typed.length : 0);
  const key = () => kept?.key ?? to();
  const cut = () => {
    const typed = words(box.value);
    if (!will || !typed || !(waits() || (box.isConnected && !key()))) return;
    put(will, typed, true);
  };
  const put = (at: string, typed: string, anew = false) => {
    const its = draftOf(at);
    const [is, draft] = [drafts.has(its), drafts.get(its) ?? ''];
    const first = draft.slice(0, draft.length - had(draft));
    typeIn(at, its, first + between(first, typed, adds) + typed);
    if (anew && !is) over.set(its, '~');
    kept = { key: at, typed };
  };
  hiding.add(cut);
  return {
    key,
    had,
    stands: () => !!kept && had(drafts.get(draftOf(kept.key))) > 0,
    put,
  };
}
/** The cursor in the box off sight, after its words. */
function into(box: HTMLTextAreaElement) {
  document.body.append(box);
  box.focus({ preventScroll: true });
  box.setSelectionRange(box.value.length, box.value.length);
}
/** Which press `left` was: its page (sheet.tsx `spot`), its words and its value. */
const pressOf = (left: HTMLElement | null) =>
  JSON.stringify([
    left?.closest<HTMLElement>('[data-spot]')?.dataset.spot,
    left?.ariaLabel ?? left?.textContent,
    (left as HTMLInputElement | null)?.value,
  ]);
/** The pages that press `by` of an Add may stand in: its own, `<room>:<its page>`, and that room's. */
export const pagesOf = (by: string) => {
  const [room = '', ...its] = ((JSON.parse(by) as [string | null])[0] ?? '').split(':');
  return [[room, ...its].join(':'), its.join(':'), `room:${room}`];
};
/** `files` were deleted: one there later may be another, which nothing held or typed for an Add goes into. */
export const gone = (files: string[]) => {
  holding.forEach((h) => files.includes(h.file) && (h.gone = true));
  for (const by of unmade.keys())
    if (pagesOf(by).some((p) => files.includes(fileOf(p) ?? ''))) unmade.delete(by);
};
/** Takes what is typed from a press that opens a page with a box to write in, till that box, `to`, is drawn and nothing is
 * `busy`. The answer is told whether the page was made; what is typed for a `to` given is kept for it, made or not. The
 * Hold is taken at once, as the reload would come between. The author gone from it by then, the box keeps the words as its
 * draft, and once nobody types they are put in it as if typed there, and it is left: each line of them is saved. Pressed
 * again, `back` puts the cursor back in the box off sight and tells whether that has words; undefined once they landed. */
// size: allow 60, one closure over the box off sight: its keys, its end and where its words go
export function typeNew(busy: () => boolean, given?: () => string | undefined, will?: string) {
  const [to, find] = [given ?? newCursor(), drawnBox(given ? [] : boxes())];
  const left = document.activeElement as HTMLElement | null;
  const box = offSight(AHEAD, 'Words for the new page');
  const [by, early] = [pressOf(left), { typed: '' }]; // the author left before the answer, while it is `unmade`
  box.value = unmade.get(by)?.typed.concat(' ') ?? ''; // what is typed next is not run into them; a save trims it
  unmade.delete(by);
  const takes = () => unmade.get(by) === early && unmade.delete(by);
  let [made, ended]: [boolean?, boolean?] = []; // `ended`: the words are in their box, or never will be
  const its = keptFor(to, box, takes, !given, will);
  const keeps = () => {
    hiding.delete(keeps);
    const [key, typed] = [its.key(), words(box.value)];
    if (!typed) return;
    const waits = !key || (!given && made === false && !its.stands());
    if (waits) unmade.set(by, Object.assign(early, { typed }));
    else its.put(key, typed, !given && !made);
    if (!waits && document.activeElement !== box) uncursor(key); // the author is gone: only a box they go into is theirs again
    known.redraw();
  };
  const composing = (hiding.add(keeps), marks(box), composes(box));
  box.onblur = () => {
    if (catching()) return; // the window's own blur
    keeps();
    box.remove();
    if (words(box.value) && made !== false) (landing.add(keeps), typing());
  };
  leaves(left);
  into(box);
  typing();
  const end = () => ((ended = true), void landing.delete(keeps));
  const land = (tries = 160) => {
    const at = document.activeElement as HTMLElement;
    const gone = at !== box;
    if (gone && !pressing() && !its.stands()) return end(); // nothing typed, or seen to since
    const key = its.key();
    const away = gone && (pressing() || writesIn(at, key));
    const on = away || busy() || composing() ? undefined : find(key);
    if (!on && tries) return void setTimeout(() => land(away ? tries : tries - 1), 50);
    const cursorBack = backTo(at);
    if (!on) box.blur();
    else goesIn(box.value, on, its.had(on.value), !given);
    end(); // after its blur
    if (on && gone) cursorBack();
  };
  const answer = (ok: boolean) => {
    made = ok;
    if (!ok) return (end(), giveBack(box, left));
    if (takes()) keeps();
    land();
  };
  return Object.assign(answer, {
    back: () => {
      if (ended) return undefined;
      (takes(), hiding.add(keeps));
      into(box);
      return !!words(box.value);
    },
  });
}
/** The cursor goes from `box` back to what was pressed, once nobody types: a Space on that would press it again. */
function giveBack(box: HTMLTextAreaElement, left: HTMLElement | null): void {
  if (document.activeElement !== box) return;
  if (!paused()) return void setTimeout(() => giveBack(box, left), 50);
  box.blur();
  left?.focus();
}
/** What was typed goes to box `on` as if typed there: Enter and Tab too, each on to where that key goes from there
 * (onward.tsx), and no further than a box that has nowhere to go on to. The last `had` letters there are these already. */
function goesIn(typed: string, on: HTMLTextAreaElement, had: number, adds: boolean) {
  on.focus();
  on.setSelectionRange(on.value.length - had, on.value.length);
  const parts = `${had ? '' : between(on.value, typed, adds)}${typed}`.split(/([\u2028\u2029])/);
  for (const [i, part] of parts.entries()) {
    if (part !== ENTER && part !== TAB) {
      if (part) document.execCommand('insertText', false, part);
      continue;
    }
    if (part === ENTER && !on.value) continue; // pressed twice
    const key = part === TAB ? 'Tab' : 'Enter';
    const own = on.dispatchEvent(
      new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }),
    );
    const now = document.activeElement as HTMLTextAreaElement;
    if (catching())
      return now.setRangeText(parts.slice(i + 1).join(''), 0, now.value.length, 'end'); // for a box still to be drawn
    if (now === on && own && part === ENTER) document.execCommand('insertText', false, '\n');
    else if (now === on || !boxes().includes(now)) return on.blur();
    on = now;
  }
}
