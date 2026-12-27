// What is typed after Tab from a name, while that saves and the next line's box opens. It goes into a real box off sight, so
// the browser takes a letter, a paste, a composed letter and Backspace there as in any; and each change is kept as that
// line's draft (linedraft.ts), so one that does not open, or a reload in between, loses nothing.
// ponytail: a letter still being composed as the next box opens goes over as far as it is; hand over at compositionend if
// a slow save ever meets one.
import { asSaved, paragraphed, unwritten } from '../prose_rules.ts';
import { dropLine, keepLine, keptLine } from './linedraft.ts';

let ahead: { id: string; box: HTMLTextAreaElement } | undefined;
/** Takes them for line `id` of `file`, now `words`, while `run` leaves the box `left` and opens that line; `run` is told
 * whether the author is still there, and answers the line whose field stands then, if any. */
export async function typeAhead(
  left: HTMLElement,
  { id, file, words }: { id: string; file: string; words: string },
  run: (there: () => boolean) => Promise<string | undefined>,
) {
  const kept = keptLine(id, words);
  const box = document.createElement('textarea');
  box.id = id; // back.ts finds it by it
  box.ariaLabel = id.slice(id.lastIndexOf('.') + 1);
  Object.assign(box.style, { position: 'fixed', top: '0', left: '-100vw' });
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
