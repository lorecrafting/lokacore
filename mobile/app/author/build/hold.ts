// Saving paused while something is typed (ruling 7; docs/system/book-ui.md#author-mode): the auto-hold wired to the author
// server's Hold, and to every text box on the page at once, so no box can forget it.
import { textField } from '../prose_rules.ts';
import { autoHold } from './build.ts';
import { pressing } from './press.ts';

let asked: Promise<unknown> = Promise.resolve();
/** One at a time: the server keeps the last flag it got, so an on overtaking its off would stick.
 * A refused or failed request shows as no Held in the strip. */
const ask = (on: boolean) => {
  const send = () => fetch('/__author/hold', { method: 'POST', body: JSON.stringify({ on }) });
  return (asked = asked.then(send).catch(() => {}));
};
let sought = 0; // when a search was last gone to or typed in
const seeking = () => finds(globalThis.document?.activeElement) && Date.now() - sought < 1000; // mutate-skip: a pause in typing
/** Lets go once the press that left the box is over, and what is typed in a search gone on to: the reload would take the
 * page from under it. */
const soon = (release: () => void, ms = 0) =>
  void setTimeout(() => (pressing() || seeking() ? soon(release, 50) : release()), ms);
export const hold = autoHold(
  ask,
  () => navigator.sendBeacon('/__author/hold', JSON.stringify({ on: false })),
  soon,
);
export const isBox = (t: unknown): t is HTMLTextAreaElement => !!t && textField(t as HTMLElement);
let watch: ReturnType<typeof setInterval> | undefined;
const letGo = () => (clearInterval(watch), (watch = undefined), hold.commit());
/** The box with the cursor has words typed in it, not yet saved. */
export const typing = () => {
  hold.focus();
  // Safari sends no blur from a box taken off the page
  watch ??= setInterval(() => isBox(document.activeElement) || letGo(), 1000); // mutate-skip: timing
};
// from its first letter: the cursor alone holds nothing
globalThis.document?.addEventListener?.(
  'input',
  (e) => (saves(e.target) ? typing() : seeks(e)),
  true,
);
/** On a box the page puts the author in: a null here is react-native-web's one way not to put the caret back where it last
 * saw it, just after the box is drawn; a letter typed by then would stand after the next. */
export const CARET = { secureTextEntry: null } as object;
/** On a search box: it saves nothing, so a compile waits only for a pause in what is typed there. */
export const FINDS = { dataSet: { finds: '' } } as object;
const finds = (t: unknown) => isBox(t) && t.dataset?.finds !== undefined;
const saves = (t: unknown) => isBox(t) && !finds(t);
const seeks = (e: Event) => finds(e.target) && (sought = Date.now());
globalThis.document?.addEventListener?.('focus', seeks, true);
// straight on to another box, that one has the Hold; blur, as a box that goes as it is left (ahead.ts) sends no focusout here
globalThis.document?.addEventListener?.('blur', (e) => saves(e.relatedTarget) || letGo(), true);
/** A question asked within a gesture: compiles must not wait while the author thinks. */
export function question(ask: (answer: (yes: boolean) => void) => void) {
  hold.write(false);
  return new Promise<boolean>(ask).finally(() => hold.write(true));
}
