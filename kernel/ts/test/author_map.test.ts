// The editor map's rules (kernel/ts/play/map.ts): expected values worked by hand from the
// E3a table (docs/design/editor-map-and-story-rulings.md), not from the code.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { MapRoom } from '../play/map.ts';
import * as map from '../play/map.ts';

const room = (key: string, area: string | null, at?: MapRoom['at'], exits: MapRoom['exits'] = []) =>
  ({
    ref: `demo@1:room/${key}`,
    key,
    file: `areas/${area}/${key}.json`,
    area,
    title: key.toUpperCase(),
    exits,
    at,
  }) as MapRoom;
const A = room('a', 'north', { x: 0, y: 0, z: 0 }, [
  { dir: 'east', to: 'b' },
  { dir: 'up', to: 'c' },
]);
const B = room('b', 'north', { x: 1, y: 0, z: 0 }, [
  { dir: 'west', to: 'a', barrier: 'gate' },
  { dir: 'south', to: 'd', hidden: true },
]);
const D = room('d', 'south', { x: 1, y: 1, z: 0 });
const C = room('c', 'north', { x: 0, y: 0, z: 1 }, [{ dir: 'down', to: 'a' }]);
const U = room('u', null);
const ROOMS = [D, C, U, B, A];
const LEVEL0 = map.onLevel(ROOMS, 0);
// Break: rooms of one area ordered by input, not key.
for (const order of [
  [B, A],
  [A, B],
])
  assert.deepEqual(
    map.onLevel(order, 0).map((r) => r.key),
    ['a', 'b'],
  );

// Breaks: selecting a room on another level leaves the map on the old one, or an unplaced room
// throws the map to a missing level (the level-switch red control).
test('selecting a room shows its level; an unplaced or unknown key keeps the one shown', () => {
  assert.deepEqual(map.levels(ROOMS), [0, 1]);
  assert.equal(map.levelOf(ROOMS, 'c', 0), 1);
  assert.equal(map.levelOf(ROOMS, 'u', 1), 1);
  assert.equal(map.levelOf(ROOMS, 'zz', 0), 0);
});

// Breaks: a reciprocal pair draws twice, a one-way loses its arrow, a barrier set on the far side
// or a hidden exit is lost, or up/down draw as lines.
test('one line per reciprocal pair, one-way, barrier and hidden marked, up and down left out', () => {
  assert.deepEqual(
    LEVEL0.map((r) => r.key),
    ['a', 'b', 'd'],
  );
  assert.deepEqual(map.edges(LEVEL0), [
    { from: 'a', to: 'b', oneWay: false, barrier: 'gate', hidden: false },
    { from: 'b', to: 'd', oneWay: true, barrier: undefined, hidden: true },
  ]);
  // Break: an off-level or self exit, a vertical exit between rooms on the level, or a far side's
  // only way back being vertical drawn as a line; two one-way exits to one room drawn twice.
  const x = room('x', null, { x: 0, y: 0, z: 0 }, [
    { dir: 'east', to: 'y' },
    { dir: 'in', to: 'y' },
    { dir: 'west', to: 'x' },
    { dir: 'north', to: 'c' },
    { dir: 'up', to: 'z' },
  ]);
  const y = room('y', null, { x: 1, y: 0, z: 0 }, [
    { dir: 'south', to: 'z' },
    { dir: 'down', to: 'x' },
  ]);
  const z = room('z', null, { x: 1, y: 1, z: 0 });
  assert.deepEqual(map.edges([x, y, z]), [
    { from: 'x', to: 'y', oneWay: true, barrier: undefined, hidden: false },
    { from: 'y', to: 'z', oneWay: true, barrier: undefined, hidden: false },
  ]);
});

// Breaks: labels show below zoom 1, or a name on more lines than its box holds, or on one where it holds three.
test('labels: the whole name on the lines its box holds from zoom 1, none below', () => {
  assert.deepEqual(map.label('village_green', 1), { text: 'village_green', lines: 1 });
  assert.deepEqual(map.label('village_green', 2), { text: 'village_green', lines: 3 }); // 48 px at 16 a line
  assert.equal(map.label('village_green', 0.5), undefined);
});

// Breaks (map rulings, minimum zoom): `0` leaves a level the slot fits only below 0.25 cut off, or
// `-` shrinks it past its fit or lifts a view under it.
test('the map zooms out to fit the showcase level, and no further', () => {
  const b = { x0: 0, y0: 0, x1: 13 * map.M.cell, y1: 13 * map.M.cell }; // showcase level 0: 13 by 13 cells
  const whole = map.fit(b, { w: 280, h: 184 }, 0.1);
  assert.equal(whole.zoom, 184 / 832); // about 0.22
  assert.deepEqual(map.zoomAt(whole, 1 / map.M.step, { x: 140, y: 92 }, whole.zoom), whole);
  assert.equal(
    map.zoomAt({ ...whole, zoom: 0.15 }, 1 / map.M.step, { x: 0, y: 0 }, 0.25).zoom,
    0.15,
  );
});

// Breaks: fit leaves the level off-centre or past the zoom limits, keep lets the level leave the
// view, or a cursor zoom drifts the point under the cursor.
test('the view: fit, keep one cell in, zoom about the cursor', () => {
  const b = map.bounds(LEVEL0);
  assert.deepEqual(map.fit(b, { w: 256, h: 128 }), { zoom: 1, x: 64, y: 0 });
  assert.deepEqual(map.fit(b, { w: 2000, h: 2000 }), { zoom: 3, x: 808, y: 808 });
  assert.equal(map.fit(b, { w: 16, h: 16 }).zoom, 0.25);
  assert.deepEqual(map.keep({ zoom: 1, x: 500, y: -1000 }, b, { w: 256, h: 128 }), {
    zoom: 1,
    x: 192,
    y: -64,
  });
  // The other corner: the level's last cell stays at the left and bottom edges.
  assert.deepEqual(map.keep({ zoom: 1, x: -1000, y: 1000 }, b, { w: 256, h: 128 }), {
    zoom: 1,
    x: -64,
    y: 64,
  });
  assert.deepEqual(map.zoomAt({ zoom: 1, x: 0, y: 0 }, 2, { x: 100, y: 50 }), {
    zoom: 2,
    x: -100,
    y: -50,
  });
  assert.deepEqual(map.zoomAt({ zoom: 3, x: 0, y: 0 }, 1.25, { x: 9, y: 9 }), {
    zoom: 3,
    x: 0,
    y: 0,
  });
});

// Breaks: an arrow picks a farther room, one outside 45°, misses one on the 45° line, or breaks a
// tie differently from one press to the next.
test('arrow keys: the nearest room within 45°, ties by key', () => {
  assert.equal(map.nearest(LEVEL0, A, 'ArrowRight')?.key, 'b');
  assert.equal(map.nearest(LEVEL0, A, 'ArrowDown')?.key, 'd');
  assert.equal(map.nearest(LEVEL0, A, 'ArrowLeft'), undefined);
  const o = room('o', null, { x: 0, y: 0, z: 0 });
  const tie = [o, room('q', null, { x: 1, y: 1, z: 0 }), room('p', null, { x: 1, y: -1, z: 0 })];
  assert.equal(map.nearest(tie, o, 'ArrowRight')?.key, 'p');
  assert.equal(map.nearest([o, tie[2], tie[1]], o, 'ArrowRight')?.key, 'p');
  const near = room('zz', null, { x: 1, y: 0, z: 0 });
  assert.equal(
    map.nearest([o, room('b2', null, { x: 2, y: 0, z: 0 }), near], o, 'ArrowRight'),
    near,
  );
  // Break: a direction turned the wrong way, or its cone widened past 45°.
  const steep = room('s', null, { x: -1, y: -2, z: 0 });
  assert.equal(map.nearest([o, steep], o, 'ArrowLeft'), undefined);
  assert.equal(map.nearest([o, steep], o, 'ArrowUp'), steep);
  assert.equal(map.nearest([o, room('w', null, { x: 1, y: -1, z: 0 })], o, 'ArrowUp')?.key, 'w');
  assert.equal(map.nearest([o, room('r', null, { x: 1, y: 2, z: 0 })], o, 'ArrowRight'), undefined);
});

// Breaks: Tab enters on the wrong room.
test('Tab enters on the selected room, else here, else the first by key', () => {
  assert.equal(map.entry([D, B, A], 'b', 'd').key, 'b');
  assert.equal(map.entry([D, B, A], 'c', 'd').key, 'd');
  assert.equal(map.entry([D, B, A]).key, 'a');
});

// Breaks: a + on a side grow refuses (an exit there) or would misplace (a held cell, on any
// level), a step with the wrong sign or axis, or a handle on an unplaced room.
test('grow handles: every side with no exit and a free cell, up and down a level apart', () => {
  const E = room('e', 'south', { x: 2, y: 1, z: 0 }, [{ dir: 'north', to: 'b' }]);
  const G = room('g', 'north', { x: 1, y: 0, z: 1 });
  const H = room('h', 'west', { x: 2, y: 2, z: 0 });
  const K = room('k', 'west', { x: 1, y: 0, z: -1 });
  const all = [...ROOMS, E, G, H, K];
  assert.deepEqual(map.grows(E, all), ['east', 'up', 'down']); // north is an exit, west is D, south is H
  assert.deepEqual(map.grows(D, all), ['south', 'west', 'up', 'down']); // B north, E east
  assert.deepEqual(map.grows(B, all), ['north', 'east']); // G above, K below
  assert.deepEqual(map.grows(U, all), []);
});

// Breaks: a screen reader loses a room's exits or marks.
test("a room's accessible name", () => {
  assert.equal(
    map.name(B, { here: true, selected: true }),
    'b, B, north, level 0, exits: west to a, south to d, here, selected',
  );
  assert.equal(map.name(U, { unreached: true, locked: true }), 'u, U, unreached, behind a lock');
});

// Breaks: a room pressed on the map jumping as its bar comes, or lying under the bar.
test('a resized box moves no room but one it would cut off, and grows on both sides', () => {
  const [v, was, at] = [
    { zoom: 2, x: 10, y: 20 },
    { w: 300, h: 300 },
    { x: 0, y: 1, z: 0 },
  ];
  assert.deepEqual(map.resized(v, was, { w: 340, h: 280 }, at), { zoom: 2, x: 30, y: 20 }); // its foot: 276
  assert.deepEqual(map.resized(v, was, { w: 300, h: 250 }, at), { zoom: 2, x: 10, y: -6 });
  assert.deepEqual(map.resized(v, was, { w: 300, h: 250 }), v);
});
