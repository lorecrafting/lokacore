// The Facts page (author/build/facts.tsx, loka-mgcff.10, loka-hcnlh.184.45) and that no page of the project draws a key where
// the thing has a name: a small world with a named fact, one without words, and what sets and reads them.
import assert from 'node:assert/strict';
import { beforeEach, test, type TestContext } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const kept = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
  },
});
const { story } = await import('./build/room.tsx');
await import('./build/Build.tsx'); // every sheet
const { checked } = await import('./build/checks.tsx');
const { sheets } = await import('./build/sheet.tsx');
const { known } = await import('./build/known.ts');
const { give } = await import('./build/given.ts');
const { opened, aim, drafts, focusing, still } = await import('./build/formwrite.ts');

const settle = async () => {
  for (let i = 0; i < 4; i++) await new Promise((r) => setTimeout(r));
};
const R = (kind: string, key: string) => `y@1:${kind}/${key}`;
const fact = (key: string, scope: string, meaning?: string) => ({
  ...{ ref: R('fact', key), key, scopes: [scope], meaning },
  value_type: { type: 'bool', default: false },
  ...{ read: 0, write: 0, status: 'both', reach: 0 },
});
const edge = (from: string, to: string, path = '.effects.0', set?: true) => ({
  ...{ from, to: R('fact', to), path, set },
});
const files = {
  [R('npc', 'npc_nell')]: 'npcs/npc_nell.json',
  [R('dialogue', 'dlg_first')]: 'dialogues/dlg_first.json',
  [R('reaction', 'rule_open')]: 'reactions/rule_open.json',
};
const told = {
  map: [{ ref: R('room', 'rm_hall'), key: 'rm_hall', title: 'The Hall', area: null, exits: [], file: 'rooms/rm_hall.json' }], // prettier-ignore
  files,
  names: { [R('npc', 'npc_nell')]: 'Nell' },
  graph: {
    nodes: [
      ...Object.keys(files),
      ...['f_met', 'f_blank_one', 'f_stolen', 'f_in_area'].map((k) => R('fact', k)),
      R('room', 'rm_hall'),
    ].map((ref) => ({ ref, kind: /:(\w+)\//.exec(ref)![1] })),
    edges: [
      edge(R('npc', 'npc_nell'), 'f_met', '.on_talk', true),
      edge(R('npc', 'npc_nell'), 'f_met', '.idle', true), // twice: said once
      edge(R('room', 'rm_hall'), 'f_met', '.when'),
      edge('world', 'f_stolen', '.theft.stolen', true),
    ],
  },
  facts: [
    fact('f_met', 'player', 'The player has met Nell'),
    fact('f_blank_one', 'player'),
    fact('f_stolen', 'instance', 'Something was stolen'),
    fact('f_in_area', 'instance', 'The mill burned'),
  ],
  bundled: { [R('fact', 'f_in_area')]: 'areas/mill.json' },
  ...{ report: { unreachable: {} }, diagnostics: {}, todo: {} },
  outline: null,
};
const opens: string[] = [];
const todo = [
  { file: 'npcs/npc_nell.json', words: 'x', placeholders: ['short'] },
  {
    file: 'text.json',
    words: 'x',
    placeholders: [
      ...['combat.npc_hit', 'ending.afterword.2', 'ending.afterword.0'],
      ...['close.last', 'detail.wheel.1'],
    ],
  },
];
const docs: Record<string, object> = {
  'facts.json': {
    facts: {
      f_met: { version: 1, meaning: 'The player has met Nell' },
      f_blank_one: {},
      f_stolen: { meaning: 'Something was stolen' },
    },
  },
};
const changes: any[] = [];
const api = async (path: string, body?: unknown): Promise<[number, any]> => {
  if (path === '/story') return [200, told];
  if (path === '/change') return (changes.push(body), [200, { ok: true }]);
  if (path === '/todo') return [200, todo];
  const file = /^\/source\?file=(.*)$/.exec(path)?.[1];
  if (file && docs[file]) return [200, { bytes: JSON.stringify(docs[file]), sha256: 'x', kind: 'facts' }]; // prettier-ignore
  if (path === '/schema/facts')
    return [200, { $ref: '#/$defs/source.facts', $defs: { 'source.facts': SHAPE } }];
  return [404, null];
};
const ONE = { type: 'object', properties: { version: { type: 'integer' }, meaning: { type: 'string' } } }; // prettier-ignore
const SHAPE = {
  type: 'object',
  properties: { facts: { type: 'object', additionalProperties: ONE } },
};
const no = () => {};
story(api, no, no, (id) => void opens.push(id));
await settle();

const page = (arg = '') => nodes(sheets.facts!.body(arg));
const label = (n: any) => n.props?.accessibilityLabel ?? words(n);
const presses = () => page().filter((n) => n.props?.onPress);
const press = (of: string, i = 0) =>
  presses().filter((n) => label(n) === of)[i].props.onPress({ stopPropagation() {} }); // prettier-ignore
/** The page's lines: what each says, top to bottom. */
const lines = (of = page()) => {
  const all = of.filter((n) => n.type === 'Text');
  const inner = new Set(all.flatMap((n) => nodes(n.props.children)).map((n) => n.key));
  return all.filter((n) => !n.key || !inner.has(n.key)).map(words);
};
beforeEach(async () => {
  (page(), await settle()); // facts.json read
  opened.clear();
  Object.assign(aim, { key: '', due: false });
  page()
    .find((n) => n.props?.accessibilityLabel === 'Search facts')
    ?.props.onChangeText('');
  opens.length = 0;
});

const KEY = /\b(f|npc|dlg|rule|rm)_/;

// Breaks: a fact said by its key and type; what sets it and what reads it swapped, unnamed or said twice; one nothing reads
// passing for used; the world's own facts among the player's.
test('a fact is a line of plain words: what it says, what sets it and what reads it', () => {
  assert.deepEqual(lines().filter((l) => l !== '✎'), [
    'What the game remembers.',
    ...['About the player', 'f blank one', 'Starts as no. Nothing sets it. Nothing reads it.'],
    ...['The player has met Nell', 'Starts as no. Set by Nell. Read by The Hall.'],
    ...['About the world', 'Something was stolen', 'Starts as no. Set by a theft. Read by whoever buys the item.'],
    ...['The mill burned', 'Starts as no. Nothing sets it. Nothing reads it.', '＋ Add a fact'],
  ]); // prettier-ignore
  press('The Hall');
  assert.deepEqual(opens, ['room:rm_hall']);
});

/** The world as told, with `more` of it: until test `t` is done. */
async function world(t: TestContext, more: object) {
  const tell = async (extra: object) => {
    const from: typeof api = async (path, body) => (path === '/story' ? [200, { ...told, ...extra }] : api(path, body)); // prettier-ignore
    story(from, no, no, (id) => void opens.push(id));
    await settle();
  };
  t.after(() => tell({}));
  await tell(more);
}

// Breaks: a fact that starts true, or at a number or a word, said as any other; `false` or a key drawn for it.
test('a fact says what it is before anything sets it', async (t) => {
  const starts = (type: string, value: unknown) => ({ ...fact('f_met', 'player'), value_type: { type, default: value } }); // prettier-ignore
  const said: string[] = [];
  for (const f of [starts('bool', true), starts('int', 0), starts('enum', 'not_yet')]) {
    await world(t, { facts: [f] });
    said.push(
      lines()
        .find((l) => l.startsWith('Starts'))!
        .split('.')[0]!,
    );
  }
  assert.deepEqual(said, ['Starts as yes', 'Starts as 0', 'Starts as not yet']);
});

// Breaks: two setters of one name said as one, or both by the same words; one that sets it twice, or that an area copies, twice;
// a name no other has with its key.
test('every thing that sets or reads a fact is named, two of one name told apart', async (t) => {
  const keys = ['cook_stew', 'cook_stew_croft', 'cook_feast'];
  const ref = (key: string) => R('action', key);
  await world(t, {
    files: { ...files, ...Object.fromEntries(keys.map((k) => [ref(k), `actions/${k}.json`])) },
    names: { [ref('cook_stew')]: 'Cook a stew', [ref('cook_stew_croft')]: 'Cook a stew', [ref('cook_feast')]: 'Cook a feast' }, // prettier-ignore
    graph: {
      nodes: [...told.graph.nodes, ...keys.map((k) => ({ ref: ref(k), kind: 'action' }))],
      edges: [...keys, 'cook_stew'].map((k, i) => edge(ref(k), 'f_met', `.steps.${i}`, true)),
    },
  });
  const said = () => lines().find((l) => l.includes('Set by'));
  assert.equal(said(), 'Starts as no. Set by 3 things. Nothing reads it.');
  const isOpen = (of: string) => presses().find((n) => label(n) === of)!.props['aria-expanded'];
  assert.equal(isOpen('Set by 3 things'), false, 'said whole to a screen reader');
  press('Set by 3 things');
  assert.equal(isOpen('Say how many'), true);
  assert.equal(said(), 'Starts as no. Set by Cook a stew (1 of 2), Cook a stew (2 of 2) and Cook a feast (Say how many). Nothing reads it.'); // prettier-ignore
});

// Breaks: a person and a thing of one name and one key said by the same words.
test('two of one name and one key are told apart by their kinds', async (t) => {
  const refs = [R('npc', 'bell'), R('item', 'bell')];
  await world(t, {
    files: { ...files, [refs[0]!]: 'npcs/bell.json', [refs[1]!]: 'items/bell.json' },
    names: { ...Object.fromEntries(refs.map((r) => [r, 'Bell'])) },
    graph: {
      nodes: [...told.graph.nodes, { ref: refs[0], kind: 'npc' }, { ref: refs[1], kind: 'item' }],
      edges: refs.map((r) => edge(r, 'f_met', '.x', true)),
    },
  });
  assert.ok(lines().some((l) => l.includes('Set by Bell (person) and Bell (item).')));
});

// Breaks: a setting that sets a fact said to read it, or the other way round; one of an ancestry, which stands outside
// `world`, opened at a field of `world` that is not there; one setting that names a fact twice said twice.
test('a fact a setting names says which way, and leads to that setting', async (t) => {
  const edges = [
    edge('ancestries', 'f_met', '.hardy.faction.fact', true),
    edge('world', 'f_blank_one', '.mount.riding'),
    ...[0, 1].map((i) => edge('world', 'f_stolen', `.death_credit[${i}].fact`, true)),
  ];
  await world(t, { graph: { ...told.graph, edges } });
  assert.ok(lines().includes('Starts as no. Set by a death. Nothing reads it.'));
  const said = lines().filter((l) => l.includes('the world settings'));
  assert.deepEqual(said, [
    'Starts as no. Nothing sets it. Read by the world settings.',
    'Starts as no. Set by the world settings. Nothing reads it.',
  ]);
  const aims = [0, 1].map((i) => (press('the world settings', i), aim.key));
  assert.deepEqual(aims, ['cartridge.json:["world","mount"]', 'cartridge.json:["ancestries","hardy"]']); // prettier-ignore
  assert.deepEqual(opens, ['def:cartridge.json', 'def:cartridge.json']);
});

// Breaks: a search that misses a fact's words, or the name of what sets or reads it; nothing found said as an empty page.
test('Search facts finds one by its words and by what sets or reads it', () => {
  const seek = (v: string) => {
    page()
      .find((n) => label(n) === 'Search facts')
      .props.onChangeText(v);
    return presses().map(label).filter((l) => l.startsWith('Edit ')); // prettier-ignore
  };
  assert.deepEqual(seek('STOLEN'), ['Edit “Something was stolen”']);
  assert.deepEqual(seek('theft'), ['Edit “Something was stolen”'], 'what sets it');
  assert.deepEqual(seek('hall'), ['Edit “The player has met Nell”'], 'what reads it');
  assert.deepEqual(seek('zebra'), []);
  assert.ok(lines().includes('Nothing found.'));
});

// Breaks: a pencil that opens nothing, or another fact's fields; one an area's file holds opened in facts.json, which lacks it; its own key
// at the head of its fields, or no way to take it out; its version, first in the file, before what it means.
test('a fact’s pencil opens its fields, or the file of the area that holds it', async () => {
  const boxes = () => page().filter((n) => n.props?.onChangeText).map(label); // prettier-ignore
  assert.deepEqual(boxes(), ['Search facts']);
  press('Edit “The player has met Nell”');
  assert.deepEqual(boxes().slice(1), ['What it means', 'Version']);
  assert.ok(page().some((n) => n.props?.defaultValue === 'The player has met Nell'));
  assert.ok(!lines().some((l) => KEY.test(l)), 'its own key is not among them');
  press('Remove this fact');
  await settle();
  assert.deepEqual(changes[0]?.ops, [{ path: ['facts', 'f_met'], delete: true }]);
  press('Edit “The mill burned”');
  assert.deepEqual(opens, ['def:areas/mill.json']);
});

// Breaks: a fact opened from another page left somewhere down a long list, shut; so one just made, whose page draws
// before the game has told of it; one shut by hand open again at the next redraw, or still shut when it is asked for anew.
test('a fact asked for by name stands first, open', () => {
  const { story: game } = known;
  known.story = undefined;
  sheets.facts!.body(R('fact', 'f_stolen'));
  known.story = game;
  const all = nodes(sheets.facts!.body(R('fact', 'f_stolen')));
  assert.equal(all.filter((n) => n.type === 'Text').map(words).find((l) => l !== '✎'), 'Something was stolen'); // prettier-ignore
  const open = (of: any[]) => of.some((n) => n.props?.defaultValue === 'Something was stolen');
  const again = () => nodes(sheets.facts!.body(R('fact', 'f_stolen')));
  assert.ok(open(all));
  const stay = all.findLast((n) => n.props?.ref).props.ref; // the page's own, not the open line's
  stay({}); // the page stands
  all.find((n) => label(n) === 'Edit “Something was stolen”').props.onPress({ stopPropagation() {} }); // prettier-ignore
  assert.ok(!open(again()), 'shut by hand');
  stay(null); // and is left
  assert.ok(open(again()), 'asked for again');
  // another fact's page in its place: the old one leaves after the new one is drawn
  sheets.facts!.body(R('fact', 'f_met'));
  (stay(null), stay({}));
  opened.clear();
  sheets.facts!.body(R('fact', 'f_met'));
  assert.equal(opened.size, 0, 'the new one can be shut');
});

// Breaks: a file key drawn where the thing has a name (loka-hcnlh.184.45); an unnamed one drawn as its raw key.
test('Facts, Search and Checks say each thing by its name', async () => {
  const drawn = (all: any[]) => all.flatMap((n) => [words(n), n.props?.accessibilityLabel ?? '']);
  const heard: any = {
    diagnostics: [{ rel: 'npcs/npc_nell.json', path: 'on_talk', words: 'no fact `f_met`' }],
  };
  const pane = () => nodes(checked(heard, api, no, no));
  (pane(), await settle()); // /todo answered
  const find = nodes(sheets.contents!.body('')).find((n) => /^Search/.test(n.props?.accessibilityLabel)); // prettier-ignore
  const found = (v: string) => {
    find.props.onChangeText(v);
    return drawn(nodes(sheets.contents!.body('')));
  };
  const said = { facts: drawn(page()), checks: drawn(pane()), nell: found('nell'), first: found('first') }; // prettier-ignore
  find.props.onChangeText('');
  for (const [where, all] of Object.entries(said)) {
    assert.deepEqual(all.filter((w) => KEY.test(w)), [], where); // prettier-ignore
    if (where !== 'first')
      assert.ok(
        all.some((w) => /Nell/.test(w)),
        where,
      );
  }
  assert.ok(
    said.first.some((w) => /first/.test(w)),
    'the unnamed conversation is found',
  );
  assert.ok(
    said.checks.some((w) => /The player has met Nell/.test(w)),
    'the fact a refusal names',
  );
});

// Breaks: a warning among what is wrong; one thing's refusals apart; a thing in an area's one file said as the file;
// a field said by its key, or a length with the mark meant for its box, `(game seconds)`; a line whose key has no field drawn
// as a link with no words; an afterword line called by its key's number and not its place in the list, or
// one that is no longer there by a number at all; a number the author gave a key taken for such a place (`wheel: line 2.`).
test('Checks says what is wrong, then what is worth a look, then what is still to write', async (t) => {
  const at = (rel: string, path: string, words: string, severity?: string) => ({ rel, path, words, severity }); // prettier-ignore
  const diagnostics = [
    at('npcs/npc_nell.json', 'npcs/npc_nell.on_talk', 'Odd.', 'warning'),
    at('npcs/npc_nell.json', 'npcs/npc_nell.hp', '`hp` is not valid here.'),
    at('quests/q_bread.json', 'quests/q_bread.deadline.after', 'Too long.'),
    at('areas/mill.json', 'areas/mill.facts.f_in_area.meaning', 'Empty.'),
    at('npcs/npc_nell.json', 'npcs/npc_nell.on_talk', 'Second.'),
    { path: 'text', words: 'Broken.' },
    // the compiler's own words of a crossing and a stale map (lib/loka/content/explain.ex)
    { path: 'x', words: '`npcs/npc_nell` belongs to the area `mill`, and only that area and the root may name it. Move npcs/npc_nell to the root folder of its kind, or move this file into areas/mill/. Any file may name a room.' }, // prettier-ignore
    { path: 'x', words: 'layout.json must place every room exactly once, and it does not. Run `bin/loka new layout layout <cartridge dir>` again, then place the new rooms.' }, // prettier-ignore
  ];
  // the first lines taken away and one of the author's own key put after the one that is left
  const canon = () => ({ world: { ending: { afterword: ['ending.afterword.2', 'close.last'] } } });
  give({ canon } as any);
  t.after(() => give(undefined as any));
  const pane = () => nodes(checked({ diagnostics } as any, api, no, no));
  (pane(), await settle());
  assert.deepEqual(lines(pane()), [
    ...['To fix', 'Nell: hit points: this is not valid here.', 'Nell: on talk: Second.'],
    'q bread: time limit › Runs out after: Too long.',
    ...['The mill burned: meaning: Empty.', 'The world: text: Broken.'],
    'The world: x: “Nell” belongs to the area “mill”, and only that area and the root may name it. Any file may name a room.',
    'The world: x: layout must place every room exactly once, and it does not.',
    ...['Worth a look', 'Nell: on talk: Odd.', 'Still to write', 'Nell: short.', 'npc hit: words.'],
    ...['afterword: line 1, words.', 'last: words.', 'wheel: 1.', 'Write all 6, one after another'],
  ]);
});

// Breaks: a field left with words it refuses told of only on its own page, or by its key; Discard keeping them (loka-mgcff.19).
test('Checks lists a field left with what it refused, and Discard drops it', async (t) => {
  t.after(() => drafts.clear());
  drafts.set('npcs/npc_nell.json:["hp"]', '-1').set('npcs/npc_nell.json:["on_talk","+"]', 'x');
  const pane = () => nodes(checked({ diagnostics: [] } as any, api, no, no));
  (pane(), await settle());
  const typed = () => lines(pane()).filter((l) => /not saved|^-1$/.test(l));
  assert.deepEqual(typed(), ['Nell: hit points not saved.', '-1']);
  pane().find((n) => n.props?.onPress && words(n) === 'Discard').props.onPress(); // prettier-ignore
  assert.deepEqual([typed(), drafts.size], [[], 1]);
});

// Breaks (review of #983): the box still being typed in told of as not saved; words of a text no thing here has told of with
// no field (`woke:  not saved.`).
test('Checks lists no box with the cursor, and every row says a field', async (t) => {
  const key = 'npcs/npc_nell.json:["name"]';
  const box = focusing(key, no);
  t.after(() => (box.onBlur(), drafts.clear()));
  const pane = () => nodes(checked({ diagnostics: [] } as any, api, no, no));
  (pane(), await settle());
  const typed = () => lines(pane()).filter((l) => /not saved/.test(l));
  drafts.set('text.json:["world.woke"]', 'x');
  assert.deepEqual(typed(), ['woke: words not saved.']);
  box.onFocus();
  drafts.set(key, 'N');
  assert.deepEqual(typed(), ['woke: words not saved.']);
  box.onBlur();
  assert.deepEqual(typed(), ['woke: words not saved.', 'Nell: name not saved.']);
});

// Breaks: a field drawn beside Checks still showing the words Discard dropped: its box keeps them until it is a new one.
test('Discard gives a field drawn beside it a new box', async (t) => {
  t.after(() => drafts.clear());
  const box = () => still('npcs/npc_nell.json:["hp"]', '5');
  drafts.set('npcs/npc_nell.json:["hp"]', '-1');
  const was = box();
  assert.equal(box(), was, 'the same box until then');
  const pane = () => nodes(checked({ diagnostics: [] } as any, api, no, no));
  (pane(), await settle());
  pane().find((n) => n.props?.onPress && words(n) === 'Discard').props.onPress(); // prettier-ignore
  assert.notEqual(box(), was);
});

// Breaks: two things of one name in Checks that read alike; the room said where nothing clashes, or where it
// does not tell them apart; a thing told of twice taken for two.
test('Checks tells two things of one name apart: by room, else by number', async () => {
  const { story: game } = known;
  const coats = [
    ...[['coat_hall', 'rm_hall'], ['coat_mill', 'rm_mill']], // a room each
    ...[['rope_2', 'rm_hall'], ['rope_1', 'rm_hall']], // the same room, numbered as their pages are
    ...[['hat_1', 'rm_hall'], ['hat_2', '']], // one with no room
    ['cup', 'rm_hall'],
  ] as [string, string][]; // prettier-ignore
  const ref = (key: string) => R('item', key);
  const named: Record<string, string> = { coat: 'an oilskin coat', rope: 'a rope', hat: 'a hat', cup: 'a cup' }; // prettier-ignore
  const twins: any = {
    ...told,
    map: [...told.map, { ...told.map[0], ref: R('room', 'rm_mill'), key: 'rm_mill', title: 'The Mill', file: 'rooms/rm_mill.json' }], // prettier-ignore
    files: { ...files, ...Object.fromEntries(coats.map(([k]) => [ref(k), `items/${k}.json`])) },
    names: { ...told.names, ...Object.fromEntries(coats.map(([k]) => [ref(k), named[k.split('_')[0]!]])) }, // prettier-ignore
    graph: {
      nodes: [
        ...told.graph.nodes,
        { ref: R('room', 'rm_mill'), kind: 'room' },
        ...coats.map(([k]) => ({ ref: ref(k), kind: 'item' })),
      ],
      edges: coats.flatMap(([k, room]) => (room ? [{ from: ref(k), to: R('room', room), path: '.location.room' }] : [])), // prettier-ignore
    },
  };
  const said = (keys: string[]) => {
    const diagnostics = keys.map((k) => ({ rel: `items/${k}.json`, path: `items/${k}.x`, words: 'Bad.' })); // prettier-ignore
    const all = lines(nodes(checked({ diagnostics } as any, api, no, no)));
    return all.filter((l) => l.endsWith('Bad.')).map((l) => l.slice(0, l.indexOf(':')));
  };
  story(async (path) => (path === '/story' ? [200, twins] : api(path)), no, no, no);
  await settle();
  assert.deepEqual(said(coats.map(([k]) => k)), [
    ...['an oilskin coat in The Hall', 'an oilskin coat in The Mill'],
    ...['a rope (2 of 2)', 'a rope (1 of 2)', 'a hat in The Hall', 'a hat', 'a cup'],
  ]);
  assert.deepEqual(said(['coat_hall', 'coat_hall']), ['an oilskin coat', 'an oilskin coat']);
  // the two in different parts of the sheet: a line not taken, and one still to write
  const heard: any = { diagnostics: [], unconfirmed: [{ key: 'item.coat_hall.short' }] };
  const asked = async (path: string): Promise<[number, any]> =>
    path === '/todo' ? [200, [{ file: 'items/coat_mill.json', words: 'x', placeholders: ['short'] }]] : api(path); // prettier-ignore
  const pane = () => lines(nodes(checked(heard, asked, no, no)));
  (pane(), await settle());
  assert.deepEqual(
    pane().filter((l) => /coat/.test(l)),
    ['an oilskin coat in The Hall: short not confirmed.', 'an oilskin coat in The Mill: short.'],
  );
  known.story = game;
});

// Breaks: Facts or Story said to be empty before the world is read; or loading said for ever of a world that will not compile.
test('Facts and Story say they are loading only until the world is read', (t) => {
  const { story: game, said } = known;
  t.after(() => Object.assign(known, { story: game, said }));
  const first = (id: string) => lines(nodes(sheets[id]!.body(''))).join(' ');
  known.story = undefined;
  known.said = [];
  for (const id of ['facts', 'story']) assert.match(first(id), /Loading…/, id);
  known.said = [{ severity: 'error', path: 'text', words: 'Broken.' }] as any;
  assert.match(first('facts'), /No facts yet\./);
  assert.match(first('story'), /No story yet\./);
  Object.assign(known, { story: { ...game, facts: [] }, said: [] });
  assert.match(first('facts'), /No facts yet\./, 'read, and empty');
  assert.match(first('story'), /No parts yet\./, 'read, and empty');
});

// Breaks (final review F12): two facts with no words of their own drawn under one key, so React keeps both at each redraw
// and two facts read as four, then eight.
test('two facts not yet written are two lines, each by its key', async (t) => {
  const facts = ['f_met', 'f_burned'].map((k) => ({ ...fact(k, 'player'), meaning: '~' }));
  await world(t, { facts });
  const rows = [sheets.facts!.body('')]
    .flat(9)
    .filter((n: any) => String(n?.key).includes(':fact/'));
  assert.equal(new Set(rows.map((n: any) => n.key)).size, 2);
  assert.deepEqual(
    lines().filter((l) => l.includes('~')),
    [],
    'said as ~',
  );
});
