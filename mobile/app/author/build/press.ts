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
  const back = e.key === 'Backspace';
  if (e.key.length > 1 && !back) return;
  if (e.metaKey || e.ctrlKey || ![document.body, left].includes(e.target)) return;
  e.preventDefault();
  e.stopImmediatePropagation(); // nor are they the page's own keys
  typed = back ? typed.slice(0, -1) : typed + e.key;
};
/** Keeps them from Tab's `e` on, for the line `key`, while `run` leaves its box; true from `run`: that line's box opens. */
export async function typeAhead(
  e: { preventDefault: () => void; target: unknown },
  key: string,
  run: () => Promise<boolean>,
) {
  e.preventDefault();
  [typed, left, next] = ['', e.target, key];
  globalThis.addEventListener?.('keydown', type, true);
  let opens = false;
  try {
    opens = await run();
  } finally {
    if (!opens) typeOut();
  }
}
/** Keeps no more, and types them in the box in focus: that line's, or the box left if it would not shut. */
export function typeOut(key?: string) {
  globalThis.removeEventListener?.('keydown', type, true);
  if (typed && (key === next || document.activeElement === left)) {
    if (!key) (left as HTMLTextAreaElement).readOnly = false; // the save is over; the redraw that says so is still to come
    document.execCommand('insertText', false, typed);
  }
  typed = '';
}
