// The words the player reads as a quest ends one way (author/build/questshown.tsx), on the quest's own page: read from the
// rules' files, changed there, and what the press for the first writes. Three endings: a rule brings `kept`, a line `given`, time `late`.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts';

const none = () => {};
Object.assign(globalThis, {
  addEventListener: none,
  localStorage: { getItem: () => null, setItem: none },
  sessionStorage: { getItem: () => null, setItem: none },
  fetch: async () => new Response('{}'), // the Hold
});
const { known } = await import('./build/known.ts');
const { give } = await import('./build/given.ts');
const { wire } = await import('./build/roomedit.tsx');
const { opened } = await import('./build/formwrite.ts');
const { sheets } = await import('./build/sheet.tsx');
await import('./build/generic.tsx'); // the import cycle's root
await import('./build/quest.tsx');

const schema = new URL('../../../schemas/source/defs.schema.json', import.meta.url);
const { $defs } = JSON.parse(readFileSync(schema, 'utf8'));
const at = (kind: string, key: string) => `w@1:${kind}/${key}`;
const ref = (kind: string, key: string) => ({
  cartridge_id: 'w',
  cartridge_version: '1',
  kind,
  key,
});
let area: string; // where the rules are: an area's folder, '' the world's root
const rule = (key: string) => `${area}reactions/${key}.json`;
const QUEST = {
  name: { prose: 'The ring' },
  objective: { evidence: 'current_state' },
  offer: { label: { prose: 'Offer' }, target: { kind: 'npc', npc: 'hob' } },
  deadline: { after: 7200, outcome: 'late' },
};
const KEEP = { op: 'quest.resolve', quest: 'ring', outcome: 'kept' };
const SHOW = { op: 'narrate', text: { prose: '~' } };
const show = (prose: string) => ({ op: 'narrate', text: { prose } });

let files: Record<string, object>;
let made: Record<string, any>; // the compiled rules
let homes: Record<string, object>; // of a rule not in a file of its own
let posts: any[];
const api = async (path: string, sent?: any): Promise<[number, any]> => {
  if (sent) return [200, { id: posts.push(sent), files: [rule(sent.name)] }];
  const dir = /^\/schema\/(\w+)$/.exec(path)?.[1];
  if (dir) return [200, { $defs, $ref: `#/$defs/source.${dir}` }];
  if (path.startsWith('/users')) return [200, []];
  const file = decodeURIComponent(path.split('file=')[1] ?? '');
  const kind = /(\w+)\/\w+\.json$/.exec(file)?.[1] ?? file.replace('.json', '');
  return [200, { bytes: JSON.stringify(files[file] ?? {}), sha256: 'S', kind }];
};
/** Rule `key` as written and as compiled. */
const brings = (key: string, ...steps: object[]) => {
  files[rule(key)] = { on: { event: 'x' }, steps };
  made[at('reaction', key)] = {
    on: { event: 'x' },
    steps: [{ ...KEEP, quest: ref('quest', 'ring') }],
  };
};
beforeEach(() => {
  [files, made, homes, posts] = [{ 'areas/keep/quests/ring.json': QUEST }, {}, {}, []];
  area = 'areas/keep/';
  opened.clear();
  wire(api, none, none);
  give({
    canon: () => ({
      quests: { [at('quest', 'ring')]: QUEST },
      dialogues: { [at('dialogue', 'ask')]: { npc: ref('npc', 'hob'), quest: ref('quest', 'ring'), choices: { given: {} } } }, // prettier-ignore
      reactions: made,
    }),
    here: () => 'hall',
    game: { text: (k: string) => ({ 'like.text': 'It is yours.', 'late.text': 'It gleams.' })[k], view: () => ({ view: { entities: [], journal: [] } }), world: () => ({ state: {} }) }, // prettier-ignore
  } as never);
  Object.assign(known, {
    api,
    redraw: none,
    open: none,
    here: () => 'hall',
    rooms: [],
    nodes: [{ kind: 'quest', ref: at('quest', 'ring') }],
  });
});
const buttons = (el: unknown) => nodes(el).filter((n) => n.props?.accessibilityRole === 'button');
const ADD = 'Words when it ends this way';
/** Ending `end` with its pencil open, once every file is read. */
const ended = async (end: string) => {
  const rules = Object.keys(made).flatMap((r) => (homes[r] || r.includes('_wait_') ? [] : [[r, rule(r.split('/')[1]!)]])); // prettier-ignore
  known.files = { [at('quest', 'ring')]: 'areas/keep/quests/ring.json', ...Object.fromEntries(rules) }; // prettier-ignore
  known.story = { names: {}, homes, graph: { nodes: [], edges: [] } } as never;
  const draw = () => sheets.quest.body('ring');
  const wait = async () => {
    for (let i = 0; i < 4; i++) (draw(), await new Promise((r) => setTimeout(r, 5)));
  };
  const press = async (label: string) => {
    const b = buttons(draw()).find((n) => [n.props.accessibilityLabel, words(n)].includes(label));
    assert.ok(b, `${label}: ${words(draw())}`);
    (b.props.onPress({ stopPropagation: none }), await wait());
  };
  await wait();
  await press(`Edit “${end}”`);
  return { draw, press };
};

// Breaks: an ending whose rule says nothing with no way to its words (final review F11); them put last, after what the same
// rule does next, or in another rule when the ending has one of its own.
test('an ending takes words the player reads, in the one rule that brings it', async () => {
  const then = { op: 'fact.assign', fact: 'rich', value: true };
  brings('keep', KEEP, then);
  await (await ended('kept')).press(ADD);
  assert.deepEqual(posts.map((p) => [p.file, p.ops]), [[rule('keep'), [{ path: ['steps'], value: [KEEP, SHOW, then] }]]]); // prettier-ignore
});
// Breaks: a rule in a file of its own at the world's root, where the sample worlds have theirs, taken for one that has none:
// the first words go in a second rule, and cannot be changed on the page they were added on.
test('an ending takes its words wherever its rule has a file of its own', async () => {
  for (const at of ['', 'areas/keep/']) {
    area = at;
    brings('keep', KEEP);
    posts = [];
    opened.clear();
    wire(api, none, none);
    await (await ended('kept')).press(ADD);
    assert.deepEqual(posts.map((p) => [p.file, p.ops]), [[rule('keep'), [{ path: ['steps'], value: [KEEP, SHOW] }]]]); // prettier-ignore
    brings('keep', KEEP, show('You keep it.'));
    opened.clear();
    wire(api, none, none);
    const { draw } = await ended('kept');
    const boxes = nodes(draw()).flatMap((n) => n.props?.defaultValue ?? []);
    assert.deepEqual(boxes, ['You keep it.'], `changed where it is read: ${rule('keep')}`);
  }
});
// Breaks: the first words written into the one file an area is kept in, as if it were the rule's own.
test('an ending whose rule is in an area’s one file gets a rule of its own for its words', async () => {
  brings('keep', KEEP);
  files['areas/keep.json'] = { reactions: { keep: files[rule('keep')] } };
  homes = { [at('reaction', 'keep')]: { at: 'area:keep', from: 'areas/keep.json' } };
  await (await ended('kept')).press(ADD);
  const ops = posts.findLast((p) => p.ops);
  assert.notEqual(ops.file, 'areas/keep.json');
  assert.deepEqual(Object.fromEntries(ops.ops.map((o: any) => [o.path.join('.'), o.value])), {
    on: { event: 'quest_resolved', quest: 'ring', outcome: 'kept' },
    steps: [SHOW],
  });
});
// Breaks: words put in one of two rules that bring the ending, silent for the other; in none for an answer, or a time limit,
// which no rule brings; or a failure's rule waiting for the quest to be resolved.
test('an ending no one rule brings gets a rule of its own for its words', async () => {
  (brings('keep', KEEP), brings('also', KEEP));
  const wrote = async (end: string) => {
    [posts] = [[]];
    opened.clear();
    await (await ended(end)).press(ADD);
    const ops = posts.findLast((p) => p.ops).ops as { path: string[]; value: unknown }[];
    return Object.fromEntries(ops.map((o) => [o.path.join('.'), o.value]));
  };
  const waits = (event: string, outcome: string) => ({ on: { event, quest: 'ring', outcome }, steps: [SHOW] }); // prettier-ignore
  assert.deepEqual(
    [await wrote('kept'), await wrote('given'), await wrote('late')],
    [waits('quest_resolved', 'kept'), waits('quest_resolved', 'given'), waits('quest_failed', 'late')], // prettier-ignore
  );
});
// Breaks: words the player reads as it ends not read on the page, or not changed there; an ending with some offered them
// again; or the words of another ending's rule under it.
test('an ending has the words its rules show, to be read and changed there', async () => {
  brings('keep', KEEP, show('You keep it.'));
  const on = { event: 'quest_resolved', quest: 'ring', outcome: 'given' };
  files[rule('glad')] = { on, steps: [show('They thank you.')] };
  made[at('reaction', 'glad')] = { on: { ...on, quest: ref('quest', 'ring') }, steps: [] };
  const { draw } = await ended('kept');
  const said = words(draw());
  assert.equal(said.split('As it ends, the player reads:').length, 3);
  assert.match(said, /Given✎.*As it ends, the player reads:They thank you\./);
  assert.ok(!said.includes(ADD));
  const boxes = nodes(draw()).flatMap((n) => n.props?.defaultValue ?? []);
  assert.deepEqual(boxes, ['You keep it.'], 'open under its own ending’s pencil, and it alone');
});
// Breaks: a rule made like another, whose words are in the one it follows, read as showing none and offered them.
test('an ending has the words its rule has from the one it follows', async () => {
  brings('keep');
  files[rule('keep')] = { extends: 'like' };
  made[at('reaction', 'keep')].steps.push({ op: 'narrate', text: 'like.text' });
  const said = words((await ended('kept')).draw());
  assert.match(said, /As it ends, the player reads:It is yours\./);
  assert.ok(!said.includes(ADD));
});
// Breaks: a rule of every room of an area read as one for each: its words drawn once a room, and, showing none, the first put
// in a new rule beside it.
test('a rule of every room of an area is one rule of the ending', async () => {
  const everywhere = (...steps: object[]) => {
    files[rule('all')] = { on: { event: 'x' }, steps };
    for (const room of ['hall', 'yard']) {
      const copy = at('reaction', `all_${room}`);
      made[copy] = { on: { event: 'x' }, steps: [{ ...KEEP, quest: ref('quest', 'ring') }] };
      homes[copy] = { at: 'area:keep', from: rule('all'), room: at('room', room), rule: 'all' };
    }
  };
  everywhere(KEEP, show('You keep it.'));
  const { draw } = await ended('kept');
  const boxes = nodes(draw()).flatMap((n) => n.props?.defaultValue ?? []);
  assert.deepEqual(boxes, ['You keep it.'], 'once, not once a room');
  everywhere(KEEP);
  opened.clear();
  wire(api, none, none);
  await (await ended('kept')).press(ADD);
  assert.deepEqual(posts.map((p) => [p.file, p.ops]), [[rule('all'), [{ path: ['steps'], value: [KEEP, SHOW] }]]]); // prettier-ignore
});
// Breaks: words kept in an area's one file or a behaviour, or after a wait there, not said on the quest's page, which offers
// to write a second text; or said with no way to them.
test('an ending has the words of a rule in no file of its own, read, with a way to it', async () => {
  const steps = [
    { ...KEEP, quest: ref('quest', 'ring') },
    { op: 'narrate', text: 'like.text' },
  ];
  for (const home of [
    { at: at('npc', 'hob'), from: 'areas/keep.json' },
    { at: at('npc', 'hob'), from: 'behaviours/glad.json', rule: 'keep', by: 'glad' },
  ]) {
    made[at('reaction', 'keep_hob')] = { on: { event: 'x' }, steps };
    made[at('reaction', 'keep_hob_wait_1')] = { on: { event: 'x' }, steps: [{ op: 'narrate', text: 'late.text' }] }; // prettier-ignore
    homes = { [at('reaction', 'keep_hob')]: home };
    opened.clear();
    let went = '';
    known.open = (to: string) => void (went = to);
    const { draw } = await ended('kept');
    const said = words(draw());
    assert.match(
      said,
      /As it ends, the player reads:It is yours\.It gleams\.These words are in this rule: /,
    );
    assert.ok(!said.includes(ADD), home.from);
    const ways = nodes(draw()).filter((n) => n.props?.accessibilityRole === 'link');
    for (const w of ways) if (words(w).includes('keep hob')) w.props.onPress();
    assert.equal(went, `def:${home.from}`);
  }
});
