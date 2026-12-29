// The caret of a box left and drawn anew (build/back.ts), with the selection the browser has made as the page hears the focus.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins

const heard: Record<string, ((e: object) => void)[]> = {};
const listen = (type: string, run: (e: object) => void) => void (heard[type] ??= []).push(run);
Object.assign(globalThis, {
  document: { activeElement: null, addEventListener: listen },
  addEventListener: listen,
});
await import('./build/back.ts');
const say = (type: string, target: object) => heard[type].forEach((run) => run({ target }));
/** A box as it is drawn, with `at` its selection. */
const drawn = (box: string, ...at: [number, number]) => ({
  ...{
    tagName: 'INPUT',
    type: 'text',
    dataset: { box },
    selectionStart: at[0],
    selectionEnd: at[1],
  },
  setSelectionRange(start: number, end: number) {
    [this.selectionStart, this.selectionEnd] = [start, end];
  },
});
const at = (t: ReturnType<typeof drawn>) => [t.selectionStart, t.selectionEnd];

// Breaks: a number typed over the one Tab selected joined to it, 700 then 800 saved as 700800, as the caret the box had when
// left is put back in place of the selection, or later amid the 800; or that caret not put back in a box drawn anew with none.
test('a box come back to has its caret where it was, unless its words come selected', () => {
  const old = drawn('hall health', 3, 3);
  say('focusin', old);
  Object.assign(old, { selectionStart: 1, selectionEnd: 1 });
  say('focusout', old);

  const tabbed = drawn('hall health', 0, 3);
  say('focusin', tabbed);
  assert.deepEqual(at(tabbed), [0, 3], 'the selected number is no longer selected');
  const typed = drawn('hall health', 3, 3); // drawn anew under the typing: Safari sends no focusout for the one gone
  say('focusin', typed);
  assert.deepEqual(at(typed), [3, 3], 'the older caret is back amid what is typed');

  say('focusin', old);
  say('focusout', old);
  const plain = drawn('hall health', 3, 3);
  say('focusin', plain);
  assert.deepEqual(at(plain), [1, 1], 'the caret is lost');
});
