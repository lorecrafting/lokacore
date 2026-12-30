// What a box does as it is left waits for the press that left it. A press takes the focus as it goes down, and a box that
// shut then would move what stands under it from beneath the finger: the press would come up on something else, and be lost.
let down = false;
export const pressing = () => down;
let left = false;
/** Whether the cursor has left one place, and the browser has not put it in the next. */
export const moving = () => left;
const leaves = () => ((left = true), void setTimeout(() => (left = false)));
globalThis.addEventListener?.('blur', leaves, true);
let acted = 0; // when a press or a key last came
/** Whether the author has done nothing for a second: no press, no key. Scrolling and moving the mouse are not doing. */
export const paused = () => Date.now() - acted >= 1000;
let waiting: (() => Promise<unknown>) | undefined;
/** Runs what waits, if anything does; done once it is. */
export async function settled() {
  const run = waiting;
  waiting = undefined;
  await run?.();
}
/** Runs `run` now, or, while a press is down, once it has come up and done what it does. */
export function afterPress(run: () => Promise<unknown>) {
  if (!down) return void run();
  void settled(); // an earlier box's
  waiting = run;
}
// mouse events: a touch sends them too, one after another, once it is known to be a tap. The main button's alone: a menu the
// system draws takes the others' coming up, as it does a Ctrl-click's
globalThis.addEventListener?.(
  'mousedown',
  (e) => void ((acted = Date.now()), (down = !e.button)),
  true,
);
globalThis.addEventListener?.(
  'keydown',
  (e) => void (/^(Arrow|Page|Home|End)/.test(e.key) || (acted = Date.now())),
  true,
);
for (const type of ['mouseup', 'dragend', 'contextmenu', 'blur'])
  globalThis.addEventListener?.(
    type,
    (e) => {
      if (type === 'blur' && e.target !== globalThis) return; // a control's own, not the window's
      down = false;
      setTimeout(() => void settled()); // its click comes first
    },
    true,
  );
