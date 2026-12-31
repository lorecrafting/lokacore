// The random player (sim_roam.test.ts) on the worlds that move a creature or the player in a way the
// toolbox showcase does not: a hunt, a crow, a band on the clock, a patrol, an escort, an expedition, a
// boat, a mount, water. It compiles them, so it runs in the `kernel` job, not the `sim (roam)` leg.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { roam } from '../play/roam.ts';

// Break (loka-t8yic): the open refuses a sound save, for where one of these left somebody.
for (const world of [
  'tracks',
  'shoo',
  'settle',
  'patrol',
  'escort',
  'expedition',
  'fast_travel',
  'mount',
  'water',
])
  test(`seed 1 plays ${world}_sampler and nothing breaks`, () => {
    const source = fileURLToPath(new URL(`../../../cartridges/${world}_sampler`, import.meta.url));
    const run = roam(source, { runs: 1, steps: 300, seed: 1 }).runsWalked[0]!;
    assert.equal(run.broke, undefined, `press ${run.broke?.at}: ${run.broke?.why}`);
    assert.equal(run.presses, 300, 'stopped early');
  });
