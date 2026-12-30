// size: allow 560, the answers, the lines and the words of a conversation share one mocked /source and /change harness
// The Dialogue sheet (author/build/choices.tsx, generic.tsx's gate; slice 5.1a) and the Person
// sheet's Add dialogue (thing.tsx): each gesture's posts on a fake builder api, literal values.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const { known } = await import('./build/known.ts');
const { story } = await import('./build/room.tsx');
const { sheets } = await import('./build/sheet.tsx');
const { ed, refused } = await import('./build/roomedit.tsx');
const { BUSY, focusing, opened } = await import('./build/formwrite.ts');
const { oneLined } = await import('./build/fieldstyle.ts');
const store = { getItem: () => null, setItem() {} }; // Build's Undo chip keeps its state there
Object.assign(globalThis, { localStorage: store });
await import('./build/Build.tsx'); // the app's registration of the def: and npc: sheets

const root = new URL('../../../', import.meta.url);
const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, root), 'utf8'));
const defs = read('schemas/source/defs.schema.json').$defs;
const settle = async () => {
  for (let i = 0; i < 6; i++) await new Promise((r) => setTimeout(r));
};

const files = new Map<string, unknown>([
  ['cartridge.json', { requires: { capabilities: {} } }],
  ['text.json', { 'x.c': 'Take the bounty' }],
  ['npcs/smith.json', { room: 'r' }],
  ['dialogues/side_set.json', { entry: false, prompt: 'side.p', choices: {} }],
]);
const NODES = [
  { kind: 'npc', ref: 'c:npc/smith' },
  { kind: 'dialogue', ref: 'c:dialogue/side_set' },
  { kind: 'quest', ref: 'c:quest/q' },
];
const FILES = {
  'c:npc/smith': 'npcs/smith.json',
  'c:dialogue/side_set': 'dialogues/side_set.json',
};
let held: Promise<void> | undefined;
let refuseOnce = false; // the next write is refused as stale, after held
let turnOn = false; // /new turns conversations on (cartridge.json among its files)
const posts: { route: string; sent: any }[] = [];
const opens: string[] = [];
async function api(path: string, sent?: any): Promise<[number, any]> {
  if (path === '/new') {
    posts.push({ route: 'new', sent });
    const made = `dialogues/${sent.name}.json`; // guard.ts refuses a name an area holds
    files.set(made, { choices: { a: { label: 'x.a', narration: 'x.n' } } });
    return [200, { id: 2, files: turnOn ? [made, 'cartridge.json'] : [made] }];
  }
  if (sent) {
    posts.push({ route: path.slice(1), sent });
    await held; // a save still out while the test presses again
    if (refuseOnce) return ((refuseOnce = false), [409, 'stale']);
    return [200, { id: 1 }];
  }
  if (path === '/story')
    return [
      200,
      { map: [], graph: { nodes: NODES, edges: [] }, files: FILES, hidden: ['h'], unlinkable: {} },
    ];
  const dir = /^\/schema\/(\w+)$/.exec(path)?.[1];
  if (dir) {
    const stub = read(`schemas/source/${dir}.schema.json`);
    return [200, { ...stub, $ref: stub.$ref.replace(/^defs\.schema\.json/, ''), $defs: defs }];
  }
  const file = decodeURIComponent(path.split('file=')[1]);
  return files.has(file)
    ? [
        200,
        {
          bytes: JSON.stringify(files.get(file)),
          sha256: 'S',
          kind: file === 'text.json' ? 'text' : file.split('/').at(-2),
        },
      ]
    : [404, null];
}
story(
  api,
  () => {},
  () => {},
  (id) => opens.push(id),
);
await settle();

let n = 0;
/** Dialogue `doc` on a fresh sheet; nothing sent yet. */
async function sheet(doc: object) {
  const file = `dialogues/d${n++}.json`;
  files.set(file, doc);
  sheets.def.body(file);
  await settle();
  const shown = () => nodes(sheets.def.body(file));
  const press = async (key: string) => {
    const b = shown().find((x) => x.props?.accessibilityRole === 'button' && x.key === key);
    assert.ok(b, `no button ${key}`);
    b.props.onPress();
    await settle();
  };
  posts.length = 0;
  return { file, shown, press };
}
const QUEST = { quest: 'q', choices: { a: { label: 'x.a', narration: 'x.n' } } }; // its answers' keys are typed
const ONE = { choices: { a: { label: 'x.a', narration: 'x.n' } } };
const typeKey = (s: Awaited<ReturnType<typeof sheet>>, k: string) =>
  s
    .shown()
    .find((x) => x.props?.accessibilityLabel === 'Ending')
    .props.onChangeText(k);

// Breaks: Add answer writing anything but the schema's least choice (both text keys `~`), at another path, as more
// than one /change, asking for a key where none matters, or over an answer there.
test('Add answer writes one least answer: under a free key, or in a quest under the ending typed', async () => {
  const o = await sheet({ choices: { answer_1: ONE.choices.a } });
  await o.press(`add answer ${o.file}`);
  assert.deepEqual(
    posts.map((p) => p.sent.ops[0].path),
    [['choices', 'answer_2']],
  );
  assert.ok(
    !o.shown().some((x) => x.type === 'TextInput' && x.props.accessibilityLabel === 'Ending'),
  );
  const s = await sheet(QUEST);
  typeKey(s, 'yes ');
  await s.press(`add answer ${s.file}`);
  assert.deepEqual(posts, [
    {
      route: 'change',
      sent: {
        file: s.file,
        was: 'S',
        ops: [
          { path: ['choices', 'yes'], value: { label: { prose: '~' }, narration: { prose: '~' } } },
        ],
      },
    },
  ]);
});

// Breaks: a taken key, a link a quest dialogue refuses, the last choice's Remove or a root write
// adding a compile refusal (generic.tsx's gate) still sent, or its refusal not shown.
test('a refused key, link, remove or gated write sends nothing and shows why', async () => {
  const s = await sheet(QUEST);
  typeKey(s, 'a');
  await s.press(`add answer ${s.file}`);
  assert.deepEqual([posts.length, refused()], [0, 'There is already one called a.']);
  await s.press(`remove choice ${s.file}:["choices","a"]`);
  assert.deepEqual([posts.length, refused()], [0, 'a dialogue keeps one choice at least']);
  const q = await sheet(QUEST);
  await q.press(`other ${q.file}:["choices","a","then"]`);
  await q.press('side_set');
  assert.deepEqual([posts.length, refused()], [0, 'a quest ends the talk: no then']);
  await q.press(`new ${q.file}:["choices","a","then"]`);
  assert.deepEqual([posts.length, refused()], [0, 'a quest ends the talk: no then']);
  const c = await sheet({ choices: { a: { label: 'x.a', narration: 'x.n', check: {} } } });
  await c.press(`add ${c.file}:["+"]`);
  await c.press(`mechanic quest ${c.file}:["+"]`); // revealed empty: nothing to write yet
  const quest = c
    .shown()
    .find((x) => x.type === 'TextInput' && x.props.accessibilityLabel === 'Settles a quest');
  quest.props.onChangeText('q');
  quest.props.onBlur();
  await settle();
  assert.deepEqual(
    [posts.length, refused()],
    [0, 'a: a check choice is never in a dialogue with a quest'],
  );
});

// Breaks: generic.tsx's gate counting a refusal the file
// already had as new, so a dialogue broken twice refuses the edit that fixes one break.
test('a dialogue already broken takes the edit that fixes it', async () => {
  const a = { ...ONE.choices.a, then: 'side_set' }; // no then in a quest dialogue
  const b = { ...ONE.choices.a, check: {} }; // no check choice in a quest dialogue
  const s = await sheet({ quest: 'q', choices: { a, b } });
  await s.press(`end ${s.file}:["choices","a","then"]`);
  assert.deepEqual(
    posts.map((p) => p.sent.ops),
    [[{ path: ['choices', 'a', 'then'], delete: true }]],
  );
});

// Breaks: a choice's Flow opening a walk on anything but its own dialogue's node, or drawn on a
// dialogue /story names no node for.
test("a choice's Flow opens the walk on its dialogue's node; an unnamed file draws none", async () => {
  const s = await sheet(ONE);
  const flow = `flow ${s.file}:["choices","a"]`;
  assert.equal(s.shown().filter((x) => x.key === flow).length, 0);
  known.files['c:dialogue/flowing'] = s.file;
  await s.press(flow);
  assert.equal(opens.at(-1), 'flow:c:dialogue/flowing');
  delete known.files['c:dialogue/flowing'];
});

// Breaks: a picked target not written at the link's path, Clear writing anything but a delete, a
// answer's own words hidden, where it goes not marked or not led to, or a failed test's way drawn without a test (or
// hidden with one).
test('an answer goes to the line picked, and back to none', async () => {
  const s = await sheet(ONE);
  await s.press(`other ${s.file}:["choices","a","then"]`);
  await s.press('side_set');
  const set = posts.map((p) => p.sent.ops);
  const t = await sheet({ choices: { a: { label: 'x.a', narration: 'x.n', then: 'side_set' } } });
  const keys = (x: typeof s) => x.shown().map((b) => b.key);
  const failed = (x: typeof s) =>
    x.shown().some((b) => b.props?.children === 'On a failed test, goes to');
  const link = t
    .shown()
    .find((b) => b.props?.accessibilityRole === 'button' && b.key === 'goes c:dialogue/side_set');
  assert.deepEqual(
    [
      s.shown().some((b) => b.props?.accessibilityLabel === 'Words'),
      link.props.accessibilityState,
      keys(t).includes(`show ${t.file}:["choices","a","then"]`),
      failed(t),
      failed(await sheet({ choices: { a: { ...ONE.choices.a, check: {} } } })),
    ],
    [true, { selected: true }, true, false, true],
  );
  await t.press(`end ${t.file}:["choices","a","then"]`);
  assert.deepEqual(
    [...set, ...posts.map((p) => p.sent.ops)],
    [
      [{ path: ['choices', 'a', 'then'], value: 'side_set' }],
      [{ path: ['choices', 'a', 'then'], delete: true }],
    ],
  );
});

/** The smith's Conversation, among what may be added to him. */
const smith = () => (
  opened.add('npcs/smith.json adds'),
  nodes(sheets.npc.body('smith')).find((x) => x.key === 'dialogue smith')
);
// Breaks: Add dialogue posting another kind or name, the npc or its role written as anything but
// the person's key (the starter's roles name another npc, so it would not compile) or to a file
// other than /new's, the two writes not one Undo step, or the new sheet not opened; its name
// minted against another kind's keys, so it takes an existing dialogue's (loka-hcnlh.166).
test('Add dialogue posts /new dialogues dialogue_2 past dialogue_1, sets its npc and role, opens it', async () => {
  posts.length = 0;
  const was = known.nodes;
  known.nodes = [...was, { kind: 'dialogue', ref: 'c:dialogue/dialogue_1' }] as any;
  smith();
  await settle();
  smith().props.onPress();
  await settle();
  known.nodes = was;
  assert.deepEqual(posts.splice(0), [
    { route: 'new', sent: { kind: 'dialogues', name: 'dialogue_2' } },
    {
      route: 'change',
      sent: {
        file: 'dialogues/dialogue_2.json',
        was: 'S',
        ops: [
          { path: ['npc'], value: 'smith' },
          { path: ['roles'], value: { smith: { role: 'npc', npc: 'smith' } } },
        ],
      },
    },
  ]);
  assert.deepEqual(
    [ed.last(), opens.at(-1)],
    [[2, 1], 'talking:smith'],
    'one Undo, on the page of what they say',
  );
  assert.ok(!opened.has('npcs/smith.json adds'), 'picked: the list of what to add is shut');
});

// Breaks: a refusal from a press while a save is out dropped (run() returns early when busy).
test('a refusal pressed while a save is out is kept and shown', async () => {
  const s = await sheet(ONE);
  let release = () => {};
  held = new Promise((r) => (release = r));
  await s.press(`add answer ${s.file}`);
  await s.press(`remove choice ${s.file}:["choices","a"]`);
  release();
  held = undefined;
  await settle();
  assert.deepEqual([posts.length, refused()], [1, 'a dialogue keeps one choice at least']);
});

// Breaks: a root Add… (Settings or Mechanics) offering a field whose write the gate refuses (a name on a
// dialogue that teaches a hidden skill).
test('the root Add… offers no field the gate would refuse', async () => {
  const doc = { choices: { a: { label: 'x.a', narration: 'x.n', steps: [{ skill: 'h' }] } } };
  const s = await sheet(doc);
  await s.press(`add ${s.file}:["+"]`);
  const names = s
    .shown()
    .map((b) => b.key)
    .filter((k) => /^(add|mechanic) name /.test(k ?? ''));
  assert.deepEqual(names, []);
});

// Breaks: a part of an answer written at another path or value, or one the compiler refuses there offered: hiding until
// the next talk beside `once`, or paying a teacher with no pool (hub.ex `sitting`, skills.ex `lesson`).
test('More… writes the part picked whole, and offers none the answer cannot take', async () => {
  const s = await sheet({ choices: { ...ONE.choices, b: ONE.choices.a } });
  const menu = `${s.file}:["choices","a","+"]`;
  await s.press(`more ${menu}`);
  assert.ok(!s.shown().some((b) => /^add (lesson_payment|patrol|exchange) /.test(b.key ?? '')));
  await s.press(`add sitting ${menu}`);
  const op = { path: ['choices', 'a', 'sitting'], value: true };
  assert.deepEqual(posts, [{ route: 'change', sent: { file: s.file, was: 'S', ops: [op] } }]);
  const once = await sheet({ choices: { a: { ...ONE.choices.a, once: true }, b: ONE.choices.a } });
  const its = `${once.file}:["choices","a","+"]`;
  await once.press(`more ${its}`);
  assert.ok(!once.shown().some((b) => b.key === `add sitting ${its}`));
});

// Breaks: an Add choice pressed while another save is out losing its typed key (loka-x1frg).
test('an Add answer pressed while a save is out keeps its key; Add again writes it', async () => {
  const s = await sheet({ quest: 'q', choices: { ...QUEST.choices, b: ONE.choices.a } });
  let release = () => {};
  held = new Promise((r) => (release = r));
  await s.press(`remove choice ${s.file}:["choices","b"]`);
  typeKey(s, 'no');
  await s.press(`add answer ${s.file}`);
  assert.equal(refused(), BUSY, 'the dropped Add said nothing');
  release();
  held = undefined;
  await settle();
  posts.length = 0;
  await s.press(`add answer ${s.file}`);
  assert.deepEqual(
    posts.map((p) => p.sent.ops[0].path),
    [['choices', 'no']],
    'the typed key was forgotten',
  );
});

// Breaks: a refusal arriving after newer typing puts the old key back over it, so the next Add writes
// the refused key while the field shows the new one (loka-x1frg review finding 2).
test('an Add refused after newer typing keeps the newer key; Add again writes it', async (t) => {
  const s = await sheet(QUEST);
  let release = () => {};
  held = new Promise((r) => (release = r));
  t.after(() => (release(), (held = undefined), (refuseOnce = false))); // a failed assert leaks neither
  refuseOnce = true;
  typeKey(s, 'no');
  await s.press(`add answer ${s.file}`);
  typeKey(s, 'maybe');
  release();
  held = undefined;
  await settle();
  posts.length = 0;
  await s.press(`add answer ${s.file}`);
  assert.deepEqual(
    posts.map((p) => p.sent.ops[0].path),
    [['choices', 'maybe']],
    'the refused key overwrote the newer one',
  );
});

// Breaks: an answer hidden or folded, out of the order the player reads them (`order`, then key), its condition or steps
// not there to add when it has none, an unwritten label drawn as `~` (ruling 9), or the schema's notes for the engine.
test('every answer is drawn whole, in the order the player reads them', async () => {
  const s = await sheet({
    choices: {
      c: { label: { prose: 'First' }, narration: 'x.n', order: 1 },
      b: { label: '~', narration: '~' },
      a: { label: { prose: 'Second' }, narration: 'x.n', steps: [] },
    },
  });
  const labels = s.shown().filter((x) => x.props?.accessibilityLabel === 'Words');
  assert.deepEqual(
    labels.map((x) => x.props.defaultValue),
    ['First', 'Second', ''],
  );
  const said = s
    .shown()
    .flatMap((x) => (typeof x.props?.children === 'string' ? [x.props.children] : []));
  const count = (w: string) => said.filter((x) => x === w).length;
  assert.deepEqual(['Always', 'Add step', 'Reply', '~'].map(count), [3, 3, 3, 0]);
  const note = defs.DialogueChoice.properties.narration.description;
  assert.ok(note && !said.includes(note), note);
  const removes = s.shown().filter((x) => /^remove .*steps/.test(String(x.key)));
  assert.equal(removes.length, 0, 'an empty Then has nothing to remove');
});

// Breaks: `Only if` missing from an answer, or its condition refused, in a world whose module
// for it is off (each new world's), or that one turned on by another write.
test('a condition turns on the module it needs, in the same Undo', async () => {
  const s = await sheet(ONE);
  const add = s
    .shown()
    .filter((x) => x.key?.startsWith(`say ${s.file}:["choices","a","policy","+all"]`));
  add.find((x) => x.type === 'Pressable').props.onPress();
  await s.press('branch light_off');
  assert.equal(ed.last()!.length, 2);
  assert.deepEqual(
    posts.map((p) => [p.sent.file, p.sent.ops]),
    [
      [
        'cartridge.json',
        // an answer's condition needs `policy` too (policies.ex, UNDECLARED_CAPABILITY)
        ['policy', 'light'].map((c) => ({ path: ['requires', 'capabilities', c], value: 1 })),
      ],
      [s.file, [{ path: ['choices', 'a', 'policy'], value: { op: 'light_off' } }]],
    ],
  );
});

// Breaks: a new line written with no answer to it, not left open over the reload its compile brings, or left open when it
// was refused or asked of a stopped server; one asked for while the last box is still being written never made, made
// twice by a double tap, or sent before that is; the reload cutting the last call (a TypeError) taken for a refusal.
test('a new line stands open, but not one refused', async () => {
  const s = await sheet(ONE);
  const ref = 'c:dialogue/opener';
  known.files = Object.assign(FILES, { [ref]: s.file });
  const line = () => [...opened].filter((k) => k.startsWith('line '));
  const made = () => posts.findLast((x) => x.route === 'new')!.sent.name;
  const add = async () => {
    opened.clear();
    opened.add(`line ${ref}`);
    await s.press(`new ${s.file}:["choices","a","then"]`);
    return line();
  };
  assert.deepEqual(await add(), [`line c:dialogue/${made()}`]);
  assert.deepEqual(posts.at(-1)!.sent.ops, [{ path: ['choices', 'a', 'then'], value: made() }]);
  assert.equal(refused(), '', 'its file said as a refusal');
  refuseOnce = true;
  assert.deepEqual(await add(), [`line ${ref}`]);
  held = Promise.reject(new TypeError('Failed to fetch'));
  assert.deepEqual(await add(), [`line c:dialogue/${made()}`]);
  const { DOWN: down } = await import('./build/known.ts'); // a 502's
  held = Promise.reject(new TypeError(down));
  assert.deepEqual(await add(), [`line ${ref}`], 'a stopped server made none');
  const next = `dialogues/${made()}.json:["prompt"]`; // the words of the last line made
  const { autoFocus } = focusing(next, () => {});
  assert.ok(!autoFocus, 'the cursor is asked for by a line that is not there');
  let release = () => {};
  held = new Promise((r) => (release = r));
  const box = s.shown().find((x) => x.props?.onChangeText).props;
  (box.onChangeText('Well?'), box.onBlur()); // its write still out
  const sent = posts.length;
  await Promise.all([add(), s.press(`new ${s.file}:["choices","a","then"]`)]);
  assert.equal(posts.length, sent + 1, 'the words alone were sent');
  release();
  held = undefined;
  await settle();
  const after = posts.slice(sent).map((x) => x.route); // the words; then the line made, cleared and linked
  assert.deepEqual(after, ['change', 'new', 'change', 'change']);
  assert.deepEqual(line(), [`line c:dialogue/${made()}`]);
  assert.equal(refused(), '');
  delete (FILES as Record<string, string>)[ref];
});

// Breaks: the paragraphs of a speech run together (owner, 2026-12-22: breaks are kept), Enter leaving a speech's box, a
// stray break at its end written, or an answer, a button's words, written with a break in it.
test('a speech keeps its paragraphs; an answer is one line', async () => {
  assert.ok(!oneLined('items', 'text', 'A letter.'), 'a longer text keeps them too');
  const words = { label: { prose: 'Hi' }, narration: { prose: 'Hm.' } };
  const s = await sheet({ choices: { a: words } });
  const box = (name: string) =>
    s.shown().find((x) => x.props?.accessibilityLabel === name && x.props.onChangeText).props;
  assert.ok(box('Words').blurOnSubmit && box('Words').onSubmitEditing, 'Enter leaves an answer');
  assert.ok(!box('Reply').blurOnSubmit && !box('Reply').onSubmitEditing, 'not a speech');
  const typed = async (name: string, t: string) => {
    box(name).onChangeText(t);
    box(name).onBlur();
    await settle();
    return posts.at(-1)!.sent.ops;
  };
  assert.deepEqual(await typed('Words', 'Only \n the truth\n'), [
    { path: ['choices', 'a', 'label'], value: { prose: 'Only the truth' } },
  ]);
  assert.deepEqual(await typed('Reply', 'He nods.  \r\n\n\n\nHe goes.\nSlowly.\n\n'), [
    { path: ['choices', 'a', 'narration'], value: { prose: 'He nods.\n\nHe goes.\nSlowly.' } },
  ]);
  const old = await sheet({ choices: { a: { label: { prose: 'Yes. \nNo.' } } } }); // written by hand, with a break
  const label = () =>
    old.shown().find((x) => x.props?.accessibilityLabel === 'Words' && x.props.onChangeText).props;
  const sent = posts.length;
  label().onChangeText('Yes. \nNo.');
  label().onBlur();
  await settle();
  assert.equal(posts.length, sent, 'the same words write nothing');
  label().onChangeText('Yes.\nNever.');
  label().onBlur();
  await settle();
  assert.equal(posts.at(-1)!.sent.ops[0].value.prose, 'Yes.\nNever.', 'its break stands');
});

// Breaks: an answer that lacks a list of steps writing its first one into a list that is not there (the server refuses).
test('the first step of an answer with none writes the list', async () => {
  const s = await sheet(ONE);
  await s.press(`item ${s.file}:["choices","a","steps"]`);
  await s.press('branch narrate');
  const [op] = posts.at(-1)!.sent.ops;
  assert.deepEqual(
    [op.path, op.value.length, op.value[0].op],
    [['choices', 'a', 'steps'], 1, 'narrate'],
  );
});

// Breaks: a choice with no then said to end the talk when the dialogue goes back to its choices, or
// the reverse (behavior.ts `hub`): a lone choice, a quest or riddle, a check, a patrol, an `end`, or a
// then elsewhere naming this dialogue ends it; another edge into it does not.
test('a choice with no then says whether it ends the conversation or goes back', async () => {
  const E = 'end';
  const B = 'back';
  const a = ONE.choices.a;
  const captions = async (doc: object, path?: string) => {
    const s = await sheet(doc);
    known.files['c:dialogue/here'] = s.file;
    known.story!.graph.edges = path ? [{ from: 'c:dialogue/x', to: 'c:dialogue/here', path }] : [];
    // where each answer goes: the way marked as its own
    const said = s
      .shown()
      .filter(
        (x) =>
          /^(end|back) .*"then(_failed)?"]$/.test(x.key ?? '') &&
          x.props.accessibilityState?.selected,
      )
      .map((x) => x.key.split(' ')[0]);
    delete known.files['c:dialogue/here'];
    known.story!.graph.edges = [];
    return said;
  };
  assert.deepEqual(
    [
      await captions(ONE),
      await captions({ choices: { a, b: a } }),
      await captions({ quest: 'q', choices: { a, b: a } }),
      await captions({ riddle: {}, choices: { a, b: a } }),
      await captions({ choices: { a: { ...a, check: {} }, b: a } }),
      await captions({ choices: { a: { ...a, patrol: {} }, b: a } }),
      await captions({ choices: { a: { ...a, then: 'end' }, b: a } }),
      await captions({ choices: { a, b: a } }, '.choices.y.then'),
      await captions({ choices: { a, b: a } }, '.dialogue'),
    ],
    [[E], [B, B], [E, E], [E, E], [E, E, B], [E, B], [E, B], [E, E], [B, B]],
  );
});

// Breaks: the line not said on the dialogue whose Add turned conversations on, or said on one whose
// Add did not (the world had them already).
test('Add dialogue says when it turned conversations on', async () => {
  const add = async () => {
    smith().props.onPress();
    await settle();
    const file = `dialogues/${posts.findLast((p) => p.route === 'new')!.sent.name}.json`;
    sheets.def.body(file); // the first draw reads the file
    await settle();
    return nodes(sheets.def.body(file)).some(
      (x) => x.props?.children === 'Turned on conversations for this world.',
    );
  };
  const before = await add();
  turnOn = true;
  const after = await add();
  turnOn = false;
  assert.deepEqual([before, after], [false, true]);
});
