// Saving paused while a builder field is open (ruling 7; docs/system/book-ui.md#author-mode): the
// auto-hold wired to the author server's Hold.
import { autoHold } from './build.ts';

let asked: Promise<unknown> = Promise.resolve();
/** One at a time: the server keeps the last flag it got, so an on overtaking its off would stick.
 * A refused or failed request shows as no Held in the strip. */
const ask = (on: boolean) => {
  const send = () => fetch('/__author/hold', { method: 'POST', body: JSON.stringify({ on }) });
  return (asked = asked.then(send).catch(() => {}));
};
/** A builder field calls `focus` and `commit` (Enter, blur, a picker closing). */
export const hold = autoHold(
  ask,
  () => navigator.sendBeacon('/__author/hold', JSON.stringify({ on: false })),
  (release) => setTimeout(release),
);
/** A question asked within a gesture: compiles must not wait while the author thinks. */
export function question(ask: (answer: (yes: boolean) => void) => void) {
  hold.write(false);
  return new Promise<boolean>(ask).finally(() => hold.write(true));
}
