// Every press has its own box (BOOK-UI-COMPONENTS.md, Where each fact lives): the check preview.tsx runs after each page story.
import { size } from '../book/tokens.ts';

const PRESS = ['button', 'link', 'radio', 'switch', 'checkbox'].map((r) => `[role="${r}"]`);
const PRESSABLES = [...PRESS, 'button', 'input', 'textarea'].join(', ');
const SLACK = 0.5; // px of rounding

type Box = { left: number; top: number; right: number; bottom: number };
const meet = (a: Box, b: Box): Box => ({
  left: Math.max(a.left, b.left),
  top: Math.max(a.top, b.top),
  right: Math.min(a.right, b.right),
  bottom: Math.min(a.bottom, b.bottom),
});
const shared = (b: Box) => b.right - b.left > SLACK && b.bottom - b.top > SLACK;
// What a scrolled page shows of a box: the part under the foot takes no press.
const clip = (e: Element, box: Box) => {
  for (let p = e.parentElement; p; p = p.parentElement)
    if (getComputedStyle(p).overflowY !== 'visible') box = meet(box, p.getBoundingClientRect());
  return box;
};

/** Throws when two pressables' boxes meet, or when one is under `size.touch` either way. A name
 * inside a sentence (drawn inline) is the one exception to the size, and may touch another name. */
export function boxesApart(root: HTMLElement) {
  const all = [...root.querySelectorAll<HTMLElement>(PRESSABLES)]
    .filter((e) => e.checkVisibility() && !e.closest('[aria-hidden="true"]'))
    .map((e) => ({
      name: e.getAttribute('aria-label') ?? e.textContent,
      inline: getComputedStyle(e).display.startsWith('inline'),
      full: e.getBoundingClientRect(),
      boxes: [...e.getClientRects()].map((r) => clip(e, r)).filter(shared),
    }));
  for (const { name, inline, full } of all)
    if (!inline && Math.min(full.width, full.height) < size.touch - SLACK)
      throw new Error(`"${name}" is ${full.width}x${full.height}, under ${size.touch}`);
  all.forEach((a, i) =>
    all.slice(i + 1).forEach((b) => {
      if (a.inline && b.inline) return;
      if (a.boxes.some((x) => b.boxes.some((y) => shared(meet(x, y)))))
        throw new Error(`the boxes of "${a.name}" and "${b.name}" meet`);
    }),
  );
  return all.length;
}
