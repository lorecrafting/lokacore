// What a box does as it is left waits for the press that left it. A press takes the focus as it goes down, and a box that
// shut then would move what stands under it from beneath the finger: the press would come up on something else, and be lost.
let down = false;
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
globalThis.addEventListener?.('mousedown', (e) => void (down = !e.button), true);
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
// The letters typed after Tab, while the box left saves and the next one opens: no box is there to take them.
let typed = '';
let left: unknown;
let next: string | undefined;
const type = (e: KeyboardEvent) => {
  if (e.key.length > 1 || e.metaKey || e.ctrlKey || ![document.body, left].includes(e.target))
    return;
  e.preventDefault();
  e.stopImmediatePropagation(); // nor are they the page's own keys
  typed += e.key;
};
/** Keeps them from now on for the line `key`, `box` being left. */
export function typeAhead(box: unknown, key: string) {
  [typed, left, next] = ['', box, key];
  globalThis.addEventListener?.('keydown', type, true);
}
/** Keeps no more, and types them in the box in focus if it is that line's. */
export function typeOut(key?: string) {
  globalThis.removeEventListener?.('keydown', type, true);
  if (typed && key === next) document.execCommand('insertText', false, typed);
  typed = '';
}
