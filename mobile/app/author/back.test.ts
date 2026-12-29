// The caret of a box left and drawn anew (build/back.ts), which a browser may be about to select all of.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins

const heard: Record<string, ((e: object) => void)[]> = {};
const listen = (type: string, run: (e: object) => void) => void (heard[type] ??= []).push(run);
Object.assign(globalThis, {
  document: { activeElement: null, addEventListener: listen },
  addEventListener: listen,
});
const { back } = await import('./build/back.ts');
const { focusing } = await import('./build/formwrite.ts');
const say = (type: string, target: object) => heard[type].forEach((run) => run({ target }));
/** A box of `value` as it is drawn. */
const drawn = (value: string) => {
  const box = {
    ...{ tagName: 'INPUT', type: 'text', dataset: { box: 'hall health' }, value },
    ...{ selectionStart: 0, selectionEnd: 0 },
    setSelectionRange(start: number, end: number) {
      [this.selectionStart, this.selectionEnd] = [start, end];
    },
  };
  focusing('hall health', () => {}).ref(box);
  return box;
};
const at = (t: ReturnType<typeof drawn>) => [t.selectionStart, t.selectionEnd];

// Breaks: a caret put back as the box takes the focus, over the selection the browser is making just then and cannot be asked
// about: 700 typed over a selected 600 saved as 600700. Or the caret not put back in a box drawn anew; or an older one than
// that of the last letter, amid what is typed.
test('a box drawn anew has its caret where it was, and one that takes the focus is left alone', () => {
  const comes = (why: string) => {
    const anew = drawn('600');
    const placed = at(anew);
    let moved = false;
    const as = { ...anew, setSelectionRange: () => void (moved = true) };
    say('focusin', as);
    assert.equal(moved, false, `the browser no longer has what it was selecting, ${why}`);
    assert.deepEqual(placed, [1, 1], `the caret is lost, ${why}`);
  };
  const old = drawn('600');
  assert.deepEqual(at(old), [3, 3], 'after its words');
  old.setSelectionRange(1, 1);
  say('focusout', old);
  comes('in a box left');

  const long = { ...drawn('7000'), selectionStart: 4, selectionEnd: 4 };
  say('input', long); // drawn anew under the typing: Safari sends no focusout for the one gone
  assert.deepEqual(at(drawn('7000')), [4, 4], 'the older caret is back amid what is typed');

  const kept = JSON.stringify({ box: 'hall health', at: [1, 1] });
  const getItem = (key: string) => (key === 'loka-build-caret' ? kept : null);
  Object.assign(globalThis, { sessionStorage: { getItem, removeItem() {} } });
  back();
  comes('over a reload');
});
