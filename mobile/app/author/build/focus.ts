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
/** Before the first sheet opens: what has the focus now. */
export const opens = () => void (opener = active());
/** After the last closes: back to it; that gone (drawn anew, a reload), to the tab of `place`, showing beside the page. */
export const refocus = (place = '') => {
  const [was, tab] = [opener, tabs[place]];
  // once the page is uncovered, as what is inert takes none, and what goes with the sheet is gone
  setTimeout(() => (was && was.isConnected !== false ? was : tab)?.focus?.());
};
/** A box in a line's tray is left by a key: once nothing has the focus, the pencil of its line takes it. */
export function toPencil(box: Element) {
  const line = box.closest('[data-testid="loka-line"]');
  const free = () => [bare(), null, undefined].includes(active());
  const pen = () => line?.querySelector<HTMLElement>('[data-testid="loka-pen"]');
  setTimeout(() => setTimeout(() => free() && pen()?.focus())); // after react-native-web's own: it leaves a box one turn after Enter
}
/** What the pane shows is about to go (the window narrowed, `place` opened from a sheet): focus in it goes to `place`'s tab. */
export function toTab(place: string) {
  const had = active();
  // once it is gone, unless something drawn since took the focus (Cmd-K's search field)
  const lost = () =>
    had?.isConnected === false && [had, bare(), null, undefined].includes(active());
  setTimeout(() => lost() && tabs[place]?.focus?.());
}
/** A tray's first box takes the cursor when a press on the line opened it, so what is typed next goes there; not on a reload,
 * nor on a phone, whose keyboard would cover it. */
export const enterTray = (n: unknown) => {
  const tray = n as HTMLElement | null;
  const on = globalThis.document?.activeElement;
  if (!on || !tray?.closest?.('[data-testid="loka-line"]')?.contains(on)) return;
  if (!globalThis.matchMedia?.('(pointer: coarse)').matches)
    tray.querySelector<HTMLElement>('input, textarea')?.focus();
};
