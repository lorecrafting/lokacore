// The Checks refusal rows and the strip's last-good line in builder words (loka-hcnlh.126; build.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checks, playsLastGood, standing } from './build/build.ts';

// Breaks (Checks rows only, F8.2, F8.3, F12.1; the label lint is loka-hcnlh.131): a refusal row
// citing a schema file, a `.json` name or a cartridge-qualified ref, or not naming the field at
// fault and the key it holds; the strip's last-good line shown with no refusal. The words are the
// compiler's (explain.ex). Red control: the old join.
test('a refusal row names the file, field and key in builder words, never a schema or json path', () => {
  const rows = checks({
    diagnostics: [
      {
        rel: 'npcs/smith.json',
        path: 'npcs/smith.shop.offers[0].items[1]',
        words: 'This reference names nothing that exists. Create it or fix the spelling.',
        value: 'iron_nail',
      },
      {
        rel: 'npcs/ada.json',
        path: 'npcs/ada.hp',
        words:
          '`hp` must be an object with fields: gain, maximum, minimum, start. The full shape is in schemas/source/defs.schema.json.',
      },
      {
        rel: 'rooms/room_4.json',
        path: 'rooms/room_4.exits.north',
        words:
          "Nothing is called `prologue@0.0.1:room/room_9`. Add it to text.json (or under this file's roles), or change the name.",
      },
    ],
  });
  assert.deepEqual(
    rows.map((r) => r.label),
    [
      'npcs/smith: shop › offers › 1 › items › 2 `iron_nail`: This reference names nothing that exists. Create it or fix the spelling.',
      'npcs/ada: hp: `hp` must be an object with fields: gain, maximum, minimum, start.',
      "rooms/room_4: exits › north: Nothing is called `room/room_9`. Add it to text (or under this file's roles), or change the name.",
    ],
  );
  assert.equal(rows[0]!.file, 'npcs/smith.json', 'the row still goes to its file');
  assert.deepEqual(rows[0]!.at, ['shop', 'offers', 0, 'items', 1], 'and to the field at fault');
  const whole = checks({ diagnostics: [{ rel: 'npcs/ada.json', path: 'npcs/ada' }] });
  assert.equal(whole[0]!.at, undefined, 'the whole file: no field to aim at');
  assert.equal(
    checks({ diagnostics: [{ path: 'items.nail', words: 'No.' }] })[0]!.label,
    'world: items.nail: No.',
  );
  assert.equal(standing({ diagnostics: [{}] }), true);
  assert.equal(standing({ diagnostics: [{ severity: 'warning' }] }), false); // a warning compiles
  assert.equal(standing({ diagnostics: [] }), false);
  assert.equal(standing({}), false);
  assert.equal(playsLastGood({ diagnostics: [{}], kept: true }), true);
  assert.equal(playsLastGood({ diagnostics: [{}] }), false); // no good build yet: nothing to keep
});

// Breaks (review S2): the outline outliving its refusal, as after an Undo (it ended only on a write of
// that exact field), or ending while a row still refuses the field. Red control: `reheard` as `unrefuse`.
test('a heard compile keeps the outline while a row refuses its field, and ends it after', async () => {
  await import('../book/__tests__/combat-book.test.ts'); // registers the .tsx loader
  const { reheard } = await import('./build/checks.tsx');
  const { aim, aimAt } = await import('./build/formwrite.ts');
  const refused = { diagnostics: [{ rel: 'items/cup.json', path: 'items/cup.mass_grams' }] };
  const cup = 'items/cup.json:["mass_grams"]';
  aimAt('items/cup.json', ['mass_grams']);
  reheard({ diagnostics: [] });
  assert.equal(aim.key, cup, 'not scrolled to yet (a new shop, drawn after the reload): kept');
  aim.due = false; // the sheet drew it
  reheard(refused);
  assert.equal(aim.key, cup, 'still refused: still outlined');
  reheard({ diagnostics: [{ rel: 'items/cup.json', path: 'items/cup.name' }] });
  assert.equal(aim.key, '', 'the refusal gone (an Undo): no outline');
});

// Breaks: a report's finding said by a key, said with nothing to mend, or its name opening the wrong page or field
// (one in an area's one file is under its kind and key there), or a line quoted with its link marks.
test('what the reports find to mend is a sentence each, its names the way to the line', async () => {
  const { nodes } = await import('../book/__tests__/combat-book.test.ts');
  const { checked, mends } = await import('./build/checks.tsx');
  const { aim } = await import('./build/formwrite.ts');
  const { known } = await import('./build/known.ts');
  const called = { 'room/attic': 'Attic', 'room/cellar': 'Cellar', 'room/loft': 'Loft', 'service/tomb': 'Tomb', 'npc/pell': 'Pell', 'item/rope': 'a rope', 'reaction/close': 'Close the book', 'resource/oboli': 'oboli' }; // prettier-ignore
  const from = (ref: string) => (/tomb/.test(ref) ? 'areas/town.json' : `areas/town/${ref}.json`);
  const refs = Object.entries(called).map(([k, name]) => [`w@1:${k}`, k, name] as const);
  known.story = {
    map: [],
    names: Object.fromEntries(refs.map(([ref, , name]) => [ref, name])),
    homes: Object.fromEntries(refs.map(([ref, k]) => [ref, { from: from(k) }])),
  } as never;
  const opens: string[] = [];
  known.open = (id) => void opens.push(id);
  type Drawn = { props?: any; key?: string };
  const said = (mend: object): [string[], Drawn[]] => {
    Object.assign(known.story!, { mend });
    const none = () => {};
    const all: Drawn[] = nodes(checked({ text: {}, said: [] }, async () => [200, []], none, none));
    const words = (c: any): string =>
      Array.isArray(c) ? c.map(words).join('') : (c?.props ? words(c.props.children) : (c ?? '')); // prettier-ignore
    const lines = all.filter((n) => n.key === 'said' || n.props?.children === 'Nothing to check.');
    return [lines.map(words), all.filter((n) => n.props?.accessibilityRole === 'link')];
  };
  const none = { rooms: [], dear: [], ungiven: [], loss: [], endless: [], unended: [], unsaid: [] };
  assert.deepEqual(said(none)[0], ['Nothing to check.']);
  const [lines, links] = said({
    rooms: ['w@1:room/attic', 'w@1:room/cellar', 'w@1:room/loft'],
    dear: [{ at: 'w@1:service/tomb', path: ['price'] }],
    ungiven: ['w@1:resource/oboli'],
    loss: [{ at: 'w@1:npc/pell', path: ['shop', 'offers', 0, 'sell'], of: 'w@1:item/rope' }],
    endless: ['world.ending'],
    unended: ['w@1:reaction/close'],
    unsaid: ['An old line [that nobody](https://a.test) in the world says now.'], // the test's text is its key
  });
  assert.deepEqual(lines, [
    'The player cannot reach Attic, Cellar or Loft.',
    'The player can never hold enough to pay for Tomb.',
    'Some things cost oboli, and nothing gives the player any.',
    'The player makes money by selling a rope back to Pell.',
    'Nothing ends the story: no rule leads to the ending.',
    'The ending cannot be reached: the player never gets to what sets off Close the book.',
    'Nothing says “An old line that nobody in the world…”.',
  ]);
  // Breaks: Checks counting none of them, or them beside a refusal, which alone it then tells
  assert.equal(mends({}), 9);
  assert.equal(mends({ diagnostics: [{ words: 'no link', severity: 'warning' }] }), 9);
  assert.equal(mends({ diagnostics: [{ words: 'no such room' }] }), 0);
  const aimed = links.map((l) => (l.props.onPress(), aim.key));
  assert.deepEqual(opens, [
    'def:areas/town.json',
    'def:areas/town/npc/pell.json',
    'def:cartridge.json',
    'def:text.json',
  ]);
  assert.deepEqual(aimed, [
    'areas/town.json:["services","tomb","price"]',
    'areas/town/npc/pell.json:["shop","offers",0,"sell"]',
    'cartridge.json:["world","ending"]',
    'text.json:["An old line [that nobody](https://a.test) in the world says now."]',
  ]);
});

// Breaks (loka-mgcff.30, walk A3): a refused door called by its key, or its name starting the code editor (POST /open) where
// Build has a page for it; a file Build has no page for opened there by a press that does not say so, or refused in silence.
test('a refused thing is named as Build names it and opens its page; a file with no page says where it opens', async () => {
  const { nodes } = await import('../book/__tests__/combat-book.test.ts');
  const { checked } = await import('./build/checks.tsx');
  const { known } = await import('./build/known.ts');
  const files = { 'w@1:room/lane': 'rooms/lane.json', 'w@1:room/shed': 'rooms/shed.json', 'w@1:barrier/barrier_1': 'barriers/barrier_1.json' }; // prettier-ignore
  known.files = files;
  known.nodes = Object.keys(files).map((ref) => ({ kind: ref.split(/[:/]/)[1], ref })) as never;
  known.rooms = [
    { key: 'lane', ref: 'w@1:room/lane', title: 'Ash Lane', exits: [{ direction: 'north', to: 'shed', barrier: 'barrier_1' }] }, // prettier-ignore
    { key: 'shed', ref: 'w@1:room/shed', title: 'The Shed', exits: [{ direction: 'south', to: 'lane', barrier: 'barrier_1' }] }, // prettier-ignore
  ] as never;
  known.story = {
    map: [],
    names: { 'w@1:room/lane': 'Ash Lane', 'w@1:room/shed': 'The Shed' },
    homes: Object.fromEntries(Object.entries(files).map(([ref, from]) => [ref, { from }])),
  } as never;
  const opens: string[] = [];
  known.open = (id) => void opens.push(id);
  const sent: unknown[] = [];
  const fetched = globalThis.fetch;
  globalThis.fetch = (async (url: string, init: { body: string }) => {
    sent.push([String(url).split('/').at(-1), JSON.parse(init.body)]);
    return { status: 500, json: async () => 'no editor', headers: new Map() };
  }) as never;
  const words = (c: any): string =>
    Array.isArray(c) ? c.map(words).join('') : c?.props ? words(c.props.children) : (c || '') + '';
  const draw = (diagnostics: object[]) => {
    const heard = { text: {}, said: [], diagnostics };
    const all: any[] = nodes(checked(heard as never, async () => [200, []], () => {}, () => {})); // prettier-ignore
    return {
      line: words(all.find((n) => n.key === 'said')),
      press: (named: string) =>
        all.find((n) => n.props?.onPress && words(n) === named)!.props.onPress(),
      all: () => words(nodes(checked(heard as never, async () => [200, []], () => {}, () => {})).filter((n: any) => n.key === 'refusal')), // prettier-ignore
    };
  };
  try {
    const why = 'The key to this barrier is out of reach.';
    const door = draw([{ rel: 'barriers/barrier_1.json', path: 'barriers/barrier_1', words: why }]);
    assert.match(door.line, /^the door from Ash Lane to The Shed: /i);
    door.press(door.line.split(': ')[0]!);
    assert.deepEqual(opens, ['def:barriers/barrier_1.json']);
    assert.deepEqual(sent, [], 'no editor');
    const torn = draw([{ rel: 'rooms/lane.json', path: '', code: 'INVALID_JSON', words: 'Torn.' }]);
    assert.equal(torn.line, 'Ash Lane: Torn.');
    torn.press('Open the file in the code editor');
    await new Promise((done) => setTimeout(done));
    assert.deepEqual(sent, [['open', { file: 'rooms/lane.json' }]]);
    assert.equal(opens.length, 1, 'no page');
    assert.equal(torn.all(), 'Not opened: no editor');
    // the map's layout has no page either, whatever is wrong in it
    const map = draw([{ rel: 'layout.json', path: 'layout.rooms.lane', words: 'No such room.' }]);
    map.press('Open the file in the code editor');
    await new Promise((done) => setTimeout(done));
    assert.deepEqual(sent.at(-1), ['open', { file: 'layout.json' }]);
  } finally {
    globalThis.fetch = fetched;
  }
});

// Breaks (loka-y2fui): a quest no one can finish left unsaid, said after lesser things or in the linter's words, its names
// leading nowhere; a finding of a kind Build does not know dropped; one kept once it is mended;
// or one counted as refused, or beside a refusal.
test('what the check of a good compile finds is a sentence each under Worth a look, gone once mended', async () => {
  const { nodes } = await import('../book/__tests__/combat-book.test.ts');
  const { checked, mends } = await import('./build/checks.tsx');
  const { badge } = await import('./build/build.ts');
  const { give } = await import('./build/given.ts');
  const { known } = await import('./build/known.ts');
  const called = { 'item/rope': 'a rope', 'quest/bell': 'The Bell', 'npc/ysa': 'Ysa', 'dialogue/ysa_hand_in': 'Ysa takes it', 'dialogue/hal_more': 'Hal goes on', 'resource/mv': 'moves', 'room/hall': 'The Hall', 'reaction/toll': 'when the bell tolls' }; // prettier-ignore
  const refs = Object.keys(called).map((k) => `w@1:${k}`);
  known.nodes = refs.map((ref) => ({ kind: ref.split(/[:/]/)[1], ref })) as never;
  known.files = Object.fromEntries(refs.map((r) => [r, `${r.slice(4).replace('/', 's/')}.json`]));
  known.rooms = [];
  known.story = {
    map: [],
    names: Object.fromEntries(Object.entries(called).map(([k, name]) => [`w@1:${k}`, name])),
  } as never;
  const label = 'dialogue.ysa_hand_in.give';
  const canon = { dialogues: { 'w@1:dialogue/ysa_hand_in': { choices: { give: { label }, pay: { label: 'new' } } }, 'w@1:dialogue/hal_more': {} } }; // prettier-ignore
  give({ canon: () => canon, game: { text: (k: string) => (k === label ? 'Here it is' : k === 'new' ? '~' : k) } } as never); // prettier-ignore
  const opens: string[] = [];
  known.open = (id) => void opens.push(id);
  const words = (c: any): string =>
    Array.isArray(c) ? c.map(words).join('') : c?.props ? words(c.props.children) : (c || '') + '';
  const draw = (lint?: string[]) => {
    const heard = { text: {}, said: [], ...(lint && { lint }) };
    const all: any[] = nodes(checked(heard as never, async () => [200, []], () => {}, () => {})); // prettier-ignore
    const lines = all.filter((n) => n.key === 'said' || n.props?.children === 'Nothing to check.');
    const links = all.filter((n) => n.props?.accessibilityRole === 'link');
    return { heard, all: words(all), lines: lines.map(words), links };
  };
  const lint = [
    'cartridge.json: world.bands have no normal band below 100%',
    'resources.json: mv bands have no normal band below 100%',
    'rooms/hall.json: a wholly new kind of trouble',
    'areas/fen/scenes/hal.scene (hal_more): every choice is gated; add one with no policy and no availability',
    'rooms/hall.json details.iron_door: variants[2] is shadowed by variants[0]',
    'dialogues/ysa_hand_in.json: ysa\'s capacity is 1, and the player can give them other things first, so choice give could never be picked; take "capacity" out of npcs/ysa.json',
    'items/rope.json: the player can give this away, and then quest bell can never finish; add "give_allowed": false (a hand_over still works)',
  ];
  const { heard, all, lines, links } = draw(lint);
  assert.match(all, /^Worth a look/);
  assert.deepEqual(lines, [
    'a rope: the player can give it away, and then The Bell can never be finished. Turn on “Cannot be given away”.',
    'Ysa: the player can give them other things first, and they hold 1 at most, so “Here it is” could never be picked. Empty “Most items they hold”.',
    'Hal goes on: every answer has an “Only if”, so the player may have none to give. Leave one without.',
    'The Hall, “iron door”: number 3 of its other descriptions is never used, as number 1 always fits before it.',
    'World settings: less than full already shows as a warning. Give it a normal band that starts below 100%.',
    'moves: less than full already shows as a warning. Give it a normal band that starts below 100%.',
    'The Hall: a wholly new kind of trouble.',
  ]);
  links.slice(0, 2).forEach((l) => l.props.onPress());
  assert.deepEqual(opens, ['item:rope', 'quest:bell']);
  // Breaks: a line's row that opens the code editor though its thing has a page, or nothing where it has none; an answer
  // not written yet shown as its mark; a rule told of by no name, or not the way to it; a yes/no fact by the source's word; a page's missing title sent to
  // the other kind's field; a label told of the other fault
  const { findings, findingSaid } = await import('./build/lintsaid.ts');
  const say = (one: string) =>
    findingSaid(findings({ lint: [one] })[0]!, (key) => () => void opens.push(key));
  const ways = (one: string) => say(one).filter((p): p is any => typeof p !== 'string');
  const opened = (key: string) => {
    ways(`text.json: label ${key} ends in a period; drop it`)[0].leads();
    return opens.at(-1);
  };
  assert.equal(opened('quest.bell.accept'), 'quest:bell');
  assert.equal(opened('combat.npc_hit'), 'combat.npc_hit');
  const line = (one: string) => say(one).map((p) => (typeof p === 'string' ? p : p.text)).join(''); // prettier-ignore
  assert.match(line(`text.json: label ${label} ends in a period; drop it`), /full stop\.$/);
  assert.match(line(`text.json: label ${label} is not lowercase`), /no capital\.$/);
  assert.match(
    line(
      "dialogues/ysa_hand_in.json: ysa's capacity is 1, and so on, so choice pay could never be picked",
    ),
    / so “pay” could never be picked/,
  );
  assert.equal(
    line('reactions/toll.json: fact_compare lit tests true; nothing writes that value'),
    'when the bell tolls: it looks for lit at yes, which the game never reaches.',
  );
  const readable = line('rooms/hall.json: readable details.slate has no title');
  assert.match(readable, /Fill in “Title” under “Can be read”\.$/);
  const aimed =
    'rooms/hall.json: details.slate is a scripted action target (rake) and has no title';
  assert.match(line(aimed), /Fill in “Title of its page”\.$/);
  assert.equal(
    ways('reactions/toll.json: fact_changed cycle, no when to break it: toll, x').length,
    2,
  );
  assert.equal(mends(heard), 7);
  assert.match(badge(heard as never, undefined, 0, mends(heard)), /^Checks · 7 to look at$/);
  assert.equal(mends({ ...heard, diagnostics: [{ words: 'no such room' }] }), 0);
  assert.deepEqual(draw().lines, ['Nothing to check.'], 'mended, or the compile failed');
  // Breaks: a check that did not run passed over, or hiding what else there is
  Object.assign(known.story!, { mend: { rooms: ['w@1:room/hall'], dear: [], ungiven: [], loss: [], endless: [], unended: [], unsaid: [] } }); // prettier-ignore
  assert.deepEqual(draw(['lint failed (exit 1)']).lines, [
    'The world could not be looked over for warnings this time.',
    'The player cannot reach The Hall.',
  ]);
});
