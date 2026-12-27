// The translator (kernel/ts/elixir) and bin/rules_replay.exs, on a fixture that has one function for
// each kind of JavaScript the kernel uses. The answers are written here by hand, so a construct that
// is wrong the same way in both languages shows too. The kernel itself: bin/rules_elixir.sh.
// mutate-covers: kernel/ts/elixir
// mutate-covers: lib/loka/rules
// mutate-covers: lib/loka/rules.ex
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, test } from 'node:test';
import * as constructs from './elixir_fixture/constructs.ts';

const root = resolve(import.meta.dirname, '../../..');
const dir = mkdtempSync(join(tmpdir(), 'loka-elixir-'));
after(() => rmSync(dir, { recursive: true, force: true }));

function run(command: string, args: string[]) {
  const r = spawnSync(command, args, { cwd: root, encoding: 'utf8' });
  return { status: r.status, out: r.stdout + r.stderr };
}

const translate = (entry: string) =>
  run('node', [
    'kernel/ts/elixir/main.ts',
    join(dir, entry),
    'kernel/ts/test/elixir_fixture',
    entry,
  ]);

/** Replays a recording of the fixture's functions giving these answers. */
function replay(name: string, answers: { [f: string]: unknown }) {
  const recorded = join(dir, name);
  mkdirSync(recorded);
  const lines = Object.entries(answers).flatMap(([f, answer], id) => [
    ['value', id, answer],
    ['call', `constructs ${f}`, [], { ok: id }, 0],
  ]);
  writeFileSync(join(recorded, 'a.ndjson'), lines.map((l) => `${JSON.stringify(l)}\n`).join(''));
  const script = [
    'run',
    '--no-start',
    'bin/rules_replay.exs',
    join(dir, 'constructs.ts'),
    recorded,
  ];
  return run('mise', ['exec', '--', 'mix', ...script]);
}

const ANSWERS: { readonly [f in keyof typeof constructs]: unknown } = {
  early: ['y', 'none'],
  branches: ['zero', 'one', 'many!'],
  loops: [7, 6, ['9', '10', 'z', 'a']],
  growing: [
    [3, 2, 1, 0],
    ['a', 'aa', 'aaa'],
    [
      [1, 'x'],
      [2, 'x1'],
      [3, 'x12'],
    ],
    3,
    true,
  ],
  switches: ['few', 'few', 'two+', '+', 'lots'],
  order: [
    ['1', '2', 'amy', 'new', 'zed'],
    [
      ['1', 4],
      ['2', 0],
      ['amy', 9],
      ['new', 3],
      ['zed', 5],
      ['bob', 1],
    ],
    { 1: 4, 2: 0, new: 3, zed: 5 },
    [4, 0, 5, 3],
    2,
  ],
  sharing: [{ n: 6, seen: ['a', 'b'] }, true, 1, { x: ['1', '2'] }, false],
  arrays: [
    ...[[5, 70, 8, 9], [1, 2, 5, 10], [1, 10, 2, 5], [1, 10], 2, 0],
    ...[[8, 9], [70], 9, 2, false, [5, 70, 8, 9, 1, 2]],
    ...[1, true, '5-70-8-9', 113, [1, 2, 3], [70, 1, 8, 2, 9, 3], [8, 9], [true, false], 9],
  ],
  empties: [
    ...['no', -1, 'null', true, true, 'or', null, false, 'undefined', 'undefined', 'null'],
    ...[true, false, true, { kept: 1 }],
  ],
  numbers: [
    ...[3.5, 3, -1, -4, 2, 4, 'inf', 3, -1, 15, 4, -2147483648, 15, 7],
    ...[false, false, 12, false, 'ff', '0.5', '3x', false, 3, 1, 9],
  ],
  texts: [
    ...[5, 'ñ', 'z', 'A', 4, false, true, '007', ['a', 'b', 'c'], 'x-b-x', 'x', 'ab', 'AB'],
    ...[true, true, false, true, 'v', 'quote " slash \\ hash #{x} line \n'],
  ],
  errors: [['ok', 0], 'one', 'two'],
  functions: [120, 3, 5, 6, 'b', 'y', 'dflt', 2, 1, 6],
};

test('each kind of JavaScript answers the same in Elixir', () => {
  const answers = Object.fromEntries(Object.entries(constructs).map(([k, f]) => [k, f()]));
  assert.deepEqual(JSON.parse(JSON.stringify(answers)), ANSWERS);
  const made = translate('constructs.ts');
  assert.equal(made.status, 0, made.out);
  const same = replay('same', ANSWERS);
  assert.equal(same.status, 0, same.out);
  assert.match(same.out, /2 modules, 1 recordings, 0 with a difference/);

  const wrong = replay('wrong', { ...ANSWERS, sharing: [{ n: 6, seen: ['a', 'c'] }, true, 1, {}] });
  assert.equal(wrong.status, 1, wrong.out);
  assert.match(wrong.out, /constructs sharing differs: \[\]\.seen\[\] is "b", not "c"/);
  assert.equal(replay('empty', {}).status, 1, 'a recording with no call is no comparison');
});

test('JavaScript that has no Elixir is named, and nothing passes', () => {
  const { status, out } = translate('refused.ts');
  assert.equal(status, 1, out);
  for (const line of [
    'refused.ts:2 a module variable is changed',
    'refused.ts:5 no Elixir for finally',
    'refused.ts:11 no Elixir for this global: Date.now()',
    'refused.ts:12 no Elixir for string.normalize',
  ])
    assert.ok(out.includes(line), `${line}\nnot in\n${out}`);
});
