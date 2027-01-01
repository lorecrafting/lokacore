// The page updates when the box is left (ruling 7; docs/system/book-ui.md#author-mode): the auto-hold wired to the author
// server's Hold, and to every text box on the page at once, so no box can forget it.
import { textField } from '../prose_rules.ts';
import { autoHold } from './build.ts';
import { paused, pressing } from './press.ts';

let asked: Promise<unknown> = Promise.resolve();
let going: (() => void) | undefined; // a reload is asked for, and the page still stands: undoes that
let waits: unknown; // a reload that waits
/** One at a time: the server keeps the last flag it got, so an on overtaking its off would stick.
 * A refused or failed request shows as no Held in the strip. */
const ask = (on: boolean) => {
  if (on) going?.(); // before anything is sent, as this ends what is on its way
  const send = () => fetch('/__author/hold', { method: 'POST', body: JSON.stringify({ on }) });
  return (asked = asked.then(send).catch(() => {}));
};
/** Lets go once the press that left the box is over: the reload would take the page from under it. */
const soon = (release: () => void, ms = 0) =>
  void setTimeout(() => (pressing() ? soon(release, 50) : release()), ms);
export const hold = autoHold(
  ask,
  () => navigator.sendBeacon('/__author/hold', JSON.stringify({ on: false })),
  soon,
);
/** Runs `reload` once the author pauses: one that came between two presses would lose the second. Five seconds at most, a menu
 * or two worked through at once: someone who never pauses still gets the compile. A box typed in since keeps it out as it
 * does any compile, and the five seconds start once it is left. A page `busy` for half that second, as with the compile
 * itself, may have a press it has not heard yet: it looks once more. The game's own clock, a few times a second, is
 * shorter even on a slow computer. A page out of sight has no press to hear, only slow timers: it reloads before the author
 * is back at it. The page stands till the new one answers: a press that writes by then, or a letter in a box, keeps it, and
 * the reload waits again. */
export const oncePaused = (reload: () => void, by = Date.now() + 5000, busy = true): void => {
  const at = Date.now();
  const again = (by?: number) =>
    void (waits = setTimeout(
      () => ((waits = undefined), oncePaused(reload, by, Date.now() - at > 500)), // late: it was busy
      50,
    ));
  if (hold.on()) again();
  else if (pressing() || (((busy && !globalThis.document?.hidden) || !paused()) && at < by))
    again(by);
  else {
    going = () => ((going = undefined), globalThis.stop?.(), waits || oncePaused(reload));
    reload();
  }
};
/** Build's own reload is under way. */
export const reloading = () => !!going;
export const isBox = (t: unknown): t is HTMLTextAreaElement => !!t && textField(t as HTMLElement);
let watch: ReturnType<typeof setInterval> | undefined;
/** Words typed for a box still to be drawn, the author gone from them (ahead.ts): no update comes before they are in it. */
export const landing = new Set<object>();
const letGo = () => landing.size || (clearInterval(watch), (watch = undefined), hold.commit());
/** The box with the cursor has words typed in it, not yet saved. */
export const typing = () => {
  hold.focus();
  // Safari sends no blur from a box taken off the page
  watch ??= setInterval(() => isBox(document.activeElement) || letGo(), 1000); // mutate-skip: timing
};
// from its first letter: the cursor alone holds nothing
globalThis.document?.addEventListener?.('input', (e) => saves(e.target) && typing(), true);
/** On a box the page puts the author in: a null here is react-native-web's one way not to put the caret back where it last
 * saw it, just after the box is drawn; a letter typed by then would stand after the next. */
export const CARET = { secureTextEntry: null } as object;
type Box = HTMLTextAreaElement;
const carets = new WeakMap<Box, [string, number, number]>(); // each box's words and caret as a redraw begins
/** The ref of a box of words: `first` as it is drawn, its caret kept at each redraw. React gives a box its words again at each,
 * and a browser puts the caret of one not typed in before them: what is typed next would stand in front. */
export const redrawn = (first?: (box: Box) => void) => {
  let box: Box | null = null;
  return (n: unknown) => {
    if (!n && box) carets.set(box, [box.value, box.selectionStart, box.selectionEnd]);
    if (!(box = n as Box | null)) return;
    const was = carets.get(box);
    if (!was) return first?.(box);
    const end = box.value.length;
    const [from, to] = was[0] === box.value ? [was[1], was[2]] : [end, end]; // other words: after them
    if (box.selectionEnd !== to) box.setSelectionRange(from, to);
  };
};
/** On a search box: it saves nothing, so a compile does not wait for it. */
export const FINDS = { dataSet: { finds: '' } } as object;
export const saves = (t: unknown): t is HTMLTextAreaElement =>
  isBox(t) && t.dataset?.finds === undefined;
// straight on to another box, that one has the Hold; blur, as a box that goes as it is left (ahead.ts) sends no focusout here
globalThis.document?.addEventListener?.('blur', (e) => saves(e.relatedTarget) || letGo(), true);
/** A question asked within a gesture: compiles must not wait while the author thinks. */
export function question(ask: (answer: (yes: boolean) => void) => void) {
  hold.write(false);
  return new Promise<boolean>(ask).finally(() => hold.write(true));
}
