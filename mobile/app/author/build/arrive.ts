// The part of a thing's own page a press on the room's page asked for (thing.tsx): its sheet scrolls to it
// once, as it is drawn. Never on a reload, where the sheet goes back to where the author had it (sheet.tsx).
let due = '';
export const ask = (part: string) => void (due = part);
/** A part's ref. Not `scrollIntoView`, which moves the page behind too while the sheet slides in. */
export const arrive = (at: string) => (el: unknown) => {
  if (!el || due !== at) return;
  due = '';
  const part = el as HTMLElement;
  let over = part.parentElement; // none in a native build
  while (over && !/auto|scroll/.test(getComputedStyle(over).overflowY)) over = over.parentElement;
  if (over) over.scrollTop += part.getBoundingClientRect().top - over.getBoundingClientRect().top;
};
