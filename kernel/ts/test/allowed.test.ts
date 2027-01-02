// The add menu's gates (allowed.ts) and seeds (card.ts SEEDS) for fields the compiler takes only beside another.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { added, allowed, blocked, SEEDS } from '../play/card.ts';
import { contentGraph } from '../play/reach.ts';
import { cardMenuWith, lacking, turnOn } from '../play/allowed.ts';

const defs = JSON.parse(
  readFileSync(join(import.meta.dirname, '../../../schemas/source/defs.schema.json'), 'utf8'),
).$defs;

// Break: a field offered before the one the compiler needs beside it (dependentRequired, skills.ex:107,
// derived.ex:70, population.ex:117 and :153, trails.ex:139-140; a capacity beside container, not on a
// template: entities.ex:227-232, death.ex:137; a block_chance off-hand, its block narrated: skills.ex:230-231,
// :245-256), or seeded short of what it counts.
test('a field waits for the field it needs; a seeded one carries every key the compiler counts', () => {
  const pass = (kind: string, f: string, doc: object, caps = {}, world = {}) =>
    allowed(kind, [f], caps, doc as Record<string, unknown>, world).length === 1;
  assert.deepEqual(
    [pass('liquids', 'amount', {}), pass('liquids', 'amount', { resource: 'hp' })],
    [false, true],
  );
  for (const verb of ['opens', 'closes'])
    assert.deepEqual(
      [{}, { [`${verb}_when`]: {} }].map((doc) => pass('barriers', `${verb}_reason`, doc)),
      [false, true],
    );
  assert.deepEqual(
    [pass('skills', 'hidden', {}), pass('skills', 'hidden', { prerequisite: {} })],
    [false, true],
  );
  assert.deepEqual(
    [pass('skills', 'ranks', {}), pass('skills', 'ranks', { growth: [2] })],
    [false, true],
  );
  assert.deepEqual(
    [pass('items', 'intended_level', {}), pass('items', 'intended_level', { affects: {} })],
    [false, true],
  );
  const floor = [{ day_target: 1 }, { day_target: 0 }, { day_target: 1, chance: 50 }];
  assert.deepEqual(
    floor.map((d) => pass('populations', 'floor', d)),
    [true, false, false],
  );
  assert.deepEqual(
    [pass('populations', 'sight', { member_role: 'prey' }), pass('populations', 'sight', {})],
    [true, false],
  );
  const trails = { trails: { leads: [] } };
  assert.deepEqual(
    [
      pass('populations', 'trail', {}, { fact: 1 }, trails),
      pass('populations', 'hunts', {}, { fact: 1 }, {}),
      pass('populations', 'hunts', {}, {}, trails),
    ],
    [true, false, false],
  );
  const held = [{}, { container: true }, { container: true, location: { in: 'template' } }];
  assert.deepEqual(
    held.map((d) => pass('items', 'capacity', d)),
    [false, true, false],
  );
  // a template holds nothing and is worn by no one (death.ex `template`); nothing eaten burns (food.ex valid?)
  const at = { location: { in: 'template' } };
  for (const [f, caps] of [['slot', { equipment: 1 }], ['barrier', {}]] as const)
    assert.deepEqual([pass('items', f, { container: true }, caps), pass('items', f, { ...at, container: true }, caps)], [true, false], f); // prettier-ignore
  assert.equal(pass('items', 'container', at), true); // a corpse, a template, must be one (death.ex)
  const caps = { light: 1 };
  assert.deepEqual([pass('items', 'fuel', {}, caps), pass('items', 'fuel', { edible: {} }, caps)], [true, false]); // prettier-ignore
  // what an extending item's parent may have is left to the compiler (review of #945)
  for (const [f, caps] of [['barrier', {}], ['identified', { policy: 1 }], ['vessel', { liquid: 1 }]] as const) // prettier-ignore
    assert.deepEqual([pass('items', f, {}, caps), pass('items', f, { extends: 'x' }, caps)], [false, true], f); // prettier-ignore
  const t = { prose: '~' };
  const narrated = { combat: { narration: { block: t } } };
  assert.deepEqual(
    [
      pass('items', 'block_chance', { slot: 'off_hand' }, {}, narrated),
      pass('items', 'block_chance', { slot: 'wield' }, {}, narrated),
      pass('items', 'block_chance', { slot: 'off_hand' }, {}, { combat: {} }),
    ],
    [true, false, false],
  );
  const away = { north: t, south: t, east: t, west: t, up: t, down: t };
  assert.deepEqual(added({ growth: [2, 4] }, 'ranks', defs, 'source.SkillDefinition')?.ranks, [
    { name: t },
    { name: t },
    { name: t },
  ]);
  assert.deepEqual(added({}, 'ambient', defs, 'source.NpcDefinition'), {
    ambient: [{ every: 1, lines: [t] }],
  });
  assert.deepEqual(added({}, 'sight', defs, 'source.PopulationPlan'), {
    sight: { delay: 1, narration: away },
  });
  const pack = added({}, 'pack', defs, 'source.PopulationPlan')?.pack as { narration: object };
  assert.deepEqual(pack.narration, {
    helper_joined: t,
    enemy_fled: away,
    primary_changed: t,
    pack_withdrew: t,
  });
});

// Break: a policy field or an ambient offered on a cartridge that does not lock policy or emote
// (resolve.ex:415; emotes.ex:3-4, :25), which the compiler refuses as UNDECLARED_CAPABILITY.
test('a policy field waits for policy and an ambient for emote', () => {
  const rows = [
    ['barriers', 'opens_when', 'policy'],
    ['barriers', 'closes_when', 'policy'],
    ['topics', 'used_when', 'policy'],
    ['dialogues', 'policy', 'policy'],
    ['dialogues.choices', 'policy', 'policy'],
    ['populations', 'birth_when', 'policy'],
    ['populations', 'wander_when', 'policy'],
    // a reaction's `once`/`cooldown` lowers a guard into `when` (reaction_once.ex), so the
    // engine's own lowering needs policy too, not only an authored when
    ['reactions', 'when', 'policy'],
    ['npcs', 'ambient', 'emote'],
    ['items', 'ambient', 'emote'],
    ['rooms', 'ambient', 'emote'],
  ];
  const offered = (caps: object) => rows.filter(([k, f]) => allowed(k, [f], caps).length).length;
  assert.deepEqual([offered({}), offered({ policy: 1, emote: 1 })], [0, rows.length]);
});

// Break: an added capacity is 1 on a container already holding two items, which the compiler refuses
// (CAPACITY_EXCEEDED, entities.ex:250-253), or 0 on an empty one.
test('an added capacity starts at the items held inside, at least 1', () => {
  const cap = (held: number) => added({}, 'capacity', defs, 'source.ItemDefinition', held);
  assert.deepEqual(cap(2), { capacity: 2 });
  assert.deepEqual(cap(0), { capacity: 1 }); // holds nothing
});

// Break: an added object field with no whole least value comes back empty, so the author adds each
// required field one by one (loka-hcnlh.111's shop:{} and four refusals), or a shop seeds a resource
// the author did not pick: the one a shop is paid in is conserved, gain 0 and no regen (commerce.ex funded?).
test("an added shop starts with its text keys and its cartridge's one conserved resource", () => {
  const shop = (resources: object) =>
    added({}, 'shop', defs, 'source.NpcDefinition', 0, resources as Parameters<typeof added>[5])
      ?.shop;
  const coin = { minimum: 0, maximum: 99, start: 0, gain: 0 };
  const hp = { minimum: 0, maximum: 20, start: 20, gain: 5 };
  const t = { prose: '~' };
  const validate = new Ajv2020({ strict: false, allErrors: true }).compile({
    $defs: defs,
    $ref: '#/$defs/Shop',
  });
  const left = (v: unknown) => (validate(v), validate.errors ?? []).map((e) => e.message).sort();
  assert.deepEqual(shop({ hp, coin: { ...coin, regen: null }, wip: null }), {
    resource: 'coin',
    bought: t,
    sold: t,
  }); // JSON null: Elixir's nil; a half-written entry
  assert.deepEqual(left(shop({ hp, coin })), ["must have required property 'offers'"]);
  assert.equal((shop({ hp: { gain: 0 }, coin }) as { resource?: string }).resource, 'coin'); // an override's start is the default's
  const two = shop({ coin, pennies: coin, mana: { ...coin, regen: { every: 1 } } });
  assert.deepEqual(two, { bought: t, sold: t }); // two conserved: the author's pick; a regen one is not
  assert.deepEqual(left(two), [
    "must have required property 'offers'",
    "must have required property 'resource'",
  ]);
  const kept = { shop: { resource: 'coin' } }; // the author deleted its start: adding another field leaves it gone
  assert.equal(
    added(kept, 'hp', defs, 'source.NpcDefinition', 0, { coin })?.resource_starts,
    undefined,
  );
});

// Break: a seed the schema refuses ships green behind a literal pin, as F8.2's shop without `offers` did
// (review of loka-hcnlh.127), or a SEEDS row names a field no definition has (it seeds nothing).
test('every SEEDS value validates alone against its field', () => {
  const coin = { coin: { minimum: 0, maximum: 99, start: 0, gain: 0 } };
  const ajv = new Ajv2020({ strict: false, allErrors: true });
  const refused = Object.keys(SEEDS).flatMap((key) => {
    const [def, f] = [key.slice(0, key.lastIndexOf('.')), key.slice(key.lastIndexOf('.') + 1)];
    const doc = { choices: { k: {} } };
    const value = added(doc, f, defs, def, 1, coin, ['x'], () => 'k')?.[f];
    const node = defs[def]?.properties?.[f];
    if (value === undefined || !node) return [`${key}: seeds nothing`];
    const ok = ajv.compile({ $defs: defs, ...node });
    return ok(value) ? [] : [key];
  });
  // these wait, unwritten, for what the author gives: what refills a light, a riddle's answer, the status a food gives
  assert.deepEqual(refused, [
    'source.ItemDefinition.fuel',
    'source.DialogueDefinition.riddle',
    'source.ItemDefinition.edible',
  ]);
});

// Break: a swap quest offered a field the compiler refuses beside it (exchanges.ex valid_quest?), or the other way round.
test('a swap takes no offer and no time limit, nor they a swap', () => {
  const fields = ['offer', 'deadline', 'exchange'];
  const all = { quest: 1, containment: 1, dialogue: 1, fact: 1, schedule: 1 };
  assert.deepEqual(allowed('quests', fields, all, { exchange: {} }), ['exchange']);
  assert.ok(!allowed('quests', fields, all, { offer: {} }).includes('exchange'));
  assert.ok(!allowed('quests', fields, all, { deadline: {} }).includes('exchange'));
  assert.deepEqual(allowed('quests', fields, all, {}), fields);
});

// Break: a field the registry holds disappears from the add menu with no reason, so the author cannot
// tell "your cartridge lacks schedule" from "this card cannot hold it" (loka-wfrgk.94's go/no-go F8).
// The two halves must partition the menu: nothing listed twice, nothing lost between them.
test("a menu's refused fields come back with the reason, and the halves partition the menu", () => {
  const npc = ['ask', 'attack', 'daily_schedule', 'hp', 'name_variants', 'shop'];
  // the cartridge declares schedule and not speech: daily_schedule is addable, ask is refused for it
  const caps = { schedule: 1, description_variant: 1 };
  assert.deepEqual(blocked('npcs', npc, caps), [
    { field: 'ask', caps: ['speech', 'topic'], needs: false }, // OWNERS: 'speech topic'
    { field: 'attack', caps: ['combat'], needs: true }, // world.combat and the NPC's hp too
    { field: 'shop', caps: ['commerce'], needs: false },
  ]);
  // the halves partition: every registry field the card offered lands in exactly one
  const yes = allowed('npcs', npc, caps);
  const no = blocked('npcs', npc, caps).map((b) => b.field);
  assert.deepEqual([...yes, ...no].sort(), [...npc].sort());
  // a field whose only bar is a need the definition fails: no capability missing, so caps is empty
  assert.deepEqual(blocked('npcs', ['daily_schedule'], { schedule: 1 }, { spawn_template: true }), [
    { field: 'daily_schedule', caps: [], needs: true }, // calendar.ex template_schedules
  ]);
  assert.deepEqual(blocked('npcs', ['disposition'], {}, { spawn_template: true }), []); // each copy's (loka-hcnlh.184.39)
});

// Break: Add…'s Mechanics turning on the wrong capability, a stale version, one of several missing, or
// offering a turn-on for a field whose own need no capability can meet (book-ui.md generic sheet).
test('turnOn writes each missing owning capability at its registry version, or nothing', () => {
  const cart = { requires: { capabilities: { speech: 1 } }, world: {} };
  const at = (cap: string, version: number) => ({
    path: ['requires', 'capabilities', cap],
    value: version,
  });
  assert.deepEqual(turnOn('actions', 'policy', cart), [at('policy', 1)]);
  assert.deepEqual(turnOn('items', 'edible', cart), [
    at('food', 1),
    at('resource', 1),
    at('containment', 1),
  ]); // OWNERS 'food resource containment'; registry versions all 1
  assert.deepEqual(turnOn('npcs', 'ask', cart), [at('topic', 1)]); // speech is already on
  // world.combat unset: a world number, not a capability, so no turn-on (the row stays greyed)
  assert.equal(turnOn('npcs', 'attack', cart, { hp: 5 }), undefined);
  assert.deepEqual(turnOn('npcs', 'attack', { ...cart, world: { combat: {} } }, { hp: 5 }), [
    at('combat', 1),
  ]);
  assert.equal(
    turnOn('actions', 'policy', { requires: { capabilities: { policy: 1 } } }),
    undefined,
  ); // none missing
});

// Break (review of PR #980, S7): an action's Takes offered in a world with a clock, which the compiler refuses
// (scripted_actions.ex, INVALID_TIME_POLICY): the clock is beside `world` in cartridge.json, not in it.
test('an action takes no time of its own in a world with a clock', () => {
  const takes = (cart: object) => cardMenuWith('actions', ['duration'], cart);
  assert.deepEqual(takes({ world: {} }), { allowed: ['duration'], blocked: [] });
  const clocked = takes({ time_policy: { profile: 'real_elapsed', rate: 50 } });
  assert.deepEqual([clocked.allowed, clocked.blocked.length], [[], 1]);
});

// Break (loka-hcnlh.102 F8): a variant's `when` ({op:'all'}) sent with policy undeclared, refused by the
// compiler (UNDECLARED_CAPABILITY); or a nested op's owner missed; or a non-policy `op` taken for one.
test('lacking names the capability each policy op in a value needs and caps lacks', () => {
  const when = { op: 'all', of: [{ op: 'has_item', item: 'x' }] };
  assert.deepEqual(lacking([{ path: ['when'], value: when }], {}), ['policy', 'containment']);
  assert.deepEqual(lacking(when, { policy: 1 }), ['containment']);
  assert.deepEqual(lacking({ op: 'move', to: 'x' }, {}), []);
});

// Breaks (review of loka-hcnlh.184.11): a vessel offered with no weight, on a template or without liquid@1, each of which
// the compiler refuses (liquids.ex vessel, mass, requirements).
test('a vessel waits for its weight and the liquid module, and is no template', () => {
  const pass = (doc: object, caps: object = { liquid: 1 }) =>
    allowed('items', ['vessel'], caps, doc as Record<string, unknown>).length;
  const heavy = { mass_grams: 5 };
  assert.deepEqual(
    [pass(heavy), pass({}), pass({ ...heavy, location: { in: 'template' } }), pass(heavy, {})],
    [1, 0, 0, 0],
  );
});

// Break: a person's Drops, theft or riding offered where the compiler refuses it: without fights or with hit points
// that come back (death.ex drop_table), without the game's Stealing (theft.ex) or Riding (mounts.ex) settings.
test('drops, locks and riding wait for the settings they need', () => {
  const fields = ['drops', 'locks', 'mount'];
  const caps = {
    death: 1,
    theft: 1,
    mount: 1,
    containment: 1,
    movement: 1,
    position: 1,
    fact: 1,
    combat: 1,
  };
  const world = { death: {}, theft: {}, mount: {} };
  const offered = (doc: object, w: object) => allowed('npcs', fields, caps, { ...doc }, { ...w });
  const mortal = { hp: { gain: 0 } };
  assert.deepEqual(offered(mortal, world), fields);
  assert.deepEqual(offered({ hp: { gain: 5 } }, world), ['locks', 'mount']);
  assert.deepEqual(offered({ ...mortal, spawn_template: true }, world), ['locks']);
  assert.deepEqual(offered(mortal, {}), []);
});

// Break: a status's Seen through by offered where nothing is hidden (status.ex pierced_by), or not where something is.
test('what sees through a status waits for what it hides', () => {
  const offered = (doc: object) => allowed('statuses', ['pierced_by'], {}, { ...doc }, {});
  assert.deepEqual(offered({}), []);
  assert.deepEqual(offered({ concealment: {} }), ['pierced_by']);
});
