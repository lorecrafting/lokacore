// What a spawn may be, said before its write (kernel/ts/play/spawns.ts), as lib/loka/content/population.ex checks it.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { MapRoom } from '../play/map.ts';
import { beside, carried, fleeing, open, refusePlan, remains, spawnable } from '../play/spawns.ts';

const room = (key: string, ...exits: [dir: string, to: string, barrier?: string][]) =>
  ({ key, exits: exits.map(([dir, to, barrier]) => ({ dir, to, barrier })) }) as MapRoom;

// Break: a pair the compiler refuses offered (a door on either side, a way back by another exit, none at all, the room
// itself), or one it takes left out for a second, worse way there.
test('a spawn walks only where a way leads straight back with no door', () => {
  const rooms = [
    room('hall', ['north', 'loft'], ['east', 'cell', 'gate'], ['south', 'pit'], ['west', 'bend'], ['up', 'yard'], ['down', 'hall']), // prettier-ignore
    room('loft', ['south', 'hall']),
    room('cell', ['west', 'hall']),
    room('pit'),
    room('bend', ['north', 'hall']),
    room('yard', ['down', 'hall', 'hatch']),
  ];
  assert.deepEqual(beside(rooms, 'hall'), [
    { key: 'loft' },
    { key: 'cell', why: 'door' },
    { key: 'pit', why: 'way' },
    { key: 'bend', why: 'way' },
    { key: 'yard', why: 'door' },
  ]);
  assert.deepEqual(open(rooms, 'hall'), ['loft']);
  assert.deepEqual(open(rooms, 'nowhere'), []);
  const two = [
    room('a', ['north', 'b', 'gate'], ['up', 'b'], ['east', 'b', 'gate']),
    room('b', ['south', 'a'], ['down', 'a'], ['west', 'a']),
  ];
  assert.deepEqual(open(two, 'a'), ['b'], 'by its second way');
});

// Break: someone the compiler will not spawn offered.
test('one is spawned with hit points, an attack and no body of their own', () => {
  const npc = { spawn_template: true, hp: {}, attack: {} };
  assert.ok(spawnable(npc));
  for (const k of Object.keys(npc)) assert.ok(!spawnable({ ...npc, [k]: undefined }), k);
  assert.ok(!spawnable(undefined));
});

// Break: an item the compiler refuses in either place offered, or one taken from a person or a chest.
test('one carries a plain item, and leaves a container of no set size', () => {
  const location = { in: 'template' };
  const [loot, corpse] = [{ location }, { location, container: true }];
  assert.deepEqual([carried(loot), carried(corpse), remains(corpse), remains(loot)], [true, false, true, false]); // prettier-ignore
  assert.ok(carried({ location: { in: 'room' } }), 'made a template as it is picked');
  for (const more of [
    { slot: 'hand' },
    { barrier: {} },
    { capacity: 2 },
    { vessel: {} },
    { fuel: {} },
    { location: { in: 'npc' } },
  ])
    assert.ok(!carried({ ...loot, ...more }), JSON.stringify(more));
  for (const more of [
    { capacity: 2 },
    { slot: 'hand' },
    { barrier: {} },
    { location: { in: 'item' } },
  ])
    assert.ok(!remains({ ...corpse, ...more }), JSON.stringify(more));
});

// Break: a pack or one that flees at sight moved between rooms it has no words for, which the compiler refuses; words the
// author wrote written over; or words given to one that never flees.
test('one that flees has words for each way between its rooms', () => {
  const rooms = [
    room('hall', ['north', 'loft'], ['up', 'loft'], ['east', 'yard']),
    room('loft', ['south', 'hall'], ['down', 'hall']),
  ];
  const lacks = (p: Record<string, unknown>) =>
    fleeing(rooms, p, ['hall', 'loft']).map((o) => o.path.join('.'));
  const enemy_fled = { north: { prose: 'It bolts.' } };
  assert.deepEqual(lacks({ pack: { narration: { enemy_fled } } }), [
    'pack.narration.enemy_fled.up',
    'pack.narration.enemy_fled.south',
    'pack.narration.enemy_fled.down',
  ]);
  assert.deepEqual(lacks({ sight: { narration: { north: 'k', up: 'k', south: 'k' } } }), ['sight.narration.down']); // prettier-ignore
  assert.deepEqual(lacks({}), []);
});

// Break: numbers the compiler refuses written with only `not valid here` said of them; or a write refused for what was
// wrong before it, so a broken plan cannot be mended a number at a time.
test('a plan’s numbers are refused by what is wrong with them', () => {
  const plan = {
    cap: 4,
    day_target: 2,
    night_target: 4,
    night_start: 20,
    night_end: 6,
    wander_interval: 3600,
    replacement_delay: 7200,
  };
  const clock = { units_per_hour: 3600, hours_per_day: 24 };
  const no = (next: object, was: object = plan) =>
    refusePlan({ ...was }, { ...was, ...next }, clock);
  assert.equal(no({}), undefined);
  assert.match(no({ cap: 3 })!, /by night is at most the most/);
  assert.match(no({ day_target: 5 })!, /by day is at most alive by night/);
  assert.match(no({ floor: 3 })!, /at most alive by day/);
  assert.match(no({ night_end: 20 })!, /earlier hour/);
  assert.match(no({ night_start: 24 })!, /within the day/);
  assert.match(no({ wander_interval: 1800 })!, /whole number of hours/);
  assert.match(no({ wander_interval: 10800 })!, /at least the time between moves/);
  for (const at of [
    { cap: 4, night_target: 4, day_target: 4, floor: 4 },
    { night_end: 19 },
    { replacement_delay: 3600 },
  ])
    assert.equal(no(at), undefined);
  assert.match(no({ chance: 5 }, { ...plan, floor: 1 })!, /does not go with a chance/);
  assert.match(no({ item: 'ear' }, { ...plan, scavenge: {} })!, /carries nothing else/);
  assert.equal(no({ day_target: 5 }, { ...plan, abstract: true }), undefined, 'a template');
  assert.equal(no({ day_target: 1 }, { ...plan, cap: 3 }), undefined, 'cap was wrong already');
});
