// The part of a thing's own page a press on the room's page asked for (thing.tsx): its sheet scrolls to it
// once, as it is drawn. Never on a reload, where the sheet goes back to where the author had it (sheet.tsx).
let due = '';
export const ask = (part: string) => void (due = part);
/** A part's ref. Not `scrollIntoView`, which moves the page behind too while the sheet slides in. */
export const arrive = (at: string) => (el: unknown) => {
  if (!el || due !== at) return;
  due = '';
  const part = el as HTMLElement;
  const over = scroller(part);
  if (over) over.scrollTop += part.getBoundingClientRect().top - over.getBoundingClientRect().top;
};
/** What `el` scrolls in; none in a native build. */
function scroller(el: HTMLElement) {
  let over = el.parentElement;
  while (over && !/auto|scroll/.test(getComputedStyle(over).overflowY)) over = over.parentElement;
  return over;
}

const SOON = 1000; // ms after a press in which what it opened is read and drawn
let pressed: { el: Element; at: number } | undefined; // none after a reload, which goes back to where the author was
for (const type of ['click', 'keydown'])
  globalThis.document?.addEventListener(
    type,
    (e) => {
      const el = (e.target as Element | null)?.closest?.('[role=button]');
      pressed = el ? { el, at: Date.now() } : undefined;
    },
    true,
  );
const tall = new WeakMap<Element, number>();
/** On a block that a press opens things in: as it grows after one, scrolls just far enough to show its end, and never what
 * was pressed out of the top. */
export const GROWS = {
  onLayout(e: { nativeEvent: object }) {
    const block = (e.nativeEvent as { target?: HTMLElement }).target;
    if (!block?.getBoundingClientRect) return;
    const was = tall.get(block) ?? 0;
    tall.set(block, block.offsetHeight);
    const over = scroller(block);
    if (!over || !pressed || block.offsetHeight <= was || Date.now() - pressed.at > SOON) return;
    const top = pressed.el.isConnected ? pressed.el : (block.previousElementSibling ?? block); // a line pressed is a box now
    const view = over.getBoundingClientRect();
    const hidden = block.getBoundingClientRect().bottom - view.bottom;
    const room = top.getBoundingClientRect().top - view.top;
    if (Math.min(hidden, room) > 0) over.scrollTop += Math.min(hidden, room);
  },
};
