// An item's own page (author/build/item.tsx, parts.ts, captions.ts): a line for each thing it is, Add… for what it
// is not, and every field it can have in one of them, in plain words.
import assert from 'node:assert/strict';
import { globSync, readFileSync } from 'node:fs';
import { beforeEach, test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts';

const kept = new Map<string, string>();
Object.assign(globalThis, {
  addEventListener() {},
  localStorage: { getItem: () => null, setItem() {} },
  sessionStorage: {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
  },
  fetch: async () => new Response('{}'), // the Hold
});
const { known } = await import('./build/known.ts');
const { give } = await import('./build/given.ts');
const { wire } = await import('./build/roomedit.tsx');
const { holding, isSaved, opened, wrote } = await import('./build/formwrite.ts');
const { sheets } = await import('./build/sheet.tsx');
const { pageOf } = await import('./build/thing.tsx');
const { ownCaption } = await import('./build/captions.ts');
const often = (n: number) => ({ 1: 'once', 2: 'twice' })[n] ?? `${n} times`;
const { itemSaid, weighs } = await import('./build/itemsaid.ts');
const { ALWAYS, itemPart, partsOf, STARTS } = await import('./build/parts.ts');
await import('./build/generic.tsx'); // the import cycle's root

const defs = JSON.parse(
  readFileSync(new URL('../../../schemas/source/defs.schema.json', import.meta.url), 'utf8'),
).$defs;
const caps = ['containment', 'food', 'resource', 'combat', 'light', 'liquid', 'position', 'readable', 'equipment', 'policy', 'skill', 'attribute']; // prettier-ignore
const PIE = 'w@1:item/pie';
const FILE = 'items/pie.json';
const NAMED = {
  ...{ name: 'item.pie.short', description: 'item.pie.description', keywords: ['pie'] },
  ...{ room_line: { prose: 'A pie cools here.' }, location: { in: 'room', room: 'hall' } },
};
let source: Record<string, unknown>;
let look: string; // its description's words
let made: string[]; // what else the world holds
let pools: object; // its resources.json's
let edges: object[]; // who names what in it
let writes: { path: unknown[]; value?: unknown }[][] = [];
let others: Record<string, object>; // what other files hold
const settle = () => new Promise((r) => setTimeout(r, 5));
const api = async (path: string, sent?: any): Promise<[number, any]> => {
  if (sent) return (writes.push(sent.ops), [200, { id: writes.length }]);
  const dir = /^\/schema\/(\w+)$/.exec(path)?.[1];
  if (dir) return [200, { $defs: defs, $ref: `#/$defs/source.${dir}` }];
  if (path.startsWith('/users')) return [200, []];
  const file = decodeURIComponent(/file=(.*)$/.exec(path)?.[1] ?? '');
  const cart = {
    requires: { capabilities: Object.fromEntries(caps.map((c) => [c, 1])) },
    world: { combat: { narration: { block: 'x' }, player_attack: { chance: 60, damage_min: 3, damage_max: 3, skill: 'fists' } } }, // prettier-ignore
  };
  const doc =
    file === FILE
      ? source
      : file === 'cartridge.json'
        ? cart
        : file === 'resources.json'
          ? { resources: pools }
          : file === 'text.json'
            ? { 'item.pie.short': 'a pie', 'item.pie.description': look }
            : (others[file] ?? {});
  const kind = file === FILE ? 'items' : file.replace('.json', '');
  return [200, { bytes: JSON.stringify(doc), sha256: 'S', kind }];
};
beforeEach(() => {
  writes = [];
  kept.clear();
  opened.clear();
  source = structuredClone(NAMED);
  look = 'A crust gone gold.';
  made = [];
  holding.length = 0;
  [pools, edges, others] = [{}, [], {}];
});
/** The pie's page, `more` written in it and compiled. */
async function page(more: object = {}, compiled: object = more) {
  source = { ...source, ...more };
  opened.add(`${FILE} rest`); // Everything else, where the parts stand
  const def = { keywords: ['pie'], location: { in: 'room' }, ...compiled };
  const game = { text: (k: string) => k, view: () => ({ view: { entities: [] } }) };
  give({ canon: () => ({ items: { [PIE]: def } }), here: () => 'hall', game } as never);
  wire(
    api,
    () => {},
    () => {},
  );
  Object.assign(known, {
    ...{
      api,
      redraw() {},
      open() {},
      here: () => 'hall',
      rooms: [],
      bad: [],
      files: { [PIE]: FILE },
    },
    nodes: [
      { kind: 'item', ref: PIE },
      ...made.map((ref) => ({ kind: /:(\w+)/.exec(ref)![1]!, ref })),
    ],
    story: { names: { [PIE]: 'a pie' }, homes: {}, graph: { nodes: [], edges } },
  });
  const draw = () => sheets.item!.body('pie');
  for (let i = 0; i < 4; i++) (draw(), await settle());
  const buttons = () => nodes(draw()).filter((n) => /button|link/.test(n.props?.accessibilityRole));
  // what a part's row reads as: its whole line, though its value alone is pressed; a value's box holds the stop after it
  const called = (n: any): string => {
    const [line, value] = [n.props.accessibilityLabel, words(n)];
    return line && (line.endsWith(`: ${value}`) || value.includes(line)) ? line : value;
  };
  return {
    labels: () => buttons().map(called),
    said: () => words(draw()),
    fields: () => nodes(draw()).filter((n) => n.props?.onBlur),
    type: async (text: string) => {
      const [f] = nodes(draw()).filter((n) => n.props?.onBlur);
      f.props.onChangeText(text);
      f.props.onBlur();
      await settle();
    },
    press: async (label: string, i = 0) => {
      const b = buttons().filter((n) => called(n) === label)[i];
      assert.ok(b, `${label} in ${buttons().map(called).join(' | ')}`);
      b.props.onPress({ stopPropagation() {} });
      await settle();
    },
  };
}

// Breaks: a field of an item with no place on its page (the slice's own end), in two of them, or with no plain name.
test('every field an item can have has a place on the page and a name', () => {
  const placed = [...STARTS.map(([p]) => p), ...ALWAYS].flatMap((p, i, all) =>
    all.indexOf(p) === i ? itemPart(p)! : [],
  );
  const own = ['name', 'description', 'location']; // over the parts
  const all = Object.keys(defs['source.ItemDefinition'].properties);
  assert.deepEqual([...placed, ...own].sort(), all.sort());
  assert.deepEqual(placed.filter((k) => !ownCaption('items', [k])), []); // prettier-ignore
  // and every field inside one, but those a condition, a shop, a map of rooms or a step draws in its own words
  const inside = (node: any, path: string[], seen: string[]): string[] => {
    const name = node?.$ref?.split('/').at(-1);
    if (name && (seen.includes(name) || /Policy|TextKey|Step/.test(name))) return [];
    if (node?.properties?.cartridge_id) return []; // a reference is picked by name
    if (name) return inside(defs[name], path, [...seen, name]);
    const [parts, fields] = [[node?.items, ...(node?.oneOf ?? node?.anyOf ?? [])], node?.properties ?? {}]; // prettier-ignore
    return [
      ...parts.filter(Boolean).flatMap((p: any) => inside(p, path, seen)),
      ...Object.keys(fields).flatMap((k) => [[...path, k].join('.'), ...inside(fields[k], [...path, k], seen)]), // prettier-ignore
    ];
  };
  const deep = placed.flatMap((k) => inside(defs['source.ItemDefinition'].properties[k], [k], []));
  assert.deepEqual([...new Set(deep)].filter((k) => !ownCaption('items', k.split('.'))), []); // prettier-ignore
});

// Breaks: a line not saying the one thing worth knowing at a glance, or saying it wrongly: a new weapon, that has no chance to hit.
test('each line says what the item is, and how much', () => {
  const lines = (d: object) => partsOf('item', d as never).map((p) => p.line);
  assert.deepEqual(lines({}), ['Other text: none', 'Weight and tags: none']);
  assert.deepEqual(
    lines({
      ...{ slot: 'wield', weapon: { attack: { damage_min: 1, damage_max: 3, chance: 50 } } },
      ...{ fuel: { kind: 'supply' }, container: true, capacity: 1 },
      ...{ mass_grams: 0, tags: ['hot'], name_variants: [{}, {}] },
    }),
    ['Equipment: held to fight', 'Weapon: 1 to 3 damage', 'Light: refills one', 'Container: 1 item at most', 'Other text: 2', 'Weight and tags: nothing, 1 tag'], // prettier-ignore
  );
  const fresh = lines({ weapon: { attack: { chance: 0, damage_min: 1, damage_max: 1 } } });
  assert.ok(fresh.includes('Weapon: 1 damage, hit chance 0%'), fresh.join());
});

// Breaks (loka-mgcff.2): a value said that a press does not open at its own field, or two open at once; what the item's
// parent gives it, or an item's plain page, offered to be changed; the rest standing open before it is asked for, or
// (loka-mgcff.26) no way to it till a pencil is pressed.
test('an item reads as what it is; the pencil makes each value one to change, one at a time', async () => {
  made = ['w@1:skill/swords'];
  const attack = { chance: 60, damage_min: 1, damage_max: 2 };
  const p = await page({ slot: 'wield', mass_grams: 600, weapon: { skill: 'swords', attack } });
  opened.clear();
  const said = 'It hits 60% of the time and does 1 to 2 damage. It uses the swords skill. The player fights with it. It weighs 600 g. It starts in hall.'; // prettier-ignore
  assert.ok(p.said().includes(said), p.said());
  const resting = ['✎', '✎', 'hall', '＋ Add to it', 'Everything else'];
  assert.deepEqual(p.labels(), resting, 'the room is a way to its page');
  await p.press('✎', 1);
  assert.deepEqual(p.labels().slice(2, 9), ['60', '1', '2', 'swords', 'fights with it', '600 g', 'hall']); // prettier-ignore
  await p.press('60');
  await p.type('75');
  assert.deepEqual(writes, [[{ path: ['weapon', 'attack', 'chance'], value: 75 }]]);
  await p.press('600 g');
  assert.equal(p.fields().length, 1, 'one tray');
  await p.type('700');
  assert.deepEqual(writes.at(-1), [{ path: ['mass_grams'], value: 700 }]);
  await p.press('✎', 1);
  assert.equal(p.fields().length, 0);
  assert.deepEqual(p.labels(), resting, 'at rest again');
  source = structuredClone(NAMED);
  const child = await page({ extends: 'box', capacity: 5 }, { container: true, capacity: 3, mass_grams: 40 }); // prettier-ignore
  opened.clear();
  await child.press('✎', 1);
  assert.ok(child.said().includes('5 at most. It weighs 40 g.'), child.said());
  assert.ok(
    child.labels().includes('5') && !child.labels().includes('40 g'),
    child.labels().join(),
  );
  await child.press('＋ Add to it');
  assert.deepEqual(child.labels().slice(-3), ['＋ Add to it', 'Everything else', 'Add rule'], 'all it may take here'); // prettier-ignore
  const pens = (on: 'room' | 'its own') =>
    nodes(pageOf('item', 'pie', on)).filter((n) => n.props?.accessibilityLabel === 'Edit the words'); // prettier-ignore
  assert.deepEqual(
    [pens('room').length, pens('its own').length],
    [1, 0],
    "the game's page says its words",
  );
  assert.ok(child.said().includes('A crust gone gold.'));
  // a parent's half: said, and only what the file writes is to change; a part half written opens where it is written
  source = structuredClone(NAMED);
  delete source.description;
  const part = await page({ extends: 'sword', weapon: { attack: { chance: 75 } } }, { description: 'item.sword', weapon: { skill: 'swords', attack } }); // prettier-ignore
  opened.clear();
  assert.ok(part.said().includes('item.sword'), "its parent's words");
  await part.press('✎', 1);
  assert.ok(
    part.said().includes('hits 75% of the time and does 1 to 2 damage. It uses the swords skill.'),
  );
  assert.deepEqual(part.labels().slice(2, 3), ['75']);
  assert.ok(!part.labels().includes('2') && !part.labels().includes('swords'));
  source = structuredClone(NAMED);
  const half = await page({ weapon: { attack: { chance: 75 } } });
  opened.clear();
  await half.press('✎', 1);
  await half.press('…');
  assert.ok(half.fields().length, 'its attack, to fill in');
  source = structuredClone(NAMED);
  const can = await page({ vessel: { capacity: 4, unit_label: 'item.pie.short' } });
  assert.ok(can.said().includes('It holds up to 4 a pie of liquid.'), can.said());
  look = '~';
  const blank = await page();
  assert.equal(blank.fields().length, 2, 'unwritten words stand to be written');
});

// Breaks: a spawned item said to be placed nowhere, or a pencil on it that marks nothing.
test('a spawned item says no place, and with nothing its own has no pencil', async () => {
  const p = await page({ spawn_template: true, mass_grams: 40 });
  opened.clear();
  assert.ok(p.said().includes('It weighs 40 g.') && !/It (starts|is not placed)/.test(p.said()));
  source = { extends: 'box' };
  const child = await page({}, { spawn_template: true, mass_grams: 40 });
  opened.clear();
  assert.ok(child.said().includes('It weighs 40 g.'));
  assert.ok(!child.labels().includes('✎'), child.labels().join());
});

// Breaks: every item of the sample world not said whole: a value missing or a key shown as an object (`…`, `[object`); or a
// number that a press opens at another's field.
test('every item of the sample world is said', () => {
  const root = new URL('../../../cartridges/toolbox_showcase/', import.meta.url);
  const files = globSync('**/items/*.json', { cwd: root });
  assert.ok(files.length > 100);
  const said = files.map((f) => {
    const d = JSON.parse(readFileSync(new URL(f, root), 'utf8'));
    const all = itemSaid(d, (_, v) => String((v as any)?.key ?? v)).flatMap((s) => s.said);
    for (const x of all) {
      const at = typeof x === 'string' ? undefined : x.path.reduce((v, k) => v[k], d);
      const own =
        { mass_grams: weighs(at), attacks: often(at) }[String(x.path?.at(-1))] ?? String(at);
      // a light's fuel is said as the time it burns
      if (typeof at === 'number' && !(d.fuel?.rate && x.path[0] === 'fuel')) assert.equal(x.text, own, f); // prettier-ignore
    }
    return [f, all.map((x) => (typeof x === 'string' ? x : x.text)).join('')];
  });
  assert.deepEqual(said.filter(([, s]) => !s || /…|undefined|\[object/.test(s)), []); // prettier-ignore
});

// Breaks: how long a light burns said as what it holds, whatever it burns in a second; or by an hour of 3600 in a world whose hour
// is another (review of #978).
test('a light says how long it burns, by its rate and the world’s own hour', async () => {
  const fuel = { kind: 'light', unit: 'oil', capacity: 36000, initial: 9000, rate: 2 };
  const said = (hour?: number) =>
    itemSaid({ fuel }, (_, v) => String(v), hour).flatMap((s) => s.said.map((x) => (typeof x === 'string' ? x : x.text))).join(''); // prettier-ignore
  assert.equal(said(), 'It burns for 5 hours when full, and starts with enough for 1.3 hours.');
  assert.equal(
    said(9000),
    'It burns for 2 hours when full, and starts with enough for 30 minutes.',
  );
  const p = await page({ fuel });
  const items = { [PIE]: { keywords: ['pie'], location: { in: 'room' }, fuel } };
  const game = { text: (k: string) => k, view: () => ({ view: { entities: [] } }) };
  give({ canon: () => ({ items, calendar: { units_per_hour: 9000 } }), here: () => 'hall', game } as never); // prettier-ignore
  assert.ok(p.said().includes('It burns for 2 hours when full'), p.said());
});

// Breaks: a key that does not say what it opens, or the door's name no way to its page; one with no name read as its key;
// or, with nothing else its own (a spawned one, its words its parent's), a pencil that opens nothing, or none for a value of its own.
test('a key names the doors and the lid it is the key of, each a way there', async () => {
  const key = { key_item: { key: 'pie', kind: 'item' } };
  const [oak, gate, lid] = ['oak_door', 'barrier_1', 'chest_lid'].map((k) => `w@1:barrier/${k}`);
  const barriers = { [oak!]: key, [gate!]: key, [lid!]: key, 'w@1:barrier/other': { key_item: { key: 'cake' } } }; // prettier-ignore
  const items = { [PIE]: { spawn_template: true }, 'w@1:item/chest': { barrier: { key: 'chest_lid' } } }; // prettier-ignore
  source = { extends: 'box' };
  const p = await page();
  const game = { text: (k: string) => k, view: () => ({ view: { entities: [] } }) };
  give({ canon: () => ({ barriers, items }), here: () => 'hall', game } as never);
  Object.assign(known.files, { [oak!]: 'barriers/oak_door.json' });
  known.story!.names![oak!] = 'the oak door';
  assert.match(p.said(), /It is the key of the oak door, a door and a lid\./);
  assert.ok(!p.labels().includes('✎'), p.labels().join());
  let went = '';
  known.open = (id) => void (went = id);
  await p.press('the oak door');
  assert.equal(went, 'def:barriers/oak_door.json');
  assert.ok((await page({ mass_grams: 50, spawn_template: true })).labels().includes('✎')); // its own
});

// Breaks: Add to it offering what the item is already, or a field that goes only with another; a pick not written, or not
// opening its part.
test('Add to it names what the item is not yet; a pick makes it so and opens there', async () => {
  made = ['w@1:status/rested'];
  const p = await page({ readable: { label: 'x', text: 'y' } });
  assert.ok(!p.labels().includes('Food'));
  await p.press('＋ Add to it');
  for (const is of ['Food', 'Container', 'Equipment', 'Cannot be given away'])
    assert.ok(p.labels().includes(is), is);
  assert.ok(!p.labels().includes('Readable'), 'not offered again');
  const weapon = p.labels().filter((l) => l.startsWith('Weapon'));
  assert.equal(weapon.length, 1);
  assert.match(weapon[0]!, /add Equipment first/);
  await p.press('Container');
  assert.deepEqual(writes, [[{ path: ['container'], value: true }]]);
  assert.equal(kept.get('loka-build-part'), 'item:pie:Container');
  assert.ok(!p.labels().includes('Food'), 'the list is shut again');
});

// Breaks: a part whose first field the author must choose (no least value) opening on nothing, or offering what needs it.
test('one the author must choose opens to be chosen, and what goes with it waits', async () => {
  const p = await page();
  await p.press('＋ Add to it');
  await p.press('Equipment');
  assert.deepEqual(writes, []);
  assert.match(p.said(), /Worn on/);
  assert.ok(!p.labels().includes('＋ Add worn on'), 'not offered while it waits');
  assert.ok(!p.labels().some((l) => /bonuses|block chance|words for wearing/.test(l)), p.said());
});

// Breaks: a list's Add said as the schema's word (`Add apply`).
test('what a food applies is added as a status, what equipment changes as a bonus', async () => {
  let p = await page({ edible: { applies: [] } });
  await p.press('Food: statuses it gives');
  assert.ok(p.labels().includes('Add status'), p.labels().join('|'));
  p = await page({ edible: undefined, name_variants: [] });
  await p.press('Other text: 2');
  assert.ok(p.labels().includes('Add other name'), p.labels().join('|'));
  p = await page({
    name_variants: undefined,
    slot: 'head',
    affects: [{ attribute: 'str', modifier: 1 }],
  });
  await p.press('Equipment: head');
  assert.ok(p.labels().includes('Add bonus'), p.labels().join('|'));
});

// Breaks: a part of an item with no way to the rest of its fields, or offering one before what it goes with.
test('an open part offers the rest of its fields', async () => {
  let p = await page({ slot: 'head' });
  await p.press('Equipment: head');
  const offered = () => p.labels().filter((l) => /^＋ Add (?!to it)/.test(l));
  assert.deepEqual(offered(), ['＋ Add words for wearing it', '＋ Add bonuses while worn']);
  p = await page({ slot: 'off_hand', affects: [{ attribute: 'str', modifier: 1 }] });
  assert.deepEqual(offered(), ['＋ Add words for wearing it', '＋ Add identified if', '＋ Add intended level', '＋ Add block chance (%)']); // prettier-ignore
  p = await page({ slot: undefined, affects: undefined, container: true });
  await p.press('Container: holds items');
  assert.deepEqual(offered(), ['＋ Add most items', '＋ Add lid']);
  p = await page({ container: undefined, capacity: 1 });
  assert.ok(!offered().includes('＋ Add lid'), offered().join('|'));
});

// Breaks (review of slice 11): Weapon or Bandage written empty, so the game stops compiling till it is filled in; or Build
// not telling the start of the world's own blow, weapons and statuses (kernel starting_values.test.ts has the choice).
test('a weapon starts whole, with a skill the world has; with none it says to make one', async () => {
  let p = await page({ slot: 'wield' });
  await p.press('＋ Add to it');
  assert.ok(p.labels().includes('Weaponmake a skill first'), p.labels().join('|'));
  assert.ok(!p.labels().some((l) => /^(Bandage|Food)/.test(l)), 'nothing worn is either');
  made = ['w@1:skill/swords'];
  p = await page({ slot: 'wield' });
  await p.press('Weapon');
  const [{ path, value }] = writes[0]! as { path: unknown[]; value: any }[];
  assert.deepEqual([path, value.skill, typeof value.attack.damage_max], [['weapon'], 'swords', 'number']); // prettier-ignore
  writes = [];
  made = ['w@1:skill/axes', 'w@1:skill/swords'];
  source = structuredClone(NAMED);
  opened.clear();
  p = await page({ slot: 'wield' });
  await p.press('＋ Add to it');
  await p.press('Weapon');
  assert.equal((writes[0]![0]!.value as any).skill, 'axes', 'the first it has');
  // better than the player's own blow, 3 at 60%, without the skill that blow trains
  assert.deepEqual((writes[0]![0]!.value as any).attack, { chance: 75, damage_min: 4, damage_max: 6 }); // prettier-ignore
  edges = [{ from: 'w@1:item/pike', to: 'w@1:skill/swords', path: '.weapon.skill' }];
  [writes, source] = [[], structuredClone(NAMED)];
  opened.clear();
  p = await page({ slot: 'wield' });
  await p.press('＋ Add to it');
  await p.press('Weapon');
  assert.equal((writes[0]![0]!.value as any).skill, 'swords', 'as the other weapon');
});

// Breaks (loka-mgcff.15 F8): Food written before its status is known, which never compiles, or its status lost once picked.
test('a food waits, unwritten, for the status it gives', async () => {
  made = ['w@1:status/rested'];
  const p = await page();
  await p.press('＋ Add to it');
  await p.press('Food');
  assert.deepEqual(writes, []);
  assert.ok(p.said().includes('Not in the game yet. It still needs: '), p.said());
  await p.press('rested');
  assert.deepEqual(
    writes.map((ops) => ops.map((o) => o.path.join('.'))),
    [['edible', 'edible.applies.0.status']], // one write, both in it
  );
  assert.equal(writes[0]![1]!.value, 'rested');
});

// Breaks (review of slice 11): what waits offered to one that has it from its parent, or a thing that can never take it.
test('what waits says so only where it can come', async () => {
  const offered = async (more: object) => {
    source = structuredClone(NAMED);
    opened.clear();
    const p = await page(more);
    if (p.labels().includes('＋ Add to it')) await p.press('＋ Add to it');
    return p.labels().filter((l) => /^(Weapon|Holds liquid)/.test(l));
  };
  const weight = 'Holds liquidadd its weight first, under Weight and tags';
  assert.deepEqual(await offered({}), ['Weaponadd Equipment first, worn on “wield”', weight]);
  assert.deepEqual(await offered({ mass_grams: 5, slot: 'wield' }), ['Holds liquid', 'Weaponmake a skill first']); // prettier-ignore
  assert.deepEqual(await offered({ edible: { label: 'x', narration: 'y' } }), []);
  assert.deepEqual(await offered({ extends: 'tart' }), []);
  assert.deepEqual(await offered({ bandage: { action: 'bandage' }, mass_grams: 5 }), ['Holds liquid']); // prettier-ignore
});

// Breaks (review of slice 11): an empty part blamed on another file; one just taken away still listed; one the compile
// refuses lost once another is opened; an added field that cannot be taken back.
test('a part stands while it is written or still to be filled, whatever compiles', async () => {
  let p = await page();
  await p.press('Weight and tags: none');
  assert.ok(!p.said().includes('Written in another file'), p.said());
  kept.set('loka-build-part', 'item:pie:Food'); // its Remove was just pressed
  assert.ok(!p.labels().includes('Food'), p.labels().join('|'));
  p = await page({ slot: 'wield', weapon: {} }, {});
  assert.ok(p.labels().includes('Weapon: … damage'), p.labels().join('|'));
  p = await page({ slot: 'head', weapon: undefined, affects: [{}] });
  await p.press('Equipment: head');
  assert.ok(p.said().includes('… …') && !p.said().includes('NaN'), p.said());
  const removes = () => p.labels().filter((l) => l.startsWith('Remove ')).length;
  const before = removes();
  await p.press('＋ Add identified if');
  assert.equal(removes(), before + 1, 'its own');
});

// Breaks (review of #945): an item that extends another not showing what its parent gives it, or its own over it.
test("an item that extends another shows its parent's parts too", async () => {
  const parent = { mass_grams: 40, container: true, capacity: 3 };
  const p = await page({ extends: 'box', capacity: 5 }, parent);
  assert.ok(p.labels().includes('Container: 5 items at most'), p.labels().join('|'));
  assert.ok(p.labels().includes('Weight and tags: 40 g'), p.labels().join('|'));
});

// Breaks (review of #982): an item's behaviours not said, or not where only the pattern it follows, or that one's own, gives them.
test('an item says its behaviours, a pattern’s too', async () => {
  const own = await page({ behaviours: ['walks_out', { behaviour: 'greets', with: {} }] }, {});
  assert.match(own.said(), /It has the behaviours walks out and greets\./);
  others = {
    'items/box.json': { extends: 'case' },
    'items/case.json': { extends: 'box', behaviours: ['hums'] }, // two that follow each other end the search
  };
  source = structuredClone(NAMED);
  assert.match((await page({ extends: 'box' }, {})).said(), /It has the behaviour hums\./);
  others = { 'items/box.json': { extends: 'case' }, 'items/case.json': { extends: 'box' } };
  opened.clear();
  assert.ok(!(await page({ extends: 'box' }, {})).said().includes('behaviour'));
});

// Breaks (review of slice 11): what cannot be given away read as what can.
test('Cannot be given away is on once it is added', async () => {
  const p = await page({ give_allowed: false });
  await p.press('Taking and giving: cannot be given away');
  assert.ok(p.said().includes('Cannot be given away') && !p.said().includes('Can be given'));
});

// Breaks: "Saved" beside a field of a part that waits for the rest it needs, with nothing on the disk.
test('a field of a part still waiting is not called saved', () => {
  holding.push({ file: FILE, at: ['food'], ops: [], lacks: [] });
  wrote(`${FILE}:["food","restore"]`);
  wrote(`${FILE}:["foods"]`);
  assert.deepEqual([`${FILE}:["food","restore"]`, `${FILE}:["foods"]`].map(isSaved), [false, true]);
});
