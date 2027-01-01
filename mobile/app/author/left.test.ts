// Words that were in no box and not in the file as the page went: those being sent from the boxes that are no line of words, and the
// way back to a field the file has not (formwrite.ts `sends`, `unsent`; lintsaid.ts `openLeft`; loka-utsro).
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { peopled } from '../tests/adding.ts';
import { api, buttons, compiles, draw, files, hides, label, meanwhile, nodes, open, page, press, put, reload, settle } from '../tests/blankworld.ts'; // prettier-ignore

const { drafts, opened, over } = await import('./build/formwrite.ts');
const { landed } = await import('./build/landed.ts');

const ITEM = 'items/item_1.json';
const RULE = 'reactions/late.json';
const TALK = 'dialogues/asks.json';
const ENDS = 'scenes/ends.json';
const ACTION = 'actions/action_1.json';
const w = await peopled();
const c = JSON.parse(w.get('cartridge.json')!);
Object.assign(c.requires.capabilities, { reaction: 1, policy: 1, quest: 1, dialogue: 1, scene: 1, scripted_action: 1, inspectable_detail: 1, narration: 1 }); // prettier-ignore
w.set('cartridge.json', JSON.stringify(c));
const facts = JSON.parse(w.get('facts.json')!);
facts.facts.count = { ...facts.facts.fact_1, value_type: { type: 'int', minimum: 0, maximum: 9, default: 0 } }; // prettier-ignore
w.set('facts.json', JSON.stringify(facts));
const t = { prose: '~' };
const steps = [{ op: 'fact.assign', fact: 'count', value: 5 }];
const when = { op: 'fact_compare', fact: 'count', equals: 3 };
const answer = { label: t, narration: t, steps: [] };
const start = JSON.parse(w.get('rooms/start.json')!);
w.set('rooms/start.json', JSON.stringify({ ...start, details: { hum: { aliases: ['hum'], description: t } } })); // prettier-ignore
for (const [file, doc] of Object.entries({
  [RULE]: { on: { event: 'entity_entered_room', room: 'start' }, after: 3600, when, steps },
  [ENDS]: { on: { quest: 'quest_1', outcome: 'done' }, control: 'modal', steps: [{ type: 'narrate', text: t }, { type: 'await_ack' }, { type: 'end' }] }, // prettier-ignore
  [TALK]: { npc: 'npc_1', quest: 'quest_1', prompt: t, roles: { npc_1: { npc: 'npc_1', role: 'npc' } }, choices: { done: answer, lost: answer } }, // prettier-ignore
  'quests/quest_1.json': { name: t, objective: { evidence: 'current_state', policy: { item: 'item_1', op: 'has_item' } } }, // prettier-ignore
  'quests/quest_2.json': { name: t, objective: { evidence: 'current_state', policy: { item: 'item_1', op: 'has_item' } } }, // prettier-ignore
  'areas/town.json': { items: { lamp: JSON.parse(w.get(ITEM)!) } },
  [ACTION]: { aliases: ['hum'], name: t, priority: 5, target: { kind: 'detail', detail: 'hum', room: 'start' }, outcomes: { success: { narration: { actor: t }, steps } } }, // prettier-ignore
}))
  w.set(file, JSON.stringify(doc));
beforeEach(async () => assert.equal(await open(w), ''));

const key = (file: string, ...path: string[]) => `${file}:${JSON.stringify(path)}`;
/** The first box at or under what is drawn for `at`. */
const box = async (at: string) => {
  const all = await draw();
  const from = all.findIndex((n) => [n?.key, n?.props?.dataSet?.box].some((k) => String(k ?? '').includes(at))); // prettier-ignore
  return from < 0 ? undefined : all.slice(from).find((n) => n?.props?.onChangeText);
};
const press1 = async (is: (n: any) => boolean) =>
  press(buttons(await draw()).find(is) ?? assert.fail('no such press'));

// Each: its page, the presses to it, its key, what is typed there and is then in it, and the press that adds it.
const SENT: [string, string, string[], string, string, string?][] = [
  ['a fact’s value', RULE, ['Edit only if', '3'], key(RULE, 'when', 'equals'), '6'],
  ['a length', RULE, ['Edit how often', '1 hour'], key(RULE, 'after'), '3 hours'],
  ['a room', ITEM, ['Where it starts: in a room, start'], key(ITEM, 'location', 'room'), 'room 1'],
  [
    'an ending',
    ENDS,
    ['Edit when it plays', 'quest 1 ends as done'],
    key(ENDS, 'on', 'outcome'),
    'lost',
  ],
  ['a new entry', 'resources.json', [], key('resources.json', 'resources', '+key'), 'gold', 'entry'], // prettier-ignore
  ['an answer', TALK, [], key(TALK, 'choices', '+'), 'late', 'add answer'],
];
// Breaks: what one of these boxes is sending is in no box and not in the file, if the page goes before the answer; or, once it
// landed, is called not saved, and waits in the box to be sent again.
for (const [what, file, via, at, typed, adds] of SENT)
  test(`${what} being sent as the page goes is kept, and no more once it landed`, async () => {
    page.at = `def:${file}`;
    for (const name of via) await press1((n) => label(n) === name);
    const { props } = (await box(at)) ?? assert.fail(`no box ${at}`);
    props.onFocus?.({});
    props.onChangeText(typed);
    await draw();
    const add = buttons(await draw()).find((n) => adds && String(n.key).startsWith(`${adds} `));
    const left: [string, string][] = [];
    await meanwhile(add ? add.props.onPress : (await box(at)).props.onBlur, async () => {
      hides();
      for (const kept of [drafts, over]) left.push([at, kept.get(at)!]);
    });
    assert.equal(left[0]![1], typed);
    assert.equal(await compiles(), '');
    (drafts.set(...left[0]!), over.set(...left[1]!)); // as the page read anew has them
    await reload();
    landed();
    await settle();
    if (adds) await draw(); // what names a new entry, its own box alone knows
    hides();
    assert.equal(drafts.has(at), false, 'saved');
  });

// Breaks: words left in a field the file has not, which its own page alone draws, or in a part it has not, whose row in Checks
// opens the page with neither the box nor the Add that has them again.
test('words of a field the file has not lead to its box, or to its Add', async () => {
  const { openLeft } = await import('./build/lintsaid.ts');
  const { addsKey } = await import('./build/itempage.tsx');
  const { leftFields } = await import('./build/linedraft.ts');
  const { fieldOf } = await import('./build/checksaid.ts');
  const leads = async (at: string) => {
    drafts.set(at, 'psi');
    const l = leftFields().find((l) => l.key === at)!;
    openLeft({ ...l, ...fieldOf(l.file, l.path) });
    await draw();
    await settle();
    return at;
  };
  const its = await leads(key(ACTION, 'reason'));
  assert.equal((await box(its))?.props.defaultValue, 'psi');
  assert.equal(opened.has(addsKey(ACTION)), false, 'its box is drawn: no Add to look in');
  for (const its of [[ITEM], ['areas/town.json', 'items', 'lamp']] as [string, ...string[]][]) {
    const bare = await leads(key(...its, 'words', 'bare')); // one in an area's one file too
    await press1((n) => label(n) === 'Name inside a sentence');
    assert.equal((await box(bare))?.props.defaultValue, 'psi', its[0]);
  }
});

// Breaks: an ending refused (no key) cannot be discarded, still stands in its box once it is, or stays typed for the next quest picked.
test('a refused ending is gone once discarded, or with its quest', async () => {
  const at = key(ENDS, 'on', 'outcome');
  page.at = `def:${ENDS}`;
  for (const name of ['Edit when it plays', 'quest 1 ends as done'])
    await press1((n) => label(n) === name);
  for (const name of ['Discard', 'quest 2']) {
    const { props, key: drawn } = (await box(at)) ?? assert.fail('no box');
    props.onFocus?.({});
    props.onChangeText('Psi!');
    await draw();
    (await box(at))!.props.onBlur();
    await settle();
    assert.equal(drafts.get(at), 'Psi!', 'refused, and kept');
    await press1((n) => label(n) === name);
    assert.equal(drafts.has(at), false, name);
    assert.notEqual((await box(at))?.key, drawn, `${name}: drawn anew, without it`);
  }
});

// Break: typed as `not done`, the key `not_done` is taken for it, saved, and the words are dropped.
test('a key that only reads like what was typed is not it', async () => {
  const at = key(ENDS, 'on', 'outcome');
  put(ENDS, files().get(ENDS)!.replace('"done"', '"not_done"'));
  drafts.set(at, 'not done');
  landed();
  await settle();
  hides();
  assert.equal(drafts.get(at), 'not done');
});

// Break: the row of words for an Add pressed in a room's own page (a person's there, its Add) opens no page, or a wrong one.
test('words for an Add in the room lead to what was open there', async () => {
  const { opened: openIn } = await import('./build/one.ts');
  const { unmade } = await import('./build/formwrite.ts');
  unmade.set(JSON.stringify(['start:npc:npc_1', 'Add answer', null]), { typed: 'psi' });
  const { checked } = await import('./build/checks.tsx');
  const [none, was] = [() => {}, page.at];
  const rows = nodes(checked({ text: {}, said: [] }, async () => [200, []], none, none));
  await press(buttons(rows).find((n) => /Add answer/.test(label(n))) ?? assert.fail('no row'));
  assert.equal(openIn(), 'start:npc:npc_1');
  assert.equal(page.at, was, 'no other page');
});

// Break: words waiting for an Add on a page whose thing is deleted stay, and go into the next thing made under that file's name.
test('words for an Add on a page go with its thing, and no others', async () => {
  const { gone } = await import('./build/ahead.ts');
  const { unmade } = await import('./build/formwrite.ts');
  const PERSON = Object.keys(Object.fromEntries(w)).find((f) => f.endsWith('npcs/npc_1.json'))!;
  const spots = [`def:${ENDS}`, 'npc:npc_1', 'start:npc:npc_1', 'start:add', `def:${TALK}`, null];
  const all = spots.map((spot) => JSON.stringify([spot, 'Add', null]));
  await draw(`def:${ENDS}`);
  for (const [files, left] of [
    [[ENDS], [1, 2, 3, 4, 5]],
    [[PERSON], [0, 3, 4, 5]],
    [
      ['rooms/start.json', TALK],
      [0, 1, 5],
    ],
  ] as [string[], number[]][]) {
    unmade.clear();
    for (const by of all) unmade.set(by, { typed: 'psi' });
    gone(files);
    assert.deepEqual([...unmade.keys()], left.map((n) => all[n]!), files[0]); // prettier-ignore
  }
  unmade.clear();
});

// Break: a read cut off, one the server fails, or a file half written is taken for a file deleted, and the words for its Add go.
test('words for an Add go when their file is not there, and not when it cannot be read', async () => {
  const { unmade } = await import('./build/formwrite.ts');
  const { story } = await import('./build/room.tsx');
  const { load } = await import('./build/generic.tsx');
  const by = JSON.stringify([`def:${TALK}`, 'Add answer', null]);
  unmade.set(by, { typed: 'psi' });
  const half = { bytes: files().get(TALK)!.slice(0, -9), sha256: 'S', kind: 'dialogues' };
  for (const [what, answer, left] of [
    ['cut off', () => Promise.reject(new TypeError('cut')), [by]],
    ['failed', async () => [500, null], [by]],
    ['half written', async () => [200, half], [by]],
    ['deleted', async () => [404, null], []],
  ] as [string, () => Promise<[number, any]>, string[]][]) {
    let asked = 0;
    const its = `/source?file=${encodeURIComponent(TALK)}`;
    const told: typeof api = (path, body) => (path === its ? (asked++, answer()) : api(path, body));
    story(told, () => {}, () => {}, () => {}); // prettier-ignore
    await settle();
    load(TALK);
    await settle();
    assert.ok(asked, `${what}: asked`);
    assert.deepEqual([...unmade.keys()], left, what);
  }
});

// Break: a write refused, or landed unanswered, keeps another spelling than the one it sent: once the file has it, the box calls it
// not saved and asks about the author's own; or what was refused is in its box no more.
for (const [what, via, at, typed, sent, adds] of [
  ['a length', ['Edit how often', '1 hour'], key(RULE, 'after'), '180 minutes', '3 hours'],
  ['a fact’s value', ['Edit only if', '3'], key(RULE, 'when', 'equals'), '06', '6'],
  ['a number', [], key(ITEM, 'mass_grams'), '06', '6'],
  ['an answer', [], key(TALK, 'choices', '+'), ' late', 'late', 'add answer'],
] as [string, string[], string, string, string, string?][])
  test(`${what} not answered is kept as it was sent`, async () => {
    const file = at.slice(0, at.indexOf(':'));
    page.at = `def:${file}`;
    opened.add(at);
    for (const name of via) await press1((n) => label(n) === name);
    (await box(at))!.props.onChangeText(typed);
    const was = files().get(file)!;
    put(file, `${was}\n`); // changed since it was read: refused
    if (adds) await press1((n) => String(n.key).startsWith(`${adds} `));
    else (await box(at))!.props.onBlur();
    await settle();
    await settle();
    assert.equal(drafts.get(at), sent);
    assert.equal((await box(at))!.props.defaultValue, sent);
  });

// Break: a key typed that stands already, its Add not pressed yet, is taken for one that landed and dropped as the page is drawn.
test('a key typed that stands already stays typed', async () => {
  const at = key('resources.json', 'resources', '+key');
  page.at = 'def:resources.json';
  const has = Object.keys(JSON.parse(files().get('resources.json')!).resources)[0]!;
  (await box(at))!.props.onChangeText(has);
  await draw();
  assert.equal(drafts.get(at), has);
});

// Break (loka-skkwo): words the page has nowhere but in it go with the tab unasked; or the browser asks for what is no word of the
// author's: a step begun, a box typed back to what the file has, an emptied one.
test('closing the tab asks for words not saved, wherever they wait, and for nothing else', async () => {
  const { holding, lines, unmade } = await import('./build/formwrite.ts');
  const { asksFirst } = await import('./build/linedraft.ts');
  const cursorIn = (box?: object) =>
    Object.assign(globalThis, { document: { activeElement: box ?? null } });
  const begun = (...values: unknown[]) => () =>
    void holding.push({ file: RULE, at: ['steps', 1], ops: values.map((value) => ({ path: ['steps', 1], value })), lacks: [] } as never); // prettier-ignore
  const say = (prose: string) => ({ op: 'say', text: { prose } });
  const name = (at: string, box: object) => () => (drafts.set(at, 'psi'), cursorIn({ dataset: {}, ...box })); // prettier-ignore
  const field = (t: string) => () => (drafts.set(key(ITEM, 'name'), t), over.set(key(ITEM, 'name'), 'phi')); // prettier-ignore
  const CASES: [string, () => void, boolean][] = [
    ['nothing typed', () => {}, false],
    ['a line of the Book', () => void lines.set('a', '["phi","psi"]'), true],
    ['a page of a cutscene', () => void drafts.set('scenes/a.cut page 0 ~', 'psi'), true],
    ['an Add refused', () => void unmade.set('[]', { typed: 'psi' }), true],
    ['a field', field('psi'), true],
    ['a field typed back', field('phi'), false],
    ['a field emptied', field(' '), false],
    ['a step begun with words', begun(say('psi')), true],
    ['a step begun with a number', begun(say('~'), 5), true],
    ['a step begun', begun(say('~')), false],
    ['a step begun, its number emptied', begun(say('~'), ''), false],
    ['a name for a new entry', name(key(TALK, 'choices', '+'), { value: 'psi' }), true],
    ['a name left', name(key(TALK, 'choices', '+'), { value: '' }), false],
    ['a name with a box of its own', name('money npc_1', { value: 'psi', dataset: { box: 'money npc_1' } }), true], // prettier-ignore
    ['words for an Add not answered', () => cursorIn({ id: 'loka-ahead', value: 'psi' }), true],
    ['a search', name('say a', { value: 'psi', dataset: { finds: '' } }), false],
    ['a title not renamed', () => void drafts.set('title:part:0', 'psi'), true],
  ];
  const was = globalThis.document;
  for (const [what, leaves, asks] of CASES) {
    for (const m of [drafts, over, lines, unmade]) m.clear();
    holding.splice(0);
    cursorIn();
    leaves();
    let asked = false;
    asksFirst({ preventDefault: () => (asked = true) } as never);
    assert.equal(asked, asks, what);
  }
  Object.assign(globalThis, { document: was });
});
