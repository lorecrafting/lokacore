import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { DeltaOp } from '../src/contracts.gen.ts';
import { type Due, enqueue, joinEarlier } from '../src/runtime/proposal_hours.ts';

const done = (job_id: string, writer_group: number) =>
  ({ op: 'job.complete', job_id, writer_group }) as unknown as DeltaOp;

// Breaks: the target index keeping only a target's latest position whatever its group, so of two
// earlier writers of X (groups 1 and 2), a later run joins only the second.
test('a later run joins every earlier writer group of its target', () => {
  const all = [done('x', 1), done('x', 2)];
  joinEarlier(all, { next: 0, at: new Map() }, [done('x', 3)], 3, []);
  assert.deepEqual(
    all.map((o) => o.writer_group),
    [3, 3],
  );
});

// Breaks: a drain step appended or inserted out of the drain's order (due time, kind, definition key,
// job id), so what falls due earlier, or stands before it at one instant, runs after a queued one (loka-kgd.152).
test('enqueue keeps the drain in order of due time, kind, key and id', () => {
  const due: Due = [];
  const row = (kind: string, key: string) => ({ job: { kind, key } }) as Due[number][1]['row'];
  for (const [id, due_time, kind, key] of [
    ['a', 200, 'reaction', 'a'],
    ['b', 200, 'npc', 'b'],
    ['d', 200, 'npc', 'a'],
    ['e', 100, 'reaction', 'b'],
    ['c', 200, 'npc', 'a'],
    ['f', 300, 'wake', 'a'],
  ] as const)
    enqueue(due, [id, { due_time, row: row(kind, key) }]);
  assert.equal(due.map(([id]) => id).join(''), 'ecdbaf');
});
