// Where the focus goes when a panel closes (docs/system/book-ui.md#author-mode, Sheets; Page and pane).
type Focus = { focus?: () => void; isConnected?: boolean } | null | undefined;
let opener: Focus;
const tabs: Record<string, Focus> = {}; // the places' tabs as drawn
const active = () => globalThis.document?.activeElement as Focus;
/** What has the focus when nothing does. */
const bare = () => globalThis.document?.body as Focus;
export const tabRef = (id: string) => ({ ref: (n: Focus) => void (tabs[id] = n) });
/** Before the first sheet opens: what has the focus now. */
export const opens = () => void (opener = active());
/** After the last closes: back to it; that gone (drawn anew, a reload), to the tab of `place`, showing beside the page. */
export const refocus = (place = '') => {
  const to = opener && opener.isConnected !== false ? opener : tabs[place];
  setTimeout(() => to?.focus?.()); // once the page is uncovered: what is inert takes none
};
/** What the pane shows is about to go (the window narrowed, `place` opened from a sheet): focus in it goes to `place`'s tab. */
export function toTab(place: string) {
  const had = active();
  // once it is gone, unless something drawn since took the focus (Cmd-K's search field)
  const lost = () =>
    had?.isConnected === false && [had, bare(), null, undefined].includes(active());
  setTimeout(() => lost() && tabs[place]?.focus?.());
}
