// What is typed in a Book line outlives its field (docs/system/book-ui.md#author-mode, Edit in place;
// linedraft.ts). The page here loads as after a reload: sessionStorage already holds a line's words.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins
import { BUILD, ink } from './build/build.ts';
import { bind, tagged } from './prose_rules.ts';

const LOFT = 'room.loft.description';
const HALL = 'room.hall.description';
const FORM = 'loka-build-form';
const stored = new Map([
  [FORM, JSON.stringify({ farm: { lines: [[LOFT, '["A low loft.","A high loft."]']] } })],
]);
const hides: (() => void)[] = [];
const edits: any[] = [];
const asked: string[] = []; // the words of each /line
let answers: ([number, unknown] | Promise<[number, unknown]>)[] = []; // the next /line and /edit answers, in order
Object.assign(globalThis, {
  localStorage: { getItem: (k: string) => (k === BUILD ? '{"on":true}' : null), setItem() {} },
  sessionStorage: {
    getItem: (k: string) => stored.get(k) ?? null,
    setItem: (k: string, v: string) => stored.set(k, v),
  },
  addEventListener: (type: string, f: () => void) => type === 'pagehide' && hides.push(f),
});
const build = await import('./build/Build.tsx');
const { go, line, ownLine, shut } = await import('./build/field.tsx');
const { under } = await import('./build/here.tsx');
const { known } = await import('./build/known.ts');
const { openIn } = await import('./build/one.ts');
const { strip } = await import('./build/source.ts');
const { give } = await import('./build/given.ts');
const seen = new Map<string, string>();
const said = new Map([
  [LOFT, 'A low loft.'],
  [HALL, 'A wide hall.'],
]);
const api = async (path: string, body?: object, world?: string): Promise<[number, any]> => {
  // Breaks: a line asked of, or written in, whichever world the server has open.
  if (/^\/(line|edit)/.test(path)) assert.equal(world, 'farm');
  if (path.startsWith('/line')) asked.push(new URLSearchParams(path.slice(6)).get('words')!);
  if (path === '/story') return [200, { map: [] }];
  if (['/todo', '/templates'].includes(path)) return [200, []];
  if (path === '/hold') return [200, null];
  if (path === '/edit') edits.push(body);
  return answers.shift()!;
};
build.install({ seen, said, redraw() {}, api, world: 'farm' } as never);
// Breaks: after a hot update with the next world's build, the farm's lines sent to that world (`api` above).
build.install({ seen, said, redraw() {}, api, world: 'mill' } as never);

const tick = () => new Promise((r) => setTimeout(r));
const at = (words: string) => ({ file: 'world/loft.md', line: 4, was: words, words });
const drawn = (key: string) => {
  const shown = tagged(key, said.get(key)!);
  bind(seen, shown, key);
  return line({ children: shown } as never) as any;
};
const field = (key = LOFT) =>
  nodes(drawn(key).children).find((n: any) => n.type === 'TextInput')?.props;
/** Taps `key`'s line, which the file holds as `disk`; its open field. */
async function tap(key = LOFT, disk = said.get(key)!) {
  answers = [[200, at(disk)]];
  drawn(key).onPress();
  await tick();
  return field(key);
}
const press = (label: string) =>
  nodes(drawn(LOFT).children)
    .find((n: any) => n.props?.accessibilityRole === 'button' && n.props.children === label)
    .props.onPress();
/** The strip's words, Checks' count and ink last, as it drew itself last: a change with no redraw stays off it. */
let chips: string[] = [];
const draws = () => {
  const on = nodes(build.Strip({ children: 'book' })).filter(
    (n: any) => typeof n.props?.children === 'string',
  );
  chips = on.map((n: any) => `${n.props.children} ${n.props.style?.color}`);
  strip.redraw = draws;
};
draws();
const checks = () => chips.find((c) => c.startsWith('Checks'));
/** Checks' rows for the lines not saved: what each says, and its button's press. */
const rows = () =>
  [build.sheets.checks.body()]
    .flat()
    .filter((r: any) => r?.key?.startsWith('typed '))
    .map((r: any) => {
      const [link, button] = nodes(r).filter((n: any) => n.props?.onPress);
      const says = nodes(r)
        .flatMap((n: any) => n.props?.children)
        .filter((c) => typeof c === 'string' && !['Discard', 'Restore'].includes(c));
      return { says, open: link.props.onPress, press: button.props.onPress };
    });
const says = () => rows().map((r) => r.says);
const LEFT = (words: string, name = 'loft') => [': description not saved.', name, words];
/** The Book lines' words a reload would bring back now. */
const kept = () => {
  hides.forEach((f) => f());
  return JSON.parse(stored.get(FORM)!).farm.lines;
};
/** Types in the loft's field and leaves it for the hall's, its save refused. */
async function leave(typed: string, key = LOFT, next = HALL) {
  shut();
  const input = await tap(key);
  input.onChangeText(typed);
  answers = [[500, 'no such file']];
  input.onBlur();
  await tick();
  await tap(next);
  assert.equal(field(key), undefined, 'the tap on another line was refused');
}

// Breaks: a reload dropping the typed words, or bringing them back with nothing said; the pagehide
// store missing words typed since.
test('typed words outlive a reload, and Checks names their line', async () => {
  assert.deepEqual(says(), [LEFT('A high loft.')], 'nothing says the line was not saved');
  const input = await tap();
  assert.equal(input.defaultValue, 'A high loft.');
  assert.deepEqual(says(), [], 'Checks names the line whose field shows the words');
  input.onChangeText('A bare loft.');
  assert.deepEqual(kept(), [[LOFT, '["A low loft.","A bare loft."]']]);
  input.onKeyPress({ nativeEvent: { key: 'Escape' } });
});

// Breaks: a refused save's words lost at the tap on another line, or lost with nothing said.
test('a refused save, then a tap on another line: the words come back', async () => {
  await leave('A bare loft.');
  answers = [[200, at('A low loft.')]];
  rows()[0].open(); // its row opens it, as a tap on it does
  await tick();
  const input = field();
  assert.equal(input.defaultValue, 'A bare loft.');
  input.onKeyPress({ nativeEvent: { key: 'Escape' } });
});

// Breaks: a row of a room line, which stands shut under its sentence and no page binds, asking the owner's editor for its
// source; or a line of nobody here taken for one.
test("a room line's row opens it where it stands", async () => {
  const [NAME, ROOM, WORDS] = ['npc.thief.name', 'npc.thief.room', 'Sly Tom leans here.'];
  const was = known.here;
  known.here = () => 'loft';
  give({
    game: {
      view: () => ({ view: { entities: [{ id: 'e1', name: NAME, kind: 'npc' }] } }),
      text: () => WORDS,
      entityIds: () => ({ 'c@1:npc/thief': 'e1' }),
    },
    canon: () => ({ npcs: { 'c@1:npc/thief': { name: NAME, room_line: ROOM } } }),
    here: () => 'loft',
  } as never);
  answers = [[200, {}]];
  assert.equal(go(ROOM), false, 'another page is drawn over the room');
  const page = nodes(under()).find((n: any) => n.props?.ref).props.ref;
  page({});
  answers = [[200, at(WORDS)]];
  assert.equal(go(ROOM), true, 'its source was asked for');
  assert.equal(openIn('loft'), 'npc:thief', 'its sentence stands open');
  await tick();
  const own = nodes(ownLine({ key: ROOM, words: WORDS }, {}));
  assert.equal(own.find((n: any) => n.type === 'TextInput')?.props.defaultValue, WORDS);
  shut();
  answers = [[200, {}]];
  assert.equal(go('npc.elsewhere.room'), false);
  await tick();
  page(null);
  known.here = was;
});

// Breaks: a line tapped while the server has another world open called no line of words.
test('a line of a world the server has closed says so', async () => {
  answers = [[421, 'This page shows farm.']];
  drawn(LOFT).onPress();
  await tick();
  assert.ok(
    nodes(drawn(LOFT).children).some((n: any) => n.props?.children === '\nThis page shows farm.'),
  );
  shut();
});

// Breaks: a refusal that comes after its field closed saying nothing (Build turned off meanwhile).
test('a save refused after its field closed is counted on the strip; one that went through is not', async () => {
  for (const [status, count] of [
    [500, `Checks 1 ${ink('warning')}`],
    [200, `Checks ${ink('dim')}`],
  ] as const) {
    const input = await tap();
    input.onChangeText('A bare loft.');
    let answer = (_: [number, unknown]) => {};
    answers = [new Promise((r) => (answer = r))];
    input.onSubmitEditing();
    shut();
    answer([status, { id: 1 }]);
    await tick();
    draws(); // as Build.tsx `wrote` does
    assert.equal(checks(), count, `${status}`);
  }
  assert.deepEqual(kept(), []);
});

// Breaks: words typed over a line that changed on disk since written over it with no question, also
// after they were left again with the question open.
test('kept words over a line changed since ask Keep mine or Take theirs', async () => {
  await leave('A bare loft.');
  const again = await tap(LOFT, 'A cold loft.');
  again.onChangeText('A bare, dry loft.');
  await tap(HALL);
  assert.equal((await tap(LOFT, 'A cold loft.')).defaultValue, 'A bare, dry loft.');
  assert.match(JSON.stringify(drawn(LOFT)), /Changed on disk since you opened it\. A cold loft\./);
  edits.length = 0;
  answers = [[200, { id: 2 }]];
  press('Keep mine');
  await tick();
  assert.deepEqual(edits, [{ ...at('A cold loft.'), words: 'A bare, dry loft.', key: LOFT }]);
});

// Breaks: a line saved or cancelled still named unsaved, its old words back in the field at the next tap;
// a save whose answer a reload cut off asking about its own words.
test('a saved or cancelled line keeps no words', async (t) => {
  const ends: Record<string, (input: any) => void> = {
    saved: (input) => ((answers = [[200, { id: 3 }]]), input.onSubmitEditing()),
    Esc: (input) => input.onKeyPress({ nativeEvent: { key: 'Escape' } }),
    Cancel: () => press('Cancel'),
    'typed back': (input) => (input.onChangeText('A low loft.'), shut()),
    'Take theirs': (input) => {
      answers = [
        [409, null],
        [200, at('A cold loft.')],
      ];
      input.onSubmitEditing();
    },
  };
  Object.assign(globalThis, { matchMedia: () => ({ matches: true }) }); // a phone: it shows Cancel
  t.after(() => delete (globalThis as { matchMedia?: unknown }).matchMedia);
  for (const [how, end] of Object.entries(ends)) {
    const input = await tap();
    input.onChangeText('A bare loft.');
    assert.equal(kept().length, 1);
    end(input);
    await tick();
    if (how === 'Take theirs') press(how);
    assert.deepEqual(kept(), [], how);
  }
  await leave('A bare loft.');
  await tap(LOFT, 'A bare loft.');
  assert.deepEqual(kept(), [], 'saved, no answer');
});

// Breaks: the page moving under a finger as a line is left unsaved, opened or discarded: the strip above it
// gaining a note or a button (loka-4ndk5: the press on what moved is lost).
test('the strip draws the same controls with a line unsaved as with none', async () => {
  await tap(HALL);
  const calm = chips;
  await leave('A bare loft.');
  assert.deepEqual(
    chips,
    calm.map((c) => (c.startsWith('Checks') ? `Checks 1 ${ink('warning')}` : c)),
  );
  rows()[0].press();
  draws();
  assert.deepEqual(chips, calm, 'discarded');
});

// Breaks: a double tap on Discard dropping the next line's words too, or no way back from it; a reload, or an
// edit since, bringing back what was discarded.
test('two taps on Discard drop no line; one drops its own, until the next edit', async () => {
  await leave('A bare loft.');
  await leave('A long hall.', HALL, LOFT);
  shut();
  const both = [LEFT('A long hall.', 'hall'), LEFT('A bare loft.')];
  assert.deepEqual(says(), both);
  const DROPPED = [': description discarded.', 'hall', 'A long hall.'];
  rows()[0].press();
  assert.deepEqual(says(), [DROPPED, both[1]]);
  assert.equal(kept().length, 1);
  rows()[0].press();
  assert.deepEqual(says(), both);
  assert.equal(kept().length, 2);
  for (const row of rows()) row.press();
  (await tap()).onChangeText('A low loft, again.');
  shut();
  assert.deepEqual(says(), [DROPPED, LEFT('A low loft, again.')]);
  rows()[1].press();
});

// Breaks: a line named unsaved for good though its save landed, only the answer lost; its words dropped while
// the file holds others, or on a server that is down, or for another line's same words.
test('a message drops the words the file already holds, and no others', async () => {
  const none: [number, unknown] = [404, 'no source line'];
  const down = Promise.reject(new Error('down'));
  down.catch(() => {});
  const cases: [typeof answers, string[], boolean][] = [
    [[none, [200, at('A bare loft.')]], ['A low loft.', 'A bare loft.'], false],
    [[[200, at('A low loft.')]], ['A low loft.'], true],
    [[none, none], ['A low loft.', 'A bare loft.'], true],
    [[down], ['A low loft.'], true],
  ];
  for (const [answer, words, stays] of cases) {
    await leave('A bare loft.');
    asked.length = 0;
    answers = answer;
    build.hear({} as never);
    await tick();
    assert.deepEqual(asked, words);
    assert.equal(kept().length, +stays);
    assert.equal(checks(), stays ? `Checks 1 ${ink('warning')}` : `Checks ${ink('dim')}`);
  }
});
