// size: allow 530, the scene rows', pages' and trigger's cases share one mocked /source and /restructure harness
// A scene's rows in Build (slice 5.2, scene-structure-rulings §1, §3-§5): `.scene` line acts and
// `.cut` page acts through one /restructure on the shown bytes, a refused act greyed with why and
// sending nothing, a modal trigger's switch and the op's Undo.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins

const stored: Record<string, string> = {};
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => stored[k] ?? null,
    setItem: (k: string, v: string) => (stored[k] = v),
  },
});
const { lines, scenic } = await import('./build/scene.tsx');
const { cutPages, drawPages } = await import('./build/cutpages.tsx');
const pages = (file: string) => drawPages(cutPages(file) ?? []);
const { known } = await import('./build/known.ts');
const { onSaved, refused, run, running, wire } = await import('./build/roomedit.tsx');
const { BUSY, opened } = await import('./build/formwrite.ts');

const files: Record<string, string> = {};
const sent: [string, any][] = [];
let answer: [number, unknown] = [409, 'stale'];
const tick = () => new Promise((r) => setTimeout(r));
const api = async (path: string, body?: any): Promise<[number, any]> => {
  if (path.startsWith('/source')) {
    const file = decodeURIComponent(path.split('file=')[1] ?? '');
    return file in files ? [200, { bytes: files[file], sha256: `sha ${file}` }] : [404, 'gone'];
  }
  sent.push([path.split('?')[0], body]);
  return answer;
};
wire(
  api,
  () => {},
  () => {},
);
const stop = { stopPropagation() {} };
let prevented = 0;
/** A keydown on line `n`'s row, its target a `tag`. */
async function key(all: any[], file: string, n: number, k: string, alt = true, tag = 'DIV') {
  sent.length = 0;
  const row = all.find((x) => x.key === `${file}:${n}`).props.children[0];
  row.props.onKeyDown({
    altKey: alt,
    key: k,
    target: { tagName: tag },
    preventDefault: () => prevented++,
  });
  while (running()) await tick();
}
const ops = () => sent.map(([, b]) => b.op);

/** `file`'s drawn rows once its bytes are read, with line `n` opened. */
async function drawn(draw: () => unknown, file: string, n: number) {
  known.files = {}; // a new /story: read again
  draw();
  await tick();
  opened.add(`${file}:${n}`);
  return nodes(draw());
}
/** The act or greyed act named `name`: a button whose first words are it. */
const named = (all: any[], name: string) =>
  all.find(
    (x) =>
      x.props?.accessibilityRole === 'button' &&
      nodes(x.props.children)[0]?.props?.children === name,
  );
async function press(el: any) {
  sent.length = 0;
  el.props.onPress(stop);
  while (running()) await tick();
}

// Breaks: a move aimed at the wrong line or direction, or sent at a hash other than the bytes shown.
test('Move down on line 3 sends one /restructure of {move:3, by:1} at the shown sha', async () => {
  files['scenes/a.scene'] = 'npc: bram\n\n- A #a\n  * x\n- B #b\n  * y\n';
  const all = await drawn(() => lines('scenes/a.scene'), 'scenes/a.scene', 3);
  await press(named(all, 'Move down line 3'));
  assert.deepEqual(sent, [
    [
      '/restructure',
      { file: 'scenes/a.scene', was: 'sha scenes/a.scene', op: { move: 3, by: 1 }, carry: [] },
    ],
  ]);
  opened.add('scenes/a.scene:5');
  await press(named(nodes(lines('scenes/a.scene')), 'Move up line 5'));
  assert.deepEqual(ops(), [{ move: 5, by: -1 }]);
});

// Breaks: Alt-arrows not moving the line, a plain arrow or a key typed in an input moving it, or the
// page scrolling as well (no preventDefault); Alt-Enter pressed again shutting the Add menu (loka-hcnlh.53).
test('Alt-ArrowUp on a row moves its line; without Alt or inside an input it does nothing', async () => {
  const file = 'scenes/a.scene';
  const all = await drawn(() => lines(file), file, 5);
  await key(all, file, 5, 'ArrowUp', false);
  await key(all, file, 5, 'ArrowUp', true, 'INPUT');
  assert.deepEqual([ops(), prevented], [[], 0]);
  await key(all, file, 5, 'ArrowUp');
  assert.deepEqual([ops(), prevented], [[{ move: 5, by: -1 }], 1]);
  for (const _ of [1, 2]) await key(all, file, 5, 'Enter');
  assert.ok(named(nodes(lines(file)), 'words line'), 'Alt-Enter twice: the Add menu still open');
});

// Breaks: bytes changed under a new /story still drawn as first read; Add's kinds not opening or
// sending the wrong kind; a kind's label (`words line`, a bare `choice`) mangled.
test('a new /story re-reads the lines; Add after, words line sends {add:{after, kind}}', async () => {
  const file = 'scenes/a.scene';
  files[file] = 'npc: bram\n\n- A #a\n  * x\n- C #c\n  * y\n';
  let all = await drawn(() => lines(file), file, 3);
  assert.ok(named(all, 'Move up line 5'));
  assert.ok(
    nodes(all).some((x) => x.props?.children === '- C #c'),
    'the old bytes still drawn',
  );
  await press(named(all, 'Add after line 3'));
  all = nodes(lines(file));
  assert.ok(named(all, 'choice') && !named(all, 'choice line'), 'a kind not a line is bare');
  await press(named(all, 'words line'));
  assert.deepEqual(ops(), [{ add: { after: 3, kind: 'words' } }]);
});

// Breaks: the speaker kind greyed though the header names roles, sent without its role, or offered
// pressable with no role named, or one role named twice offered twice.
test('Add offers a speaker line per header role and sends its value; none named stays refused', async () => {
  const file = 'scenes/r.scene';
  files[file] = 'npc: bram\nwith: nell\n\n- A #a\n  * x\n';
  let all = await drawn(() => lines(file), file, 4);
  await press(named(all, 'Add after line 4'));
  all = nodes(lines(file));
  assert.ok(named(all, 'speaker line bram'));
  await press(named(all, 'speaker line nell'));
  assert.deepEqual(ops(), [{ add: { after: 4, kind: 'speaker', value: 'nell' } }]);
  files['scenes/b.scene'] = '- A #a\n  * x\n';
  all = await drawn(() => lines('scenes/b.scene'), 'scenes/b.scene', 1);
  await press(named(all, 'Add after line 1'));
  all = nodes(lines('scenes/b.scene'));
  assert.equal(named(all, 'speaker line').props.disabled, true);
  files['scenes/g.scene'] = 'npc: guard\nwith: guard\n\n- A #a\n  * x\n';
  all = await drawn(() => lines('scenes/g.scene'), 'scenes/g.scene', 4);
  await press(named(all, 'Add after line 4'));
  all = nodes(lines('scenes/g.scene'));
  const guard = all.filter((x) => x.props?.accessibilityRole === 'button');
  const once = guard.filter(
    (x) => nodes(x.props.children)[0]?.props?.children === 'speaker line guard',
  );
  assert.equal(once.length, 1); // a role named twice is offered once
});

// Breaks: a refused act drawn pressable, without its reason, or sending anyway (by press or Alt-key).
test('a cross-depth move and an empty cut are greyed with the refusal and send nothing', async () => {
  files['scenes/b.scene'] = '- A #a\n  * x\n  - Deep #d\n- B #b\n';
  let all = await drawn(() => lines('scenes/b.scene'), 'scenes/b.scene', 3);
  const down = named(all, 'Move down line 3');
  assert.deepEqual(
    [down.props.disabled, nodes(down).at(-1).props.children],
    [true, 'no choice below'],
  );
  await key(all, 'scenes/b.scene', 3, 'ArrowDown');
  assert.deepEqual([sent, refused()], [[], 'no choice below']);
  files['scenes/c.cut'] = 'Mist.\n---\n';
  all = await drawn(() => pages('scenes/c.cut'), 'scenes/c.cut', 1);
  const remove = named(all, 'Remove');
  assert.deepEqual(
    [remove.props.disabled, nodes(remove).at(-1).props.children],
    [true, 'a cutscene needs a page'],
  );
});

// Breaks: a page not drawn whole in its one box, misnumbered, or the end mark drawn; a page's Move up or Alt-ArrowDown aimed
// at the wrong line or direction; its acts drawn before its number is pressed.
test('a cut draws each page once under its number, its end mark not at all; page moves send {move, by}', async () => {
  const file = 'scenes/d.cut';
  files[file] = 'A.\n\nB.\nC.\n---\n';
  const all = await drawn(() => pages(file), file, 3);
  const boxes = all.filter((x) => x.type === 'TextInput');
  assert.deepEqual(
    boxes.map((x) => [x.props.accessibilityLabel, x.props.defaultValue]),
    [
      ['Page 1', 'A.'],
      ['Page 2', 'B.\nC.'],
    ],
  );
  assert.deepEqual([named(all, 'Page 1'), named(all, 'Page 2')].map((x) => x.props.accessibilityState.expanded), [false, true]); // prettier-ignore
  assert.equal(all.filter((x) => x.props?.accessibilityRole === 'button').length, 2 + 5);
  await press(named(all, 'Move up'));
  assert.deepEqual(ops(), [{ move: 3, by: -1 }]);
  await key(all, file, 1, 'ArrowDown');
  assert.deepEqual(ops(), [{ move: 1, by: 1 }]);
  await key(all, file, 3, 'ArrowUp');
  assert.deepEqual(ops(), [{ move: 3, by: -1 }]);
  await press(named(all, 'Add a page after'));
  assert.deepEqual(ops(), [{ add: { after: 3, kind: 'page' } }]);
});

// Breaks: a page's words not written as typed, their breaks lost, written when nothing changed, or lost when the write is
// refused; an unwritten page shown as `~` or written over by leaving it.
test('a page is typed in its box and written on leaving it', async () => {
  const file = 'scenes/w.cut';
  files[file] = '~\n\nB.\n---\n';
  const box = (n: number) => nodes(pages(file)).filter((x) => x.type === 'TextInput')[n]!.props;
  await drawn(() => pages(file), file, 1);
  assert.deepEqual([box(0).defaultValue, box(0).placeholder], ['', 'Unwritten']);
  const type = async (n: number, words?: string) => {
    sent.length = 0;
    if (words !== undefined) box(n).onChangeText(words);
    box(n).onBlur();
    while (running()) await tick();
  };
  await type(0);
  await type(1, 'B. ');
  assert.deepEqual(sent, []);
  answer = [409, 'stale'];
  await type(1, 'B.\nC.\n\n\nD.');
  assert.deepEqual(ops(), [{ reword: { line: 3, words: 'B.\nC.\n\nD.' } }]);
  assert.equal(box(1).defaultValue, 'B.\nC.\n\n\nD.', 'refused: kept to try again');
  answer = [200, { id: 3 }];
  await type(1);
  assert.equal(ops().length, 1, 'leaving it again writes it');
  answer = [409, 'stale'];
});

// Breaks: after a move the row's acts closed or left on its old line, focus not following the row to
// its new line (above or below, a choice with its block or past a nested choice, a page with its
// lines), or an added line not taking focus; neither kept across the reload a compile makes; a
// refused op moving or keeping either; a row left open after a remove shifts the lines, or an old
// entry restoring a row on a later load.
test('a moved row stays open and takes focus at its new line; an added line takes focus', async () => {
  const file = 'scenes/f.scene';
  const cutFile = 'scenes/f.cut';
  files[file] = 'npc: bram\n\n- A #a\n  * x\n- B #b\n  * y\n- C #c\n';
  files[cutFile] = 'A.\n\nB.\nC.\n---\n';
  /** Which drawn row of `draw` takes focus once drawn, and which rows of `file` are open. */
  const focused = (draw: () => unknown, f: string) => {
    let got = '';
    for (const x of nodes(draw()).filter((x) => String(x.key).startsWith(f)))
      x.props.children?.[0]?.props?.ref?.({ focus: () => (got = x.key) });
    return [got, [...opened].filter((k) => k.startsWith(f))];
  };
  let all = await drawn(() => lines(file), file, 3);
  answer = [409, 'stale'];
  await press(named(all, 'Move down line 3'));
  assert.deepEqual(
    [focused(() => lines(file), file), stored['loka-build-row']],
    [['', [`${file}:3`]], 'null'],
  );
  answer = [200, { id: 8 }];
  await press(named(all, 'Move down line 3'));
  assert.deepEqual(
    focused(() => lines(file), file),
    [`${file}:5`, [`${file}:5`]],
  );
  opened.clear(); // the move's compile reloads the Book: the new page draws the row open and focused
  const reload = './build/scene.tsx?again.tsx'; // a fresh module; the loader reads .tsx ends
  const again = (await import(reload)).lines as typeof lines;
  again(file);
  await tick();
  assert.deepEqual(
    focused(() => again(file), file),
    [`${file}:5`, [`${file}:5`]],
  );
  await press(named(nodes(lines(file)), 'Move up line 5'));
  assert.deepEqual(
    focused(() => lines(file), file),
    [`${file}:3`, [`${file}:3`]],
  );
  await press(named(nodes(lines(file)), 'Add after line 3'));
  await press(named(nodes(lines(file)), 'words line'));
  opened.clear();
  assert.deepEqual(focused(() => lines(file), file)[0], `${file}:4`);
  assert.deepEqual(JSON.parse(stored['loka-build-row']).slice(0, 2), [`${file}:4`, false]); // shut
  all = await drawn(() => pages(cutFile), cutFile, 1);
  await press(named(all, 'Move down'));
  files[cutFile] = 'B.\nC.\n\nA.\n---\n'; // as the move wrote it
  known.files = {};
  pages(cutFile);
  await tick();
  assert.deepEqual(
    focused(() => pages(cutFile), cutFile),
    [`${cutFile}:4`, [`${cutFile}:4`]],
  );
  const g = 'scenes/g.scene'; // a choice moved up past one holding a choice lands on the outer one
  files[g] = 'npc: bram\n\n- A #a\n  * x\n  - A1 #a1\n    * y\n- B #b\n  * z\n';
  await press(named(await drawn(() => lines(g), g, 7), 'Move up line 7'));
  assert.deepEqual(focused(() => lines(g), g)[0], `${g}:3`);
  await press(named(nodes(lines(g)), 'Remove line 3'));
  assert.deepEqual(
    focused(() => lines(g), g),
    ['', []],
  ); // the lines shifted: no row stays open
  stored['loka-build-row'] = JSON.stringify([`${g}:3`, true, Date.now() - 1]);
  const late = (await import('./build/scene.tsx?late.tsx')).lines as typeof lines;
  late(g);
  await tick();
  assert.deepEqual(
    focused(() => late(g), g),
    ['', []],
  ); // an ended entry restores nothing
  answer = [409, 'stale'];
});

// Breaks: a switch merging into the old on (its point and outcome left behind), or the trigger and
// treatment drawn for a scene that is not modal.
test('a trigger switch writes the whole new on; neither shows unless modal', async () => {
  known.story = {
    triggers: { points: {}, actions: {}, taken: {}, named: {}, areas: {}, beds: [] },
  } as any;
  const on = { story_point: 'lantern_resolved', outcome: 'carry' };
  files['scenes/dawn.json'] = JSON.stringify({ control: 'modal', on });
  const at = { file: 'scenes/dawn.json', was: 'sha scenes/dawn.json', defs: {}, seen: [] };
  assert.equal(scenic({ on })(at, ['treatment'], undefined, 'fade', true), null);
  assert.notEqual(scenic({ on })(at, ['on'], { type: 'object' }, on, false), null, 'the form’s on');
  const treatment = scenic({ control: 'modal', on })(
    at,
    ['treatment'],
    { type: 'string' },
    'fade',
    true,
  );
  assert.ok(
    !nodes(treatment).some((x) => x.key === 'kind start'),
    'the treatment is not a trigger',
  );
  opened.add('when scenes/dawn.json:["on"]');
  const all = nodes(scenic({ control: 'modal', on })(at, ['on'], undefined, on, false));
  await press(all.find((x) => x.key === 'kind start'));
  assert.deepEqual(sent, [
    [
      '/change',
      {
        file: 'scenes/dawn.json',
        was: 'sha scenes/dawn.json',
        ops: [{ path: ['on'], value: { start: true } }],
      },
    ],
  ]);
});

// Breaks: an op leaving no Undo chip, or the chip holding some other id or more than one.
test('a page op raises the Undo chip with that op’s one id', async () => {
  let chip: number[] = [];
  onSaved((ids) => (chip = ids));
  files['scenes/e.cut'] = 'A.\n\nB.\n---\n';
  const all = await drawn(() => pages('scenes/e.cut'), 'scenes/e.cut', 1);
  answer = [200, { id: 7 }];
  await press(named(all, 'Join with the next'));
  assert.deepEqual(chip, [7]);
});

const AT = { file: 'scenes/dawn.json', was: 'sha scenes/dawn.json', defs: {}, seen: [] };
/** A modal dawn's trigger on `on`, under triggers `t` and graph nodes `ns`. */
function trigger(on: object, t: object, ns: object[]) {
  known.story = {
    triggers: { points: {}, actions: {}, taken: {}, named: {}, areas: {}, beds: [], ...t },
  } as any;
  known.nodes = ns as any;
  return nodes(scenic({ control: 'modal', on })(AT, ['on'], undefined, on, false));
}
const WHEN = `when ${AT.file}:["on"]`;
const lit = (x: any) => x?.props.accessibilityState?.selected;
const wrote = () => sent.map(([, b]) => b.ops[0].value);

// Breaks (F9.2, loka-hcnlh.136): the trigger not saying when the scene plays, in words per kind; its picks out before it is
// pressed.
test('the trigger says when the scene plays, by name; pressed, it opens its picks', () => {
  opened.clear();
  const says = (on: object, t: object = {}, ns: object[] = []) =>
    nodes(trigger(on, t, ns).find((x) => x.key === 'when').props.children)[0].props.children;
  known.rooms = [{ ref: 's:room/hall', key: 'hall', title: 'The Hall' }] as any;
  const hall = [{ ref: 's:room/hall', kind: 'room' }];
  assert.equal(says({}), 'nothing yet: pick when');
  assert.equal(says({ start: true }), 'a new game starts');
  assert.equal(says({ entered: 'hall' }, {}, hall), 'the player enters The Hall');
  assert.equal(says({ entered_area: 'low_shore' }), 'the player enters the area Low shore');
  assert.equal(says({ story_point: 'p', outcome: 'b' }), 'p reaches b');
  const pull = { action: 'pull', room: 'hall', detail: 'lever', outcome: 'success' };
  assert.equal(says(pull), 'the player does pull');
  assert.equal(says({ quest: 'q', outcome: 'failed' }), 'q ends as failed');
  const kinds = () => trigger({ start: true }, {}, hall).filter((x) => /^kind /.test(x.key));
  assert.deepEqual(kinds(), []);
  opened.add(WHEN);
  assert.deepEqual(
    kinds().map((x) => nodes(x)[1]?.props.children ?? ''),
    ['A new game starts', 'They enter a room'],
  );
  known.rooms = [];
});

// Breaks: a value pick writing another point's offer, an outcome pick writing another point, the
// lit kind not lit, unoffered kinds drawn, or a press on a lit kind, value or outcome rewriting the on
// (a lit value reset to the point's first outcome).
test('a point trigger: its kinds, values and outcomes, each pick writing its own on', async () => {
  opened.add(WHEN);
  const sp = (r: string) => ({ ref: `story_point/${r}`, kind: 'story_point' });
  const draw = () =>
    trigger({ story_point: 'p', outcome: 'b' }, { points: { p: ['a', 'b'], q: ['c'] } }, [
      sp('p'),
      sp('q'),
    ]);
  const all = draw();
  assert.deepEqual(
    all.filter((x) => /^kind /.test(x.key)).map((x) => [x.key, lit(x)]),
    [
      ['kind start', false],
      ['kind story_point', true],
    ],
  );
  const value = (k: string) => draw().find((x) => x.props?.onPress && nodes(x)[1]?.props.children === k); // prettier-ignore
  assert.deepEqual([lit(value('p')), lit(value('q'))], [true, false]);
  await press(all.find((x) => x.key === 'kind story_point'));
  assert.deepEqual(sent, []);
  await press(value('p'));
  assert.deepEqual(sent, []);
  await press(all.find((x) => x.key === 'outcome b'));
  assert.deepEqual(sent, []);
  await press(value('q'));
  assert.deepEqual(wrote(), [{ story_point: 'q', outcome: 'c' }]);
  await press(draw().find((x) => x.key === 'outcome a'));
  assert.deepEqual(wrote(), [{ story_point: 'p', outcome: 'a' }]);
});

// Breaks: a quest's typed outcome not written on leaving the field, an unchanged or refused one
// written, the field missing, or the quest the scene left (`<q> is now unused`) not shown.
test('a quest trigger writes a typed outcome on blur, refuses a bad one, shows the quest left', async () => {
  const draw = () =>
    trigger(
      { quest: 'other_quest', outcome: 'completed' },
      { named: { dawn_quest: ['scene/dawn'] } },
      [],
    );
  const type = async (t: string) => {
    sent.length = 0;
    const input = draw().find((x) => x.props?.accessibilityLabel === 'Ending');
    input.props.onChangeText(t);
    input.props.onBlur();
    while (running()) await tick();
  };
  assert.ok(
    draw().some((x) => x.type === 'Text' && x.props.children === 'dawn_quest is now unused'),
  );
  await type('completed');
  assert.deepEqual(sent, []);
  await type('Not a key!');
  assert.deepEqual([sent, refused()], [[], 'not a key, or another scene starts on it']);
  await type('failed');
  assert.deepEqual(wrote(), [{ quest: 'other_quest', outcome: 'failed' }]);
});

// Breaks (loka-x1frg review finding 1): a quest outcome left while another gesture writes dropped
// without a word, so leaving the field again writes nothing though the field still shows it.
test('a quest outcome left while another gesture writes is kept and said; leaving again writes it', async () => {
  const input = () =>
    trigger({ quest: 'other_quest', outcome: 'completed' }, {}, []).find(
      (x) => x.props?.accessibilityLabel === 'Ending',
    );
  sent.length = 0;
  let release = () => {};
  const other = run(() => new Promise<void>((r) => (release = r)));
  try {
    input().props.onChangeText('failed');
    input().props.onBlur();
    await tick();
    assert.deepEqual([sent, refused()], [[], BUSY], 'written mid-gesture, or dropped unsaid');
  } finally {
    release();
    await other;
  }
  assert.equal(input().props.defaultValue, 'failed', 'drawn again, the kept draft was hidden');
  input().props.onBlur();
  while (running()) await tick();
  assert.deepEqual(
    wrote(),
    [{ quest: 'other_quest', outcome: 'failed' }],
    'the outcome was forgotten',
  );
});

// Breaks (loka-hcnlh.142): a value pick writing another line, value or `was`, sending more than one
// /set or leaving no Undo chip, its current value not lit, or a value pick drawn on a valueless line.
// Another area's NPC offered (/set refuses it). The bytes /set writes: kernel/ts/test/scene_card.test.ts.
test("an npc: line's value pick lights its value; Miller sends one /set and raises one chip", async () => {
  const file = 'areas/north/dialogues/talk.scene';
  files[file] = 'npc: smith\n\n* Hi.\n';
  known.nodes = [
    { ref: 's:npc/smith', kind: 'npc' },
    { ref: 's:npc/miller', kind: 'npc' },
    { ref: 's:npc/guard', kind: 'npc' },
  ] as any;
  const homes = { 's:npc/guard': 'areas/south/npcs/guard.json' };
  known.story = { names: { 's:npc/miller': 'Miller' }, files: homes } as any;
  const chips: number[][] = [];
  onSaved((ids) => chips.push(ids));
  answer = [200, { id: 9 }];
  await drawn(() => lines(file), file, 1);
  opened.add(`${file}:3`);
  const all = nodes(lines(file));
  assert.equal(lit(named(all, 'smith')), true);
  assert.equal(named(all, 'guard'), undefined, "another area's NPC offered");
  assert.equal(all.filter((x) => String(x.key).startsWith('set:')).length, 1);
  await press(named(all, 'Miller'));
  assert.deepEqual(
    [sent, chips],
    [[['/set', { file, line: 1, was: 'npc: smith', value: 'miller' }]], [[9]]],
  );
  [answer, known.nodes, known.story] = [[409, 'stale'], [], {} as any];
  onSaved(() => {});
});

// Breaks (review #858 finding 1, PR #859): then: offering NPCs or an unlinkable dialogue, names looked
// up as NPCs, a caption not "Then, line N", `end` sorted in, `was` not the indented line.
test('an indented then: under a choice offers named dialogues and end, no NPC; Market sends one /set', async () => {
  const file = 'areas/north/dialogues/ask.scene';
  files[file] = 'npc: smith\n\n- Ask\n  * Well.\n  then: farewell\n';
  const refs = ['npc/smith', 'dialogue/farewell', 'dialogue/market', 'dialogue/riddle'];
  known.nodes = refs.map((r) => ({ ref: `s:${r}`, kind: r.split('/')[0] })) as any;
  known.story = { names: { 's:dialogue/market': 'Market' }, files: {} } as any;
  known.unlinkable = { riddle: 'a riddle dialogue' };
  answer = [200, { id: 9 }];
  const all = await drawn(() => lines(file), file, 5);
  const offered = all.filter((x) => x.props?.accessibilityState?.selected !== undefined);
  const want = ['farewell', 'Market', 'end'].map((k) => named(all, k)); // name order, end last
  const caption = all.some((x) => x.props?.children === 'Then, line 5'); // visible text, not only the input's label
  assert.deepEqual([caption, offered.map(lit), offered], [true, [true, false, false], want]);
  await press(named(all, 'Market'));
  assert.deepEqual(sent, [['/set', { file, line: 5, was: '  then: farewell', value: 'market' }]]);
  [answer, known.nodes, known.story, known.unlinkable] = [[409, 'stale'], [], {} as any, {}];
});
