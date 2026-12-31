// A line of a conversation on its speaker's page (author/build/talkpage.tsx): it plays as the talk does, and each value and
// each of its words is changed where it stands. What an answer's sentences say is talksaid.test.ts's; the writes' own rules
// are choices.tsx's (dialogue.test.ts).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts';

Object.assign(globalThis, {
  addEventListener() {},
  localStorage: { getItem: () => null, setItem() {} },
  sessionStorage: { getItem: () => null, setItem() {} },
  fetch: async () => new Response('{}'), // the Hold
});
const { known } = await import('./build/known.ts');
const { give } = await import('./build/given.ts');
const { wire } = await import('./build/roomedit.tsx');
const { opened } = await import('./build/formwrite.ts');
await import('./build/generic.tsx'); // the import cycle's root
const { conversations, making, stand, toLine } = await import('./build/conversation.tsx');

const defs = JSON.parse(
  readFileSync(new URL('../../../schemas/source/defs.schema.json', import.meta.url), 'utf8'),
).$defs;
const at = (kind: string, key: string) => `w@1:${kind}/${key}`;
const [TALK, BED, HOB] = [at('dialogue', 'talk'), at('dialogue', 'bed'), at('npc', 'hob')];
const FILE = 'dialogues/talk.json';
const P = (prose: string) => ({ prose });
const plain = (label: string, reply: string, more = {}) => ({
  label: P(label),
  narration: P(reply),
  ...more,
});
let talk: Record<string, any>;
let bed: Record<string, any>;
let writes: { file: string; ops: { path: unknown[]; value?: unknown }[] }[] = [];
let opens: string[] = [];
let refuses = false; // the next writes
const settle = () => new Promise((r) => setTimeout(r, 5));
const api = async (path: string, sent?: any): Promise<[number, any]> => {
  if (sent && refuses) return [400, { error: 'no' }];
  if (sent) return (writes.push(sent), [200, { id: writes.length }]);
  if (path.startsWith('/schema/')) return [200, { $defs: defs, $ref: '#/$defs/source.dialogues' }];
  if (path.startsWith('/users')) return [200, []];
  const file = decodeURIComponent(/file=(.*)$/.exec(path)?.[1] ?? '');
  const caps = { dialogue: 1, policy: 1, quest: 1, fact: 1, skill: 1, resource: 1, light: 1 };
  const doc = file === FILE ? talk : file === 'dialogues/bed.json' ? bed : file === 'cartridge.json' ? { requires: { capabilities: caps } } : {}; // prettier-ignore
  return [200, { bytes: JSON.stringify(doc), sha256: 'S', kind: 'dialogues' }];
};
beforeEach(() => {
  [writes, opens, refuses] = [[], [], false];
  opened.clear();
  const roles = { hob: { role: 'npc', npc: 'hob' } };
  talk = { npc: 'hob', name: P('Room'), prompt: P('What will it be?'), roles, choices: {
    bed: plain('Ask for a bed', 'Two pennies.', { then: 'bed' }),
    news: plain('Ask the news', 'Little enough.', { steps: [{ op: 'fact.adjust', fact: 'trust', amount: 1 }] }),
  } }; // prettier-ignore
  bed = { npc: 'hob', entry: false, prompt: P('Now or later?'), roles, choices: { now: plain('Now', 'Good.', { then: 'end' }) } }; // prettier-ignore
  wire(
    api,
    () => {},
    () => {},
  );
});
/** Hob's conversations drawn, `ref`'s line open, its file, schema and the world's modules read. */
async function page(ref = TALK, compiled: object = talk) {
  const npc = { cartridge_id: 'w', cartridge_version: '1', kind: 'npc', key: 'hob' };
  const made = (key: string, d: object) => ({ [at('dialogue', key)]: { ...d, key, npc } });
  give({ canon: () => ({ dialogues: { ...made('talk', compiled), ...made('bed', bed) } }), game: { text: () => undefined } } as never); // prettier-ignore
  Object.assign(known, {
    ...{ api, redraw() {}, open: (id: string) => opens.push(id), here: () => 'hall', rooms: [], hidden: [], unlinkable: {} }, // prettier-ignore
    files: { [TALK]: FILE, [BED]: 'dialogues/bed.json', [HOB]: 'npcs/hob.json' },
    nodes: [TALK, BED, HOB, at('quest', 'ring')].map((r) => ({ kind: /:(\w+)\//.exec(r)![1], ref: r })), // prettier-ignore
    story: { names: {}, homes: {}, graph: { nodes: [], edges: [] } },
  });
  stand(ref);
  for (let i = 0; i < 4; i++) (conversations(HOB), await settle());
  const buttons = () =>
    nodes(conversations(HOB)).filter((n) => n.props?.accessibilityRole === 'button');
  const name = (n: any) => n.props.accessibilityLabel ?? words(n);
  return {
    said: () => words(conversations(HOB)),
    names: () => buttons().map(name),
    boxes: () => nodes(conversations(HOB)).filter((n) => n.props?.onBlur),
    press: async (label: string, i = 0) => {
      const b = buttons().filter((n) => name(n) === label)[i];
      assert.ok(b, `${label} in ${buttons().map(name).join(' | ')}`);
      b.props.onPress({ stopPropagation() {} });
      await settle();
    },
    type: async (text: string, i = 0) => {
      const box = nodes(conversations(HOB)).filter((n) => n.props?.onBlur)[i];
      box.props.onChangeText(text);
      box.props.onBlur();
      await settle();
    },
  };
}

// Breaks: a talk at rest drawn as its fields, or with replies not asked for; two answers played at once; a second press not
// shutting one; `Show every answer` leaving one shut, or the press that ends it not.
test('a line plays as the talk does', async () => {
  const p = await page();
  assert.equal(p.boxes().length, 0);
  assert.match(p.said(), /What will it be\?/);
  const replies = () => ['Two pennies.', 'Little enough.'].filter((r) => p.said().includes(r));
  assert.deepEqual(replies(), []);
  await p.press('Ask for a bed');
  assert.deepEqual(replies(), ['Two pennies.']);
  assert.match(p.said(), /It leads to “Now or later\?”\./);
  await p.press('Ask the news');
  assert.deepEqual(replies(), ['Little enough.']);
  assert.match(p.said(), /What happens: .*1.*trust\. Then back to the answers\./);
  await p.press('Ask the news');
  assert.deepEqual(replies(), []);
  await p.press('Show every answer');
  assert.equal(replies().length, 2);
  await p.press('One answer at a time');
  assert.deepEqual(replies(), []);
});

// Breaks: a pencil or a value opening another's field, writing elsewhere, or two standing open; a value of one answer opened
// in its neighbour too.
test('each of its words and values is changed where it stands, one at a time', async () => {
  const p = await page();
  const last = () => writes.at(-1)!.ops[0];
  await p.press('Edit what they say');
  await p.type('Well?');
  assert.deepEqual(last(), { path: ['prompt'], value: P('Well?') });
  await p.press('Edit the answer', 1);
  assert.equal(p.boxes().length, 1);
  await p.type('Any news?');
  assert.deepEqual(last(), { path: ['choices', 'news', 'label'], value: P('Any news?') });
  await p.press('Edit what they say');
  await p.press('Edit what they say');
  await p.press('Show every answer');
  await p.press('Edit the reply', 0);
  await p.type('Three.');
  assert.deepEqual(last(), { path: ['choices', 'bed', 'narration'], value: P('Three.') });
  await p.press('Edit what it does', 0);
  assert.equal(p.boxes().length, 0);
  const changing = () => p.names().filter((n) => n === '＋ Add to it').length;
  assert.equal(changing(), 1);
  await p.press('Now or later?');
  assert.equal(changing(), 1, 'its neighbour is only read');
  await p.press('The end');
  assert.deepEqual(last(), { path: ['choices', 'bed', 'then'], value: 'end' });
});

// Breaks: something an answer has offered again; a condition written before it is filled; a part given and not opened.
test('an answer is given what it lacks', async () => {
  const p = await page();
  await p.press('Ask the news');
  await p.press('Edit what it does');
  await p.press('＋ Add to it');
  assert.ok(
    p.names().includes('Only if') && !p.names().some((n) => /^(then|goes to)/i.test(n)),
    p.names().join(),
  );
  await p.press('Only if');
  assert.deepEqual(writes, []);
  assert.ok(
    p.names().includes('Add condition') && !p.names().includes('Only once'),
    p.names().join(),
  );
  await p.press('Add condition'); // its box stays open under its own list
  await p.press('the player holds no lit light');
  const policy = writes.at(-1)!.ops.at(-1);
  assert.deepEqual(policy, { path: ['choices', 'news', 'policy'], value: { op: 'light_off' } });
  await p.press('＋ Add to it');
  await p.press('Only once');
  assert.deepEqual(writes.at(-1)!.ops, [{ path: ['choices', 'news', 'once'], value: true }]);
  assert.ok(
    [...opened].some((k) => k.includes('"once"')),
    'open over the reload its compile brings',
  );
});

// Breaks: a new answer's empty words behind a pencil, its reply behind a press, or where it leads behind a pencil; the words a failed test shows found only
// among the test's settings.
test('words still to write stand open; a failed test has its reply too', async () => {
  talk.choices = { answer_1: plain('~', '~') };
  const made = await page();
  assert.equal(made.boxes().length, 2);
  assert.ok(made.names().includes('the talk ends'), 'where it leads is a press away');
  assert.ok(!made.names().includes('＋ Add to it'), 'the rest waits for its pencil');
  talk.choices = { answer_1: plain('Ask', '~') };
  assert.equal((await page()).boxes().length, 1, 'its reply, not asked for');
  talk.choices = { answer_1: plain('~', 'Aye.') };
  assert.match((await page()).said(), /Aye\./);
  talk.choices = { bluff: plain('Bluff', 'He laughs.', { check: { key: 'b', kind: 'opposed', attribute: 'cha', rating: 2, failure: P('He does not.') } }) }; // prettier-ignore
  const q = await page();
  assert.equal(q.boxes().length, 0);
  assert.doesNotMatch(q.said(), /If failed/);
  await q.press('Bluff');
  assert.match(q.said(), /If failed:.*He does not\./s);
  await q.press('Edit the reply to a failed test');
  await q.type('No.');
  assert.deepEqual(writes.at(-1)!.ops, [{ path: ['choices', 'bluff', 'check', 'failure'], value: P('No.') }]); // prettier-ignore
  talk.choices.bluff.check.failure = P('~');
  opened.clear();
  const r = await page();
  assert.equal(r.boxes().length, 1, 'the reply to a failed test, not asked for');
});

// Breaks: the words the player presses to open a talk not on its page while unwritten, found after what is said, or with a
// second pencil under Everything else; asked for where no press offers the talk, or, written, found nowhere there.
test('the words the player presses stand first, where a press offers the talk', async () => {
  const pencil = 'Edit what the player presses';
  const asked = async (ref = TALK) => /Words the player presses/.test((await page(ref)).said());
  delete talk.name;
  const p = await page();
  assert.match(p.said(), /Words the player presses.*What will it be\?/s);
  assert.ok(!p.names().includes(pencil), 'nothing to change yet');
  await p.type('Room');
  assert.deepEqual(writes.at(-1)!.ops, [{ path: ['name'], value: P('Room') }]);
  opened.clear();
  talk.name = P('Room');
  await page();
  await p.press('Everything else');
  assert.equal(p.said().match(/Room/g)!.length, 1);
  assert.equal(p.names().filter((n) => n === pencil).length, 1);
  assert.equal(p.boxes().length, 0);
  talk.keyword = 'ale'; // a word opens it
  await page();
  assert.ok(!p.names().includes(pencil));
  assert.match(
    p.said(),
    /Everything else.*Words the player presses.*Opens on a word/,
    'both written',
  );
  delete talk.name;
  assert.ok(!(await asked()));
  delete bed.entry;
  assert.ok(!(await asked(BED)), 'an answer opens it');
  bed.entry = true;
  assert.ok(await asked(BED), 'a press does too');
});

// Breaks: the row of Checks that asks for those words leading to the page with the cursor nowhere, as where the page is open
// already, or the line extends another and has no box for what it does not write.
test("the row in Checks opens the talk with the cursor in the player's words", async (t) => {
  const kept = globalThis.sessionStorage;
  Object.assign(globalThis, { sessionStorage: undefined }); // reveal.ts then keeps its own
  t.after(() => Object.assign(globalThis, { sessionStorage: kept }));
  const { findings, findingSaid } = await import('./build/lintsaid.ts');
  const row = `${FILE}: has no name, and text.json has no action.talk to offer it by`;
  const goes = () =>
    findingSaid(findings({ lint: [row] })[0]!, () => () => {}).forEach(
      (part) => typeof part !== 'string' && part.leads!(),
    );
  delete talk.name;
  bed.prompt = 'bed.prompt'; // compiled words are keys: things.ts reads them for a name
  const whole = { ...talk, prompt: 'talk.prompt' };
  const p = await page(TALK, whole);
  const { key, props } = p.boxes()[0];
  assert.equal(props.autoFocus, false);
  goes();
  assert.equal(opens.at(-1), 'talking:hob');
  assert.equal(p.boxes()[0].props.autoFocus, true);
  assert.notEqual(p.boxes()[0].key, key, 'made anew: one drawn already takes no cursor');
  talk = { extends: 'base', choices: {} };
  goes();
  await page(TALK, whole);
  assert.match(p.said(), /Words the player presses/);
  assert.equal(p.boxes()[0].props.autoFocus, true);
});

// Break (review of #1033): the row pressed with the box on the page making it anew from the file, which has not yet what was
// typed: what is typed next is then written over that; the talk it opens missing from Project's Lately.
test('the row leaves a box on the page as it is, and puts the cursor in it', async (t) => {
  const { toName } = await import('./build/conversation.tsx');
  delete talk.name;
  bed.prompt = 'bed.prompt'; // compiled words are keys, here too
  const p = await page(TALK, { ...talk, prompt: 'talk.prompt' });
  const key = p.boxes()[0].key;
  let there = '';
  const box = { dataset: { box: `${FILE}:["name"]` }, closest: () => null, focus: () => (there = 'name') }; // prettier-ignore
  Object.assign(globalThis, { document: { querySelectorAll: () => [box] } });
  t.after(() => Reflect.deleteProperty(globalThis, 'document'));
  const lately = t.mock.method(globalThis.localStorage, 'setItem');
  toName(TALK);
  assert.match(String(lately.mock.calls[0]?.arguments[1]), /dialogue\/talk/);
  assert.deepEqual([there, p.boxes()[0].key], ['name', key]);
});

// Breaks (review of #1033): words left in that box, their write refused, whose row in Checks leads to All settings, where they
// have none; or to the talk's page where it has none, or for another field; a field no file has yet not drawn there.
test('words left unsaved lead to the page that has their box', async (t) => {
  const kept = globalThis.sessionStorage;
  Object.assign(globalThis, { sessionStorage: undefined });
  t.after(() => Object.assign(globalThis, { sessionStorage: kept }));
  const { openLeft } = await import('./build/lintsaid.ts');
  const { reveals } = await import('./build/reveal.ts');
  bed.prompt = 'bed.prompt';
  delete bed.entry;
  const whole = { ...talk, prompt: 'talk.prompt' };
  await page(TALK, whole);
  const to = (ref: string, file: string, ...path: string[]) => {
    openLeft({ ref, file, path, key: `${file}:${JSON.stringify(path)}` });
    return opens.at(-1);
  };
  assert.equal(to(TALK, FILE, 'name'), 'talking:hob');
  assert.equal(
    to(BED, 'dialogues/bed.json', 'name'),
    'def:dialogues/bed.json',
    'an answer opens it',
  );
  assert.equal(to(TALK, FILE, 'keyword'), `def:${FILE}`);
  assert.ok(reveals().includes(`${FILE}:["keyword"]`));
  assert.equal(to(HOB, 'npcs/hob.json', 'name'), 'def:npcs/hob.json');
  await page(TALK, { ...whole, keyword: 'ale' });
  assert.equal(to(TALK, FILE, 'name'), `def:${FILE}`, 'a word opens it');
});

// Breaks: a picker, or a press with every answer shown, left behind what is pressed next; an empty box left by a refused write;
// what an answer may be given listed by its key, not as its page has them.
test('a press leaves nothing else open', async () => {
  const p = await page();
  opened.add('say a word');
  await p.press('Edit what they say');
  assert.ok(!opened.has('say a word'));
  await p.press('Show every answer');
  await p.press('Ask the news');
  assert.ok(p.said().includes('Little enough.') && !p.said().includes('Two pennies.'), 'it alone');
  await p.press('Show every answer');
  await p.press('Ask the news');
  assert.ok(p.said().includes('Little enough.'), 'played already, and shown alone, not shut');
  await p.press('Edit what it does');
  await p.press('＋ Add to it');
  const seen = p.names();
  const order = ['Only if', 'Other replies', 'Only once', 'Starts a quest'].map((n) =>
    seen.indexOf(n),
  );
  assert.ok(order[0] !== -1 && order.every((n, k) => !k || n > order[k - 1]!), seen.join());
  refuses = true;
  await p.press('Only once');
  assert.ok(![...opened].some((k) => k.startsWith('tray ')), [...opened].join());
});

// Breaks: the answer pressed among all of them lost from sight as those above it shut.
test('an answer pressed with every answer shown stays in sight', async () => {
  Object.assign(globalThis, { getComputedStyle: () => ({ overflowY: 'auto' }) });
  const over = { scrollTop: 0, getBoundingClientRect: () => ({ top: 100 }) };
  const part = { parentElement: over, getBoundingClientRect: () => ({ top: 340 }) };
  const { arrive, ask } = await import('./build/arrive.ts');
  ask(''); // what an earlier case's press left due
  const { spot } = await import('./build/conversation.tsx');
  const p = await page();
  await p.press('Ask the news');
  arrive(spot(FILE, 'news'))(part);
  assert.equal(over.scrollTop, 0, 'pressed alone, nothing moves');
  await p.press('Show every answer');
  await p.press('Ask the news');
  arrive(spot(FILE, 'news'))(part);
  assert.equal(over.scrollTop, 240);
});

// Breaks: a line that extends another drawn as if its own file held all of it, its parent's words as empty boxes.
test('a line that extends another shows the fields it writes', async () => {
  const whole = structuredClone(talk);
  talk = { extends: 'base', choices: { bed: { narration: P('Three pennies.') } } };
  const p = await page(TALK, whole);
  assert.match(p.said(), /As in its pattern/);
  assert.doesNotMatch(p.said(), /It opens|the talk ends/);
});

// Breaks: an answer that ends the talk at play (its quest settled, a story point reached, the only one
// there is) said to go back to the answers.
test('where an answer with no link leads is what play does', async () => {
  const two = (more: object) => ({ a: plain('A', 'x', more), b: plain('B', 'y') });
  const ends = async (choices: object, more = {}) => {
    talk = { ...talk, quest: undefined, choices, ...more };
    const p = await page();
    opened.delete(`play ${FILE} a`);
    await p.press('A');
    return /Then the talk ends\./.test(p.said());
  };
  assert.equal(await ends(two({})), false);
  assert.equal(await ends({ a: plain('A', 'x') }), true);
  assert.equal(await ends(two({ story_point: 'fate/told' })), true);
  assert.equal(await ends(two({}), { quest: 'ring' }), true);
});

// Breaks: an opener not saying when it opens, or its condition nowhere to add; a line only an answer opens said to open by
// itself.
test('a conversation says when it opens', async () => {
  const p = await page();
  assert.match(p.said(), /It opens when the player talks to them, whenever they like\./);
  await p.press('Edit when it opens');
  await p.press('whenever they like');
  assert.ok(p.names().includes('Add condition'));
  talk = { ...talk, keyword: 'ale', quest: 'ring', policy: { op: 'light_off' } };
  const q = await page();
  assert.match(q.said(), /It opens on the word “ale”, only if .*light.*\. It settles ring\./);
  assert.ok(!(await page(BED)).said().includes('It opens'));
  talk = { ...talk, entry: true, riddle: {}, quest: undefined };
  assert.match((await page()).said(), /It always opens first, only if .*\. It is a riddle\./);
});

// Breaks: a line with no words yet quoted as if they were its words.
test('an answer that leads to an unwritten line says so', async () => {
  bed.prompt = P('~');
  const p = await page();
  await p.press('Ask for a bed');
  assert.match(p.said(), /It leads to an unwritten line\./);
});

// Breaks: a press on a quest's or a Check's row leading to a line whose answer stands shut.
test('a row that leads to an answer finds it played', async () => {
  const p = await page(BED);
  toLine(TALK, 'news');
  assert.ok(p.said().includes('Little enough.') && !p.said().includes('Two pennies.'));
  assert.deepEqual(opens, ['talking:hob']);
});

// Breaks: a line made after one that no compile has yet, the box the last Add opened still holding it, kept as no one's: it is
// not drawn, and what is typed for it goes to no box.
test('a line made after one not compiled yet is drawn too', async () => {
  const p = await page();
  give({ canon: () => ({ dialogues: {} }), game: { text: () => undefined } } as never);
  await making(HOB, 'talk', async () => {});
  await settle();
  p.said();
  await settle();
  assert.equal(p.boxes()[0]?.props.defaultValue, 'What will it be?');
  await making(TALK, 'bed', async () => {});
  p.said();
  await settle();
  assert.equal(p.boxes()[0]?.props.defaultValue, 'Now or later?');
});
