// protocol/invariants.json says where a check by each id runs (invariant.schema.json
// implemented_in): `typescript` when runtime/invariants.ts check (an observation) or
// runtime/invariants_world.ts holds (a world) knows the id, `none` when neither does.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { InvariantEntry } from '../src/contracts.gen.ts';
import type { World } from '../src/index.ts';
import { check } from '../src/runtime/invariants.ts';
import { holds } from '../src/runtime/invariants_world.ts';
import { read } from './read.ts';

const registry: InvariantEntry[] = read('protocol/invariants.json');

// An unknown id throws `unknown invariant <id>`; a known check given an empty observation or
// world returns, or throws something else.
const knows = (f: () => unknown) => {
  try {
    f();
  } catch (e) {
    return !(e instanceof Error && e.message.startsWith('unknown invariant'));
  }
  return true;
};
const misplaced = (entries: InvariantEntry[]) =>
  entries.flatMap(({ id, implemented_in }) => {
    const runs = knows(() => check(id, {})) || knows(() => holds(id, {} as World));
    const where = runs ? 'typescript' : 'none';
    return implemented_in === where ? [] : [[id, where]];
  });

// Breaks: a registered invariant loses its check, or a check is added and its entry still says none.
test("each invariant's implemented_in names where a check by its id runs", () => {
  assert.deepEqual(misplaced(registry), []);
});

// Breaks: the test above accepts a planned invariant marked checked, or a checked one marked none.
test('the placement check catches an entry on either wrong side', () => {
  const as = (id: string, implemented_in: InvariantEntry['implemented_in']) => ({
    ...registry.find((e) => e.id === id)!,
    implemented_in,
  });
  assert.deepEqual(
    misplaced([
      as('retry_replays_receipt', 'typescript'),
      as('exits_resolve', 'none'),
      as('no_last_writer_wins', 'none'),
    ]),
    [
      ['retry_replays_receipt', 'none'],
      ['exits_resolve', 'typescript'],
      ['no_last_writer_wins', 'typescript'],
    ],
  );
});
