// An item's own page (author/build/item.tsx, parts.ts, captions.ts; slice 11): a line for each thing it is, Add… for what it
// is not, and every field it can have in one of them, in plain words.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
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
const { opened } = await import('./build/formwrite.ts');
const { sheets } = await import('./build/sheet.tsx');
const { ownCaption } = await import('./build/captions.ts');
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
let made: string[]; // what else the world holds
let writes: { path: unknown[]; value?: unknown }[][] = [];
const settle = () => new Promise((r) => setTimeout(r, 5));
const api = async (path: string, sent?: any): Promise<[number, any]> => {
  if (sent) return (writes.push(sent.ops), [200, { id: writes.length }]);
  const dir = /^\/schema\/(\w+)$/.exec(path)?.[1];
  if (dir) return [200, { $defs: defs, $ref: `#/$defs/source.${dir}` }];
  if (path.startsWith('/users')) return [200, []];
  const file = decodeURIComponent(/file=(.*)$/.exec(path)?.[1] ?? '');
  const cart = {
    requires: { capabilities: Object.fromEntries(caps.map((c) => [c, 1])) },
    world: { combat: { narration: { block: 'x' } } },
  };
  const doc = file === FILE ? source : file === 'cartridge.json' ? cart : {};
  const kind = file === FILE ? 'items' : file.replace('.json', '');
  return [200, { bytes: JSON.stringify(doc), sha256: 'S', kind }];
};
beforeEach(() => {
  writes = [];
  kept.clear();
  opened.clear();
  source = structuredClone(NAMED);
  made = [];
});
/** The pie's page, `more` written in it and compiled. */
async function page(more: object = {}, compiled: object = more) {
  source = { ...source, ...more };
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
    story: { names: { [PIE]: 'a pie' }, homes: {}, graph: { nodes: [], edges: [] } },
  });
  const draw = () => sheets.item!.body('pie');
  for (let i = 0; i < 4; i++) (draw(), await settle());
  const buttons = () => nodes(draw()).filter((n) => n.props?.accessibilityRole === 'button');
  return {
    labels: () => buttons().map((n) => words(n)),
    said: () => words(draw()),
    press: async (label: string) => {
      const b = buttons().find((n) => words(n) === label);
      assert.ok(b, `${label} in ${buttons().map(words).join(' | ')}`);
      b.props.onPress();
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
});

// Breaks: a line not saying the one thing worth knowing at a glance, or saying it wrongly.
test('each line says what the item is, and how much', () => {
  const lines = (d: object) => partsOf('item', PIE, d as never).map((p) => p.line);
  assert.deepEqual(lines({}), ['Other text', 'Weight and tags']);
  assert.deepEqual(
    lines({
      ...{ slot: 'wield', weapon: { attack: { damage_min: 1, damage_max: 3 } } },
      ...{ fuel: { kind: 'supply' }, container: true, capacity: 1 },
      ...{ mass_grams: 0, tags: ['hot'], name_variants: [{}, {}] },
    }),
    ['Equipment: held to fight', 'Weapon: 1 to 3 damage', 'Light: refills one', 'Container: 1 item at most', 'Other text: 2 variants', 'Weight and tags: 0 g, 1 tag'], // prettier-ignore
  );
});

// Breaks: Add… offering what the item is already, or a field that goes only with another; a pick not written, or not
// opening its part.
test('Add… names what the item is not yet; a pick makes it so and opens there', async () => {
  const p = await page({ readable: { label: 'x', text: 'y' } });
  assert.ok(!p.labels().includes('Food'));
  await p.press('Add…');
  for (const is of ['Food', 'Container', 'Equipment', 'Cannot be given away'])
    assert.ok(p.labels().includes(is), is);
  assert.equal(p.labels().filter((l) => l === 'Readable').length, 1, 'its own line only');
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
  await p.press('Add…');
  await p.press('Equipment');
  assert.deepEqual(writes, []);
  assert.match(p.said(), /Worn on/);
  assert.ok(!p.labels().includes('＋ Add worn on'), 'not offered while it waits');
  assert.ok(!p.labels().some((l) => /bonuses|block chance|words for wearing/.test(l)), p.said());
});

// Breaks: a list's Add said as the schema's word (`Add apply`).
test('what a food applies is added as a status, what equipment changes as a bonus', async () => {
  let p = await page({ edible: { applies: [] } });
  await p.press('Food');
  assert.ok(p.labels().includes('Add status'), p.labels().join('|'));
  p = await page({ edible: undefined, slot: 'head', affects: [{ attribute: 'str', modifier: 1 }] });
  await p.press('Equipment: head');
  assert.ok(p.labels().includes('Add bonus'), p.labels().join('|'));
});

// Breaks: a part of an item with no way to the rest of its fields, or offering one before what it goes with.
test('an open part offers the rest of its fields', async () => {
  let p = await page({ slot: 'head' });
  await p.press('Equipment: head');
  const offered = () => p.labels().filter((l) => l.startsWith('＋'));
  assert.deepEqual(offered(), ['＋ Add words for wearing it', '＋ Add bonuses while worn']);
  p = await page({ slot: 'off_hand', affects: [{ attribute: 'str', modifier: 1 }] });
  assert.deepEqual(offered(), ['＋ Add words for wearing it', '＋ Add identified if', '＋ Add intended level', '＋ Add block chance (%)']); // prettier-ignore
  p = await page({ slot: undefined, affects: undefined, container: true });
  await p.press('Container');
  assert.deepEqual(offered(), ['＋ Add most items', '＋ Add lid']);
  p = await page({ container: undefined, capacity: 1 });
  assert.ok(!offered().includes('＋ Add lid'), offered().join('|'));
});

// Breaks (review of slice 11): Weapon or Bandage written empty, so the game stops compiling till it is filled in.
test('a weapon starts whole, with a skill the world has; with none it says to make one', async () => {
  let p = await page({ slot: 'wield' });
  await p.press('Add…');
  assert.ok(p.labels().includes('Weaponmake a skill first'), p.labels().join('|'));
  assert.ok(!p.labels().some((l) => /^(Bandage|Food)/.test(l)), 'nothing worn is either');
  made = ['w@1:skill/swords'];
  p = await page({ slot: 'wield' });
  await p.press('Weapon');
  const [{ path, value }] = writes[0]! as { path: unknown[]; value: any }[];
  assert.deepEqual([path, value.skill, typeof value.attack.damage_max], [['weapon'], 'swords', 'number']); // prettier-ignore
});

// Breaks (review of slice 11): what waits offered to one that has it from its parent, or a thing that can never take it.
test('what waits says so only where it can come', async () => {
  const offered = async (more: object) => {
    source = structuredClone(NAMED);
    opened.clear();
    const p = await page(more);
    if (p.labels().includes('Add…')) await p.press('Add…');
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
  await p.press('Weight and tags');
  assert.ok(!p.said().includes('Written in another file'), p.said());
  kept.set('loka-build-part', 'item:pie:Food'); // its Remove was just pressed
  assert.ok(!p.labels().includes('Food'), p.labels().join('|'));
  p = await page({ slot: 'wield', weapon: {} }, {});
  assert.ok(p.labels().includes('Weapon: … damage'), p.labels().join('|'));
  p = await page({ slot: 'head', weapon: undefined, affects: [{}] });
  await p.press('Equipment: head');
  assert.ok(p.said().includes('… …') && !p.said().includes('NaN'), p.said());
  const removes = () => p.labels().filter((l) => l === 'Remove').length;
  const before = removes();
  await p.press('＋ Add identified if');
  assert.equal(removes(), before + 1, 'its own');
});

// Breaks (review of slice 11): what cannot be given away read as what can.
test('Cannot be given away is on once it is added', async () => {
  const p = await page({ give_allowed: false });
  await p.press('Taking and giving');
  assert.ok(p.said().includes('Cannot be given away') && !p.said().includes('Can be given'));
});
