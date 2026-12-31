// The toolbox showcase played at random through the real authority (docs/system/cartridge.md, Roam), its
// own CI leg. `bin/loka roam cartridges/toolbox_showcase --seed S --runs 1 --steps 300` plays seed S
// again and shrinks its break to a checkpoint.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Json } from '../src/foundation/canonical.ts';
import { encode, hash } from '../src/foundation/canonical.ts';
import { roamArtifact } from '../play/roam.ts';
import type { Run } from '../play/walk.ts';
import { read } from './read.ts';

const SHOWCASE = read('protocol/fixtures/toolbox_showcase_hash.json');

/** The showcase with `n` rules that answer every hour, each with a step an hour later: `n` jobs due
 * at one instant (loka-tf2yw.21). */
function crowded(n: number) {
  const c = JSON.parse(SHOWCASE.canonical);
  const { id: cartridge_id, version: cartridge_version } = c.manifest;
  const at = (kind: string, key: string) => `${cartridge_id}@${cartridge_version}:${kind}/${key}`;
  const fact = { cartridge_id, cartridge_version, kind: 'fact', key: 'tolls' };
  const value_type = { type: 'int', default: 0, minimum: 0, maximum: Number.MAX_SAFE_INTEGER };
  c.facts[at('fact', 'tolls')] = {
    version: 1,
    key: 'tolls',
    meaning: 'tolls',
    scopes: ['instance'],
    value_type,
  };
  for (let i = 0; i < n; i++)
    c.reactions[at('reaction', `toll_${i}`)] = {
      key: `toll_${i}`,
      on: { event: 'clock_hour' },
      after: 3600,
      steps: [{ op: 'fact.adjust', fact, amount: 1 }],
    };
  return { canonical: encode(c as Json), sha256: hash(c as Json) };
}

const pressed = new Set<string>();
function plays(bundle: { canonical: string; sha256: string }, seed: number, presses: number) {
  const run: Run = roamArtifact(bundle, { runs: 1, steps: presses, seed }).runsWalked[0]!;
  assert.equal(run.broke, undefined, `seed ${seed} press ${run.broke?.at}: ${run.broke?.why}`);
  assert.equal(run.presses, presses, `seed ${seed} stopped early`);
  for (const s of run.steps) if ('intent' in s) pressed.add(s.intent.action_key);
}

// Breaks: a button on offer that is refused (a shop row that ignores what bars the actor), a tick that
// faults, a throw, a page that differs after a reopen, a page with nothing to press.
for (const seed of [2, 5, 7, 10, 13])
  test(`seed ${seed} plays the showcase and nothing breaks`, () => plays(SHOWCASE, seed, 300));

// Break: jobs due at one instant fault the tick together, so the clock never moves again.
test('seed 1 plays a showcase with 65 hourly timers and nothing breaks', () =>
  plays(crowded(65), 1, 100));

// Break: the player stops reaching what it is there to press, and every seed passes on Look alone.
test('the seeds press the buttons that spend, fight, talk and carry', () => {
  const kinds = [
    'attack',
    'buy',
    'cast',
    'choose',
    'consume',
    'give',
    'move',
    'open',
    'sell',
    'wear',
  ];
  assert.deepEqual(
    kinds.filter((k) => !pressed.has(k)),
    [],
  );
});
