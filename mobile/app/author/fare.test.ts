// A way to travel moved to a person paid in another money (turns.ts `fares`), pressed on a world the compiler reads.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { test } from 'node:test';
import { buttons, compiles, draw, files, label, open, page, press, take, undo } from '../tests/blankworld.ts'; // prettier-ignore

const { io } = await import('./build/roomedit.tsx');
const root = new URL('../../../cartridges/fast_travel_sampler/', import.meta.url);
const read = (rel = ''): [string, string][] =>
  readdirSync(new URL(rel, root)).flatMap((n) =>
    statSync(new URL(rel + n, root)).isDirectory()
      ? read(`${rel}${n}/`)
      : [[rel + n, readFileSync(new URL(rel + n, root), 'utf8')]],
  );
const FILES = ['transports/north_road.json', 'transports/south_road.json'];
const paid = () =>
  FILES.map((f) => JSON.parse(files().get(f)!)).map((d) => [d.recipient, d.currency]);

// Breaks: a press on another person that the compiler refuses, for their money or for the way back's. Red controls:
// `fares` without its currency; without `back`.
test('a way moved to a person paid in another money takes it, and its way back too, in one Undo', async () => {
  const world = new Map(read());
  const { resources } = JSON.parse(world.get('resources.json')!);
  world.set(
    'resources.json',
    JSON.stringify({ resources: { ...resources, shells: resources.coins } }),
  );
  const carter = JSON.parse(world.get('npcs/carter.json')!);
  world.set(
    'npcs/diver.json',
    JSON.stringify({
      ...carter,
      name: { prose: 'a diver' },
      keywords: ['diver'],
      resource_starts: { shells: 0 },
    }),
  );
  assert.equal(await open(world), '');
  page.at = `def:${FILES[0]}`;
  await press(buttons(await draw()).find((n) => label(n) === 'Edit what it is')!);
  await press(buttons(await draw()).find((n) => /recipient.* talk$/.test(n.key ?? ''))!);
  take();
  await press(buttons(await draw()).find((n) => /diver/.test(label(n)))!);
  assert.deepEqual(paid(), [['diver', 'shells'], ['diver', 'shells']]); // prettier-ignore
  assert.equal(await compiles(), '');
  await undo(
    io,
    take().map(([, , told]) => told.id),
  );
  assert.deepEqual(paid(), [['carter', 'coins'], ['carter', 'coins']]); // prettier-ignore
});
