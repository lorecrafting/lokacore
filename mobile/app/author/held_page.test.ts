// What is begun on a page and not whole yet, beside other presses on that page (held.ts; docs/system/build/README.md):
// the real pages, their write path and the compiler.
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { peopled } from '../tests/adding.ts';
import { buttons, compiles, cursor, draw, files, holding, label, meanwhile, open, page, press, put, refused, reload, settle, take, undo, words } from '../tests/blankworld.ts'; // prettier-ignore

const { io } = await import('./build/roomedit.tsx');
const say = (prose: string) => ({ op: 'narrate', text: { prose } });
const unsaid = () => ({ label: { prose: '~' }, narration: { prose: '~' } });
const { discardField, drafts } = await import('./build/formwrite.ts');
const { leftFields } = await import('./build/linedraft.ts');
const { fieldOf } = await import('./build/checksaid.ts');
const steps = [say('one'), say('two'), say('three')];
const CHAT = 'dialogues/chat.json';
const STEPS = '["choices","a","steps"';
const NPC = 'npcs/npc_1.json';
const WAIT = 'Finish or remove the new step first.';
const json = (file: string) => JSON.parse(files().get(file)!);
const find = async (name: string, no = 0) =>
  buttons(await draw()).filter((n) => label(n) === name || n.key === name)[no];
async function go(name: string, no = 0) {
  const n = await find(name, no);
  assert.ok(n, `no ${name} on ${page.at}`);
  await press(n);
}
/** Types `text` in the field whose key starts with `key`, and leaves it. */
async function type(key: string, text: string) {
  const at = async () => (await draw()).find((n) => n?.props?.onChangeText && String(n.key).startsWith(key)); // prettier-ignore
  const n = await at();
  assert.ok(n, `no field ${key}`);
  n.props.onChangeText(text);
  (await at())!.props.onBlur?.();
  await settle();
  await settle();
}
/** How many of `name` can be pressed. */
const live = async (name: string) => buttons(await draw()).filter((n) => label(n) === name).length;
/** Gives step `n`, an `add … to …`, what it lacks. */
async function fill(n: number, amount = '2') {
  await go(`say ${CHAT}:${STEPS},${n}] fact`);
  await go('count');
  await go(`say ${CHAT}:${STEPS},${n}] amount`);
  await type(`${CHAT}:${STEPS},${n},"amount"]`, amount);
}
const seen = async () => (await draw()).map(words).join('\n');
const texts = () => json(CHAT).choices.a.steps.map((s: any) => s.text?.prose ?? s.op);

const w = await peopled();
const c = JSON.parse(w.get('cartridge.json')!);
c.requires.capabilities.dialogue = 1;
w.set('cartridge.json', JSON.stringify(c));
const facts = JSON.parse(w.get('facts.json')!);
facts.facts.count = { ...facts.facts.fact_1, value_type: { type: 'int', minimum: 0, maximum: 9, default: 0 } }; // prettier-ignore
w.set('facts.json', JSON.stringify(facts));
const roles = { npc_1: { role: 'npc', npc: 'npc_1' } };
const choices = { a: { ...unsaid(), steps }, b: unsaid() };
w.set(CHAT, JSON.stringify({ npc: 'npc_1', roles, prompt: { prose: '~' }, choices }));
beforeEach(async () => {
  assert.equal(await open(w), '');
  page.at = `def:${CHAT}`;
});

// Breaks (B1): Move up or Copy beside a step not written yet sends the list as drawn, and the next words go in another step.
test('a step not written yet keeps the places of the others, which take their own words', async () => {
  await go(`item ${CHAT}:${STEPS}]`);
  await go('branch fact.adjust');
  await go(`say ${CHAT}:${STEPS},0] `);
  assert.deepEqual([await live('Move up'), await live('Copy'), await live('Add step')], [0, 0, 1]);
  assert.match(await seen(), new RegExp(WAIT));
  await type(`${CHAT}:${STEPS},0,"text"]`, 'TYPED');
  assert.deepEqual(texts(), ['TYPED', 'two', 'three']);
  await go(`say ${CHAT}:${STEPS},3] `);
  await fill(3);
  assert.deepEqual(texts(), ['TYPED', 'two', 'three', 'fact.adjust']);
  assert.equal(await compiles(), '');
});

// Breaks: an answer's new `Starts a quest` “still needs: Starts a quest”.
test('what an answer’s new part needs is said by what it is, not by what it does', async () => {
  await go(`more ${CHAT}:["choices","a","+"]`);
  await go('Starts a quest');
  assert.match(await seen(), /It still needs: Quest\./);
});

// Breaks (B2): a step whose kind is changed to one that needs more is written as one more at the end, the first left.
test('a step changed to another kind is written in its own place', async () => {
  await go(`say ${CHAT}:${STEPS},0] `);
  await go('branch fact.adjust');
  await fill(0);
  assert.deepEqual(texts(), ['fact.adjust', 'two', 'three']);
  assert.equal(await compiles(), '');
});

// Breaks (B3): two rows begun beside each other, one written with the other's half.
test('bands begun beside each other are each written whole', async () => {
  page.at = 'def:resources.json';
  const bands = () => json('resources.json').resources.pool.bands;
  const at = 'resources.json:["resources","pool"';
  await go('pool');
  await go(`add ${at},"+"]`);
  await go('Words for how full it is');
  await go('Add band');
  await go('Add band');
  await type(`${at},"bands",0,"at_percent"]`, '80');
  await type(`${at},"bands",0,"key"]`, 'high');
  await go('normal', 0);
  await type(`${at},"bands",1,"at_percent"]`, '0');
  assert.equal(bands(), undefined);
  await type(`${at},"bands",1,"key"]`, 'low');
  await go('danger');
  assert.deepEqual(bands(), [
    { at_percent: 80, key: 'high', tone: 'normal' },
    { at_percent: 0, key: 'low', tone: 'danger' },
  ]);
  await go('Add band');
  assert.equal(await live('Add band'), 0);
  assert.match(await seen(), /Finish or remove the new band first\./);
  assert.equal(await compiles(), '');
});

// Breaks (S4): `once` put on an answer whose gift is not written, by words typed in another.
test('a gift that waits writes nothing with the words of another answer', async () => {
  await go(`more ${CHAT}:["choices","a","+"]`);
  await go('They give an item');
  await type(`${CHAT}:["choices","b","label"]`, 'TYPED');
  assert.deepEqual(json(CHAT).choices, { a: { ...unsaid(), steps }, b: { ...unsaid(), label: { prose: 'TYPED' } } }); // prettier-ignore
});

// Breaks (S3): an Undo leaves what is held in the row that comes to its place, or drops its words unsaid.
test('what is held in a step an Undo took away is said with its words, and written nowhere', async () => {
  await go(`item ${CHAT}:${STEPS}]`);
  await go('branch narrate');
  await go(`say ${CHAT}:${STEPS},3] `);
  await go('branch fact.adjust');
  await fill(3, 'x');
  await io.post('undo', { id: take().at(-1)![2].id });
  assert.equal(await compiles(), '');
  await reload();
  assert.match(
    await seen(),
    /What this was in has changed, so it was not written: fact count, amount x\./,
  );
  assert.deepEqual([json(CHAT).choices.a.steps, await live('Add step')], [steps, 2]);
  await go('remove lost 0');
  assert.deepEqual(holding, []);
});

// Breaks: what was begun in a file deleted meanwhile is dropped unsaid, or written into the file made in its place.
test('what is held in a file deleted meanwhile is said when another file has its name', async () => {
  page.at = 'def:items/item_1.json';
  await go('fold items/item_1.json:["mass_grams"]');
  await type('items/item_1.json:["mass_grams"]', '5');
  await go('add items/item_1.json:["+"]');
  await go('mechanic edible items/item_1.json:["+"]');
  await type('items/item_1.json:["edible","label"]', 'EAT');
  const deleted = async () => {
    await go('Delete item 1');
    await settle();
    assert.equal(files().has('items/item_1.json'), false);
    return take().at(-1)![2].id;
  };
  const back = async (route: 'undo' | 'new', body: object) => {
    await io.post(route, body);
    assert.equal(await compiles(), '');
    await reload();
    return seen();
  };
  assert.match(await back('undo', { id: await deleted() }), /It still needs: Status\./);
  await deleted();
  const now = await back('new', { kind: 'items', name: 'item_1' });
  assert.match(now, /so it was not written: Button to eat it EAT\./);
  assert.equal(json('items/item_1.json').edible, undefined);
  page.at = 'item:item_1';
  assert.match(await seen(), /so it was not written: Button to eat it EAT\./);
});

// Breaks: words with no place left are said on a thing's All settings page only, and not on its own.
test('words with no place left are said on the own page of what they were in', async () => {
  await io.post('new', { kind: 'quests', name: 'q' });
  assert.equal(await compiles(), '');
  await reload();
  const quest = [...files().keys()].find((f) => f.startsWith('quests/'))!;
  for (const [at, file] of [
    ['room:room_1', 'rooms/room_1.json'],
    ['talking:npc_1', CHAT],
    ['quest:q', quest],
  ] as const) {
    // prettier-ignore
    page.at = at;
    holding.push({ file, at: ['a'], ops: [{ path: ['a'], value: at }], lacks: [], lost: true });
    assert.match(await seen(), new RegExp(`so it was not written: \\w+ ${at}\\.`));
  }
});

// Breaks: a room moved to an area leaves what is held in it under its old file, where no page says it.
test('what is held in a room goes with it to an area, and back', async () => {
  const [old, now] = ['rooms/room_1.json', 'areas/area_1/rooms/room_1.json'];
  page.at = `def:${old}`;
  await go(`add ${old}:["+"]`);
  await go(`mechanic actions ${old}:["+"]`);
  page.at = 'room:room_1';
  await go('Everything else');
  take();
  await go('area_1');
  const stands = async (file: string) => {
    assert.ok(files().has(file));
    assert.equal(await compiles(), '');
    await reload();
    page.at = `def:${file}`;
    assert.match(await seen(), /It still needs: Actions offered\./);
  };
  const { id } = take().at(-1)![2];
  await stands(now);
  await io.post('undo', { id });
  await stands(old);
});

const RES = 'resources.json';
/** A first band, whole but for its key: its write makes text.json too. */
async function band() {
  page.at = `def:${RES}`;
  const at = `${RES}:["resources","pool"`;
  await go('pool');
  await go(`add ${at},"+"]`);
  await go('Words for how full it is');
  await go('Add band');
  await type(`${at},"bands",0,"at_percent"]`, '0');
  await go('normal', 0);
  take();
  return () => type(`${at},"bands",0,"key"]`, 'low');
}
/** A step that teaches a skill, whole but for which: `New skill` makes that file, turns its module on, then writes this one. */
async function taking() {
  await go(`item ${CHAT}:${STEPS}]`);
  await go('branch skill.acquire');
  await go(`say ${CHAT}:${STEPS},3] `);
  await go(`say ${CHAT}:${STEPS},3] skill`);
  take();
  return () => go('New skill');
}
for (const [name, file, begin] of [
  ['a band', RES, band],
  ['a step with a new skill', CHAT, taking],
] as const) {
  // prettier-ignore
  // Breaks: one Undo takes back only the last of the files a part was written to.
  test(`one Undo takes back all that ${name} wrote`, async () => {
    const last = await begin();
    const was = files();
    await last();
    const ids = take().map(([, status, told]) => (assert.equal(status, 200), told.id));
    assert.ok(ids.length > 1 && files().size > was.size);
    assert.equal(await compiles(), '');
    await undo(io, ids);
    assert.deepEqual(files(), was);
  });
  // Breaks: a write refused after the first of its files leaves that one behind, or drops what was held.
  test(`${name} refused half way leaves no file behind, and is still held`, async () => {
    const last = await begin();
    const held = JSON.stringify(holding);
    const was = files().set(file, `${files().get(file)}\n`);
    const { post } = io;
    io.post = (route, body) => {
      if ((body as { file?: string }).file === file) put(file, was.get(file)!); // the others are written by now
      return post(route, body);
    };
    await last();
    io.post = post;
    assert.match(refused() ?? '', /changed/);
    assert.ok(take().some(([, status]) => status === 200));
    assert.deepEqual(files(), was);
    assert.equal(JSON.stringify(holding), held);
  });
}

// Breaks (B6): a list an Undo brings back is written over by the step begun while it was away.
test('a step begun in a list that comes back is not written over it', async () => {
  await go(`remove ${CHAT}:${STEPS}]`);
  assert.equal(json(CHAT).choices.a.steps, undefined);
  const { id } = take().at(-1)![2];
  await go(`item ${CHAT}:${STEPS}]`);
  await go('branch fact.adjust');
  assert.match(await seen(), /It still needs/);
  await io.post('undo', { id });
  assert.equal(await compiles(), '');
  await reload();
  assert.deepEqual(texts(), ['one', 'two', 'three']);
  assert.match(await seen(), /What this was in has changed, so it was not written/);
  assert.equal(await live('Add step'), 2);
  await go('remove lost 0');
  assert.deepEqual([holding, texts()], [[], ['one', 'two', 'three']]);
});

/** The world with `day` as the person's schedule, and their page open at it. */
async function days(day: object) {
  const theirs = new Map(w);
  const npc = JSON.parse(w.get(NPC)!);
  theirs.set(NPC, JSON.stringify({ ...npc, room: 'start', daily_schedule: day }));
  const cart = JSON.parse(w.get('cartridge.json')!);
  Object.assign(cart.requires.capabilities, { schedule: 1, calendar: 1, policy: 1 });
  theirs.set('cartridge.json', JSON.stringify(cart));
  assert.equal(await open(theirs), '');
  page.at = `def:${NPC}`;
  await go(`fold ${NPC}:["daily_schedule"]`);
  await go(`fold ${NPC}:["daily_schedule","6","#"]`);
}

// Breaks (B8): Remove on one of the two cases of an hour takes the whole hour, and nothing says so.
test('an hour keeps both its cases when one is removed', async () => {
  const day = { 0: 'start', 6: [{ room: 'start', when: { op: 'all', items: [] } }, 'start'] };
  await days(day);
  for (const n of [0, 1]) {
    await go(`remove ${NPC}:["daily_schedule","6",${n}]`);
    assert.equal(refused(), 'At least 2 are needed here.');
    assert.deepEqual(json(NPC).daily_schedule, day);
  }
});

// Breaks (B7): an hour's new number written with the day as drawn, and so with the half of a condition begun in it.
test('an hour is changed beside one whose condition waits, and not that one', async () => {
  const day = { 0: 'start', 6: [{ room: 'start', when: { op: 'all', items: [] } }, 'start'] };
  await days(day);
  await go(`say ${NPC}:["daily_schedule","6",0,"when","+all"] `);
  await go('branch fact_compare');
  assert.match(await seen(), /It still needs: /);
  const move = async (h: string, to: string) => {
    if (!(await draw()).some((n) => n?.props?.accessibilityLabel === `hour ${h}`))
      await go(`fold ${NPC}:["daily_schedule","${h}","#"]`);
    const box = (await draw()).find((n) => n?.props?.accessibilityLabel === `hour ${h}`)!;
    box.props.onChangeText(to);
    box.props.onBlur();
    await settle();
    await settle();
  };
  await move('0', '3');
  assert.deepEqual(json(NPC).daily_schedule, { 3: 'start', 6: day[6] });
  await move('6', '7');
  assert.equal(refused(), 'Finish or remove the changed part first.');
  await go(`${NPC}:["daily_schedule","+hour"]`);
  assert.deepEqual(json(NPC).daily_schedule, { 0: 'start', 3: 'start', 6: day[6] });
  assert.equal(holding.length, 1);
  assert.equal(await compiles(), '');
});

// Breaks: the last of a list the thing must have is taken out, and the world stops.
test('the last word that names a thing is not taken out', async () => {
  page.at = 'def:items/item_1.json';
  const words = json('items/item_1.json').keywords;
  await go('fold items/item_1.json:["keywords"]');
  for (let n = words.length - 1; n >= 0; n--)
    await go(`remove items/item_1.json:["keywords",${n}]`);
  assert.equal(refused(), 'At least one is needed here.');
  assert.equal(json('items/item_1.json').keywords.length, 1);
  assert.equal(await compiles(), '');
});

// Break (loka-a9kyz): an hour's box still has what Checks discarded, and a letter typed there saves it.
test('an hour discarded is not in its box, and typing on in the box does not make it anew', async () => {
  await days({ 0: 'start', 6: 'start' });
  const hour = async () => (await draw()).find((n) => n?.props?.accessibilityLabel === 'hour 6');
  const was = (await hour()).key;
  (await hour()).props.onChangeText('99');
  assert.equal((await hour()).key, was, 'the box typed in');
  (await hour()).props.onBlur();
  await settle();
  discardField(`${NPC}:["daily_schedule","6","#"]`);
  assert.equal((await hour()).props.defaultValue, '6');
  assert.notEqual((await hour()).key, was, 'a new box: the one drawn would keep it');
});

const HOUR = (h: string) => `${NPC}:["daily_schedule","${h}","#"]`;
const hourNode = async (h: string) =>
  (await draw()).find((n) => n?.props?.accessibilityLabel === `hour ${h}`);
const hourBox = async (h: string) => (await hourNode(h))?.props;
/** `t` typed in `box`, which is left. */
const leave = (box: any, t: string) => (box.onFocus?.(), box.onChangeText(t), box.onBlur());

// Breaks (loka-45q2l): an hour typed again while its first number is saving is gone with nothing said, or stays with an hour
// that is no more, in no box; or the cursor does; or the box is made anew at each drawing.
test('an hour typed again while its first number is saving stays in its box', async () => {
  await days({ 0: 'start', 6: 'start' });
  const box = await hourBox('6');
  await meanwhile(
    () => leave(box, '7'),
    async () => leave(box, '8'),
  );
  assert.deepEqual(json(NPC).daily_schedule, { 0: 'start', 7: 'start' });
  const next = await hourBox('7');
  assert.equal(next.defaultValue, '8');
  assert.deepEqual(leftFields().map((l) => l.key), [HOUR('7')]); // prettier-ignore
  await meanwhile(
    () => next.onBlur(),
    async () => (next.onFocus(), next.onChangeText('1')),
  );
  assert.deepEqual(json(NPC).daily_schedule, { 0: 'start', 8: 'start' });
  assert.equal((await hourBox('8')).defaultValue, '1');
  assert.equal(cursor(), HOUR('8'));
  const was = (await hourNode('8'))!.key;
  (await hourBox('8')).onChangeText('10');
  assert.equal((await hourNode('8'))!.key, was);
});

// Break (loka-45q2l): the number refused in an hour is in the box of the next one made at that hour, or of it put back.
test('a number refused in an hour goes with it', async () => {
  await days({ 0: 'start', 6: 'start' });
  leave(await hourBox('6'), '99');
  await settle();
  assert.equal(drafts.get(HOUR('6')), '99');
  take();
  await go(`remove ${HOUR('6')}`);
  assert.deepEqual(json(NPC).daily_schedule, { 0: 'start' });
  await undo(
    io,
    take().map(([, , told]) => told.id),
  );
  assert.deepEqual(json(NPC).daily_schedule, { 0: 'start', 6: 'start' });
  assert.equal((await hourBox('6')).defaultValue, '6');
  assert.deepEqual(leftFields(), []);
});

// Break (loka-45q2l): the number refused in an hour that an Undo took away is in the next one made there, and may be written.
for (const [how, make, day] of [
  ['added', () => go(`${NPC}:["daily_schedule","+hour"]`), { 6: 'start' }],
  [
    'moved there',
    async () => (leave(await hourBox('6'), '0'), await settle()),
    { 6: 'start', 9: 'start' },
  ],
] as const)
  // prettier-ignore
  test(`a number refused in an hour ${how} goes with it on Undo`, async () => {
    await days(day);
    take();
    await make();
    await settle();
    const ids = take().map(([, , told]) => told.id);
    leave(await hourBox('0'), '99');
    await settle();
    assert.equal(drafts.get(HOUR('0')), '99');
    await undo(io, ids);
    assert.deepEqual(json(NPC).daily_schedule, day);
    await draw();
    await make();
    await settle();
    assert.equal((await hourBox('0')).defaultValue, '0');
    assert.deepEqual(leftFields(), []);
  });

// Break: a Remove that is refused drops the number typed in the hour, unsaid.
test('a number refused in an hour stays when its Remove is refused', async () => {
  await days({ 0: 'start', 6: 'start' });
  leave(await hourBox('6'), '99');
  await settle();
  const remove = await find(`remove ${HOUR('6')}`); // as drawn before the change
  const doc = json(NPC);
  doc.daily_schedule[6] = 'elsewhere';
  put(NPC, JSON.stringify(doc, null, 2) + '\n'); // changed outside: the write is refused as stale
  await press(remove);
  assert.equal(json(NPC).daily_schedule[6], 'elsewhere');
  assert.equal(drafts.get(HOUR('6')), '99');
});

// Break (loka-45q2l): Checks tells of the hour still being typed as not saved, as it does of no other box.
test('an hour being typed is not told of as not saved', async () => {
  await days({ 0: 'start', 6: 'start' });
  const box = await hourBox('6');
  (box.onFocus?.(), box.onChangeText('1'));
  assert.deepEqual(leftFields(), []);
  (box.onChangeText('99'), box.onBlur());
  await settle();
  assert.equal(leftFields().length, 1);
  const [its] = leftFields();
  assert.doesNotMatch(
    fieldOf(its!.file, its!.path).field,
    /#/,
    'the hour, not the key of its number',
  );
});
