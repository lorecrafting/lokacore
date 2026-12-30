// Where the focus goes when a panel closes (docs/system/book-ui.md#author-mode, Sheets; Page and pane).
import { cloneElement, type ReactElement } from 'react';

type Focus = { focus?: () => void; isConnected?: boolean } | null | undefined;
let opener: Focus;
const tabs: Record<string, Focus> = {}; // the places' tabs, Add and the playtest's line as drawn
const active = () => globalThis.document?.activeElement as Focus;
/** What has the focus when nothing does. */
const bare = () => globalThis.document?.body as Focus;
/** `tab`, kept as the one the focus goes back to from `id`. */
export const tabbed = (id: string, tab: ReactElement) =>
  cloneElement(tab, { ref: (n: Focus) => void (tabs[id] = n) } as object);
export const AHEAD = 'loka-ahead'; // the box off sight that takes what is typed while a new page is made (ahead.ts)
export const ahead = () => (active() as Element | undefined)?.id === AHEAD;
/** The author looks for something (hold.ts `FINDS`): a page drawn meanwhile leaves the cursor there. */
export const finding = () => (active() as HTMLElement | undefined)?.dataset?.finds !== undefined;
let pressed: Focus;
/** That box takes the focus from `from`, what was pressed. */
export const leaves = (from: Focus) => void (pressed = from);
/** Before the first sheet opens: what has the focus now. */
export const opens = () => void (opener = ahead() ? pressed : active());
/** After the last closes: back to it; that gone (drawn anew, a reload), to the tab of `place`, showing beside the page. */
export const refocus = (place = '') => {
  const [was, tab] = [opener, tabs[place]];
  // once the page is uncovered, as what is inert takes none, and what goes with the sheet is gone; not from the box that still
  // takes the words for a page that was refused, which goes back by itself
  setTimeout(() => ahead() || (was && was.isConnected !== false ? was : tab)?.focus?.());
};
export const CARD_ROW = 'loka-card-row'; // a row whose pressed value opens its card (settingsrows.tsx)
/** The line, or the row, `n` stands in: the nearest. */
export const lineOf = (n: Element | null | undefined) =>
  n?.closest?.<HTMLElement>(`[data-testid="loka-line"], [data-testid="${CARD_ROW}"]`);
/** The value of row `line` that opened the card under it; none of a line, whose pencil opens it. */
export const openedBy = (line: HTMLElement) =>
  line.dataset?.testid === CARD_ROW
    ? line.querySelector<HTMLElement>('[aria-expanded="true"]')
    : undefined;
/** A box in a line's tray, or a row's card, is left by a key: once nothing has the focus, the pencil of its line takes it,
 * or the value that opened the card. */
export function toPencil(box: Element) {
  const line = lineOf(box);
  const value = line && openedBy(line); // now: Escape is about to shut it
  whenLeft(() =>
    value?.isConnected ? value : line?.querySelector<HTMLElement>('[data-testid="loka-pen"]'),
  );
}
/** Once nothing has the focus, `to` takes it: after react-native-web's own, which leaves a box one turn after Enter. */
export function whenLeft(to: () => Focus) {
  const free = () => [bare(), null, undefined].includes(active());
  setTimeout(() => setTimeout(() => free() && to()?.focus?.()));
}
/** What the pane shows is about to go (the window narrowed, `place` opened from a sheet): focus in it goes to `place`'s tab. */
export function toTab(place: string) {
  const had = active();
  // once it is gone, unless something drawn since took the focus (Cmd-K's search field)
  const lost = () =>
    had?.isConnected === false && [had, bare(), null, undefined].includes(active());
  setTimeout(() => lost() && tabs[place]?.focus?.());
}
/** A tray's or a card's first box takes the cursor when a press on its line or row opened it, so what is typed next goes there; not on a reload,
 * nor on a phone, whose keyboard would cover it. */
export const enterTray = (n: unknown) => {
  const tray = n as HTMLElement | null;
  const on = globalThis.document?.activeElement;
  const line = tray && (lineOf(tray) ?? tray.parentElement); // the ways out are no line (ways.tsx)
  if (!on || !tray || tray.contains(on) || !line?.contains(on)) return; // a box in it that has the cursor keeps it
  firstBox(tray);
};
/** The cursor in the first box of `part`; not on a phone, whose keyboard would cover it. */
export const firstBox = (part: HTMLElement) =>
  globalThis.matchMedia?.('(pointer: coarse)').matches ||
  part.querySelector<HTMLElement>('input, textarea')?.focus();
/** What `el` scrolls in; none in a native build. */
export function scroller(el: HTMLElement) {
  let over = el.parentElement;
  while (over && !/auto|scroll/.test(getComputedStyle(over).overflowY)) over = over.parentElement;
  return over;
}
let due = ''; // what a search found, not in sight yet
/** The row called `key` is to be come to once it is drawn. */
export const seeks = (key: string) => void (due = key);
/** The ref of a row that `keys` name: come to when a search found it, its heading focused and at the top of what it
 * scrolls in, as the list under it may be longer than the window. */
export const arrives =
  (...keys: string[]) =>
  (n: unknown) => {
    if (!n || !keys.includes(due)) return;
    due = '';
    const row = n as HTMLElement;
    setTimeout(() => {
      const head =
        row.querySelector<HTMLElement>('[aria-expanded="true"]') ??
        row.querySelector<HTMLElement>('[role="button"]');
      const over = head && scroller(head);
      if (over)
        over.scrollTop += head.getBoundingClientRect().top - over.getBoundingClientRect().top;
      head?.focus({ preventScroll: true });
    }); // once the page it is on stands
  };
