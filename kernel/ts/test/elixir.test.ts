// The translator (kernel/ts/elixir) and bin/rules_replay.exs, on a fixture that has one function for
// each kind of JavaScript the kernel uses. The answers are written here by hand, so a construct that
// is wrong the same way in both languages shows too. The kernel itself: bin/rules_elixir.sh.
// mutate-covers: elixir
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, test } from 'node:test';
import * as constructs from './elixir_fixture/constructs.ts';
import * as shared from './elixir_fixture/shared.ts';

const root = resolve(import.meta.dirname, '../../..');
const dir = mkdtempSync(join(tmpdir(), 'loka-elixir-'));
after(() => rmSync(dir, { recursive: true, force: true }));

function run(command: string, args: string[]) {
  const r = spawnSync(command, args, { cwd: root, encoding: 'utf8' });
  return { status: r.status, out: r.stdout + r.stderr };
}

type Answers = { readonly [f: string]: unknown };

const translate = (entry: string) =>
  run('node', [
    'kernel/ts/elixir/main.ts',
    join(dir, entry),
    'kernel/ts/test/elixir_fixture',
    entry,
  ]);

/** Replays recordings of a fixture's functions giving these answers. */
function replay(name: string, recordings: Answers[], fixture = 'constructs') {
  const recorded = join(dir, name);
  mkdirSync(recorded);
  recordings.forEach((answers, i) => {
    const lines = Object.entries(answers).flatMap(([f, answer], id) => [
      ['value', id, answer],
      ['call', `${fixture} ${f}`, [], { ok: id }, 0],
    ]);
    const text = lines.map((l) => `${JSON.stringify(l)}\n`).join('');
    writeFileSync(join(recorded, `${i}.ndjson`), text);
  });
  const script = [
    'run',
    '--no-start',
    'bin/rules_replay.exs',
    join(dir, `${fixture}.ts`),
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
  switches: ['few', 'few', 'two+', '+', 'lots', 'a', 'b'],
  order: [
    ['1', '2', 'amy', 'new', 'zed'],
    ['b', '2x', 'a'],
    [
      ['b', 2],
      ['a', 3],
    ],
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
  sharing: [{ n: 6, seen: ['a', 'b'] }, true, 1, { x: ['1', '2'] }, false, 2],
  arrays: [
    ...[[5, 70, 8, 9], [1, 2, 5, 10], [1, 10, 2, 5], [1, 10], 2, 0],
    ...[[8, 9], [70], 9, 2, false, [5, 70, 8, 9, 1, 2]],
    ...[
      1,
      true,
      '5-70-8-9',
      113,
      [1, 2, 3],
      [[true, false], [['k']], [true, false]],
      [70, 1, 8, 2, 9, 3],
      [8, 9],
      [true, false],
      9,
    ],
  ],
  grouped: [
    [
      ['a', [1, 3]],
      ['b', [2]],
    ],
    ...[[8], [7], [0, 1, 9], [1, 3], [2], { a: 1, b: 2 }, [2, 1, 0], []],
  ],
  identities: [
    ...[1, true, false, false, false, -1, 2, 0, 2, 1, [1, true], [-1, true], false],
    ...[
      true,
      false,
      true,
      false,
      2,
      [3, 2],
      3,
      true,
      true,
      1,
      true,
      false,
      true,
      false,
      2,
      [true, true, true, true],
      [3, 'q', 2, 'q', 'object', 'string'],
    ],
  ],
  missing: [
    ...[0, ['yes', 'no', 'no'], 'undefined', 'or', true, 1, 'NaN', 'NaN', false, 'NaN', 'NaN'],
  ],
  assigning: [
    ...[7, 14, 14, 14, [0, 7, 1, 9, 1], { zero: 8, one: 9, list: [3, 4] }],
    ...[[5, 6], [7, 8], 'a1', 7, 8],
  ],
  made: [
    ...[
      [1, 2],
      { a: 1, b: 2 },
      [1, 3, 4],
      [1, 2, 3],
      ['a', 'b', 'c'],
      [5, 6],
      [7, 8],
      [1, 2, 9],
      [9],
      1,
      1,
      [2, 3],
      7,
    ],
  ],
  untyped: [2, 3, 'b', 'd', true, true, 4, 1],
  empties: [
    ...['no', -1, 'null', true, true, 'or', null, false, 'undefined', 'undefined', 'null'],
    ...[true, false, true, { kept: 1 }],
  ],
  numbers: [
    ...[3.5, 3, -1, -4, 2, 4, 'inf', 3, -1, 15, 4, -2147483648, 1, 15, 15, 7],
    ...[false, false, true, false],
    ...['0', '1.5', '12', '31', '16', '1000', '0.5', '5', 'NaN', 'NaN', '-2', '-Infinity'],
    ...[true, 'x', '1', false, true, true, -1, 9, -2],
    ...['no', 'yes'],
    ...['ff', '0.5', '3x', false, 3, 1, 9],
  ],
  texts: [
    ...[5, 'ñ', 'z', 'A', 4, false, true, '007', ['a', 'b', 'c'], 'x-b-x', 'x', 'ab', 'AB'],
    ...[
      true,
      true,
      false,
      true,
      'v',
      '{n} $!',
      'none',
      'ας',
      ['a', 'b', 'c'],
      'x',
      false,
      ['a', 'b'],
      true,
      true,
    ],
    ...[false, true, false, 'quote " slash \\u0041 hash #{x} line \n'],
  ],
  errors: [['ok', 0], 'one', 'two', [false, 'lost']],
  functions: [1, 10, 6, 'undefined', 120, 3, 5, 6, 'b', 'y', 'dflt', 2, 1, 6],
};

test('each kind of JavaScript answers the same in Elixir', () => {
  const answers = Object.fromEntries(Object.entries(constructs).map(([k, f]) => [k, f()]));
  assert.deepEqual(JSON.parse(JSON.stringify(answers)), ANSWERS);
  const made = translate('constructs.ts');
  assert.equal(made.status, 0, made.out);
  const same = replay('same', [ANSWERS]);
  assert.equal(same.status, 0, same.out);
  assert.match(same.out, /2 modules, 1 recordings, 0 with a difference/);

  const wrong = replay('wrong', [
    { ...ANSWERS, sharing: [{ n: 6, seen: ['a', 'c'] }, true, 1, {}] },
  ]);
  assert.equal(wrong.status, 1, wrong.out);
  assert.match(wrong.out, /constructs sharing differs: \[\]\.seen\[\] is "b", not "c"/);
  assert.equal(replay('empty', [{}]).status, 1, 'a recording with no call is no comparison');
});

test('a change to what something else holds raises, and is never lost', () => {
  const answers = Object.fromEntries(Object.entries(shared).map(([k, f]) => [k, f()]));
  assert.deepEqual(answers, {
    kept: [3, 1, 2],
    sorted: [1, 3],
    either: [3, 1, 2],
    reversed: { a: [2, 1] },
    assigned: [{ x: 1 }, { x: 1 }],
    called: [1, 2],
    perhaps: [3, 1, 2],
    swapped: [1, 2],
    flagged: true,
    remembered: [1, 2],
    stored: [1, 2],
    passed: [3, 1, 2],
  });
  const made = translate('shared.ts');
  assert.equal(made.status, 0, made.out);
  const each = Object.entries(answers).map(([f, answer]) => ({ [f]: answer }));
  const { out } = replay('shared', each, 'shared');
  for (const f of Object.keys(answers))
    assert.match(
      out,
      new RegExp(`shared ${f} differs: raised .*(FunctionClauseError|a WeakMap keeps)`),
    );
});

test('JavaScript that has no Elixir is named, and nothing passes', () => {
  const { status, out } = translate('refused.ts');
  assert.equal(status, 1, out);
  for (const line of [
    'refused.ts:2 a module variable is changed',
    'refused.ts:5 no Elixir for finally',
    'refused.ts:11 no Elixir for this global: Date.now()',
    'refused.ts:12 no Elixir for string.normalize',
    'refused.ts:13 no Elixir for PrefixUnaryExpression',
    'refused.ts:14 no Elixir for this assignment',
    'refused.ts:15 no Elixir for this class',
    'refused.ts:17 no Elixir to know a constant object by identity',
    'refused.ts:18 no Elixir to know a constant object by identity',
    'refused.ts:19 no Elixir for this global: Math.PI',
    'refused.ts:20 no Elixir for AsteriskAsteriskToken',
    'refused.ts:22 no Elixir for LabeledStatement',
    'refused.ts:25 no Elixir for finally',
    'refused.ts:35 no Elixir for a try that leaves a loop',
    'refused.ts:45 default is not the last case',
    'refused.ts:52 no Elixir for what a module does as it loads',
    'refused.ts:53 no Elixir for what a module does as it loads',
    'refused.ts:55 no Elixir for a class but an error of one code',
    'refused.ts:62 no Elixir for this of a match',
    'refused.ts:63 no Elixir for this of a match',
  ])
    assert.ok(out.includes(line), `${line}\nnot in\n${out}`);
});
