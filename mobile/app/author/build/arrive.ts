// The part of a thing's own page a press on the room's page asked for (thing.tsx): its sheet scrolls to it
// once, as it is drawn. Never on a reload, where the sheet goes back to where the author had it (sheet.tsx).
import { firstBox } from './focus.ts';
import { isBox } from './hold.ts';

let due = '';
let fresh = false; // it was just added: its first box takes the cursor
export const ask = (part: string, added = false) => void ((due = part), (fresh = added));
/** A part's ref. Not `scrollIntoView`, which moves the page behind too while the sheet slides in. */
export const arrive = (at: string) => (el: unknown) => {
  if (!el || due !== at) return;
  due = '';
  const part = el as HTMLElement;
  const over = scroller(part);
  if (over) over.scrollTop += part.getBoundingClientRect().top - over.getBoundingClientRect().top;
  if (fresh && !isBox(globalThis.document?.activeElement)) setTimeout(() => firstBox(part)); // once what it is on stands
};
/** The ref of words that come in their own time, after a write: scrolls just far enough to show them as they are drawn. */
export const inSight = (el: unknown) => {
  const over = el ? scroller(el as HTMLElement) : null;
  if (!over) return;
  const under = (e: Element) => e.getBoundingClientRect().bottom;
  over.scrollTop += Math.max(0, under(el as HTMLElement) - under(over));
};
/** What `el` scrolls in; none in a native build. */
function scroller(el: HTMLElement) {
  let over = el.parentElement;
  while (over && !/auto|scroll/.test(getComputedStyle(over).overflowY)) over = over.parentElement;
  return over;
}

const SOON = 1000; // ms after a press in which what it opened is read and drawn
let pressed: { el: Element; at: number; bottom: number } | undefined; // none after a reload, which goes back to where the author was
for (const type of ['click', 'keydown'])
  globalThis.addEventListener?.(
    type,
    (e) => {
      const el = (e.target as Element | null)?.closest?.('[role=button], [role=link]');
      pressed = el ? { el, at: Date.now(), bottom: el.getBoundingClientRect().bottom } : undefined;
    },
    true,
  );
const tall = new WeakMap<Element, number>();
/** On a block that a press opens things in: as it grows after one, scrolls just far enough to show what opened, which stands
 * under what was pressed or ends the line it is in, and never what was pressed out of the top. */
export const GROWS = {
  onLayout(e: { nativeEvent: object }) {
    const block = (e.nativeEvent as { target?: HTMLElement }).target;
    if (!block?.getBoundingClientRect) return;
    const was = tall.get(block) ?? 0;
    tall.set(block, block.offsetHeight);
    const over = scroller(block);
    const grew = block.offsetHeight - was;
    if (!over || !pressed || grew <= 0 || Date.now() - pressed.at > SOON) return;
    if (pressed.el.isConnected && !over.contains(pressed.el)) return; // it opened this page from another: read from its top
    const top = pressed.el.isConnected ? pressed.el : (block.previousElementSibling ?? block); // a line pressed is a box now
    const view = over.getBoundingClientRect();
    const line = pressed.el.closest('[data-testid=loka-line]')?.getBoundingClientRect().bottom ?? 0;
    const end = Math.min(
      block.getBoundingClientRect().bottom,
      was ? Math.max(line, pressed.bottom + grew) : Infinity, // newly drawn, all of it
    );
    const hidden = end - view.bottom;
    const room = top.getBoundingClientRect().top - view.top;
    if (Math.min(hidden, room) > 0) over.scrollTop += Math.min(hidden, room);
  },
};
