// What a save keeps of its old receipts (save.md, Receipts), on hand-built receipts: each reader of an
// older receipt, and the receipt it would miss. Real presses and faults are in old_receipts.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Accepted, World } from '../../../kernel/ts/src/runtime/decision.ts';
import { sqliteHost } from './__tests__/elapsed-host.test.ts';
import { chronicle } from './chronicle.ts';
import { combatLines } from './combat-lines.ts';
import { prune, sessionId } from './receipt-keep.ts';
import type { Story } from './save.ts';

const SCOPE = 'story/lineage/player';
const DAY = 86_400; // no calendar: the legacy day
// A fight is on: a bleed's or a bandage's line is the fight's now, and the World's after it.
const world = {
  character: 'player',
  body: 'body',
  state: { encounters: { on: { status: 'open', body_id: 'body' }, over: { status: 'closed' } } },
  cartridge: {
    world: { combat: { narration: { player_hit: 'strike' } } },
    bleeds: { hound: { narration: { tick: 'you.bleed' } } },
  },
} as unknown as World;

type Row = { id?: string; type?: string; response: object | string };
const says = (keys: string[], more: object = {}) => ({
  ...{ kind: 'accepted', outcome: 'waited', delta: { ops: [] }, events: [] },
  narration: keys.map((key) => ({ key })),
  ...more,
});
const ops = (...ops: object[]) => says([], { delta: { ops } });
const advance = (from: number, to: number) => ({ op: 'time.advance', from, to });
const opens = (encounter_id: string) => ({ op: 'encounter.open', encounter_id });
const event = (payload: object) => ({ events: [{ payload }] });
const refused = { kind: 'rejected', error: { code: 'not_here' } };
// A press after it, newer in every way a reader asks for the newest.
const press: Row = { id: sessionId(9), response: says(['item.dropped']) };
const silent = (n: number): Row[] => Array.from({ length: n }, () => ({ response: refused }));

/** A save each of whose commits wrote one of `rows`, and the ordinals still in it. */
function played(rows: Row[]) {
  const { db, sql } = sqliteHost();
  sql.exec(`CREATE TABLE receipt (scope TEXT NOT NULL, invocation_id TEXT NOT NULL, command_id TEXT NOT NULL,
    command TEXT NOT NULL, revision INTEGER NOT NULL, response TEXT NOT NULL,
    PRIMARY KEY (scope, invocation_id), UNIQUE (scope, command_id)) STRICT`);
  const insert = sql.prepare('INSERT INTO receipt VALUES (?, ?, ?, ?, ?, ?)');
  sql.exec('BEGIN');
  rows.forEach(({ id, type = 'elapsed', response }, n) => {
    const text = typeof response === 'string' ? response : JSON.stringify(response);
    const command = JSON.stringify({ payload: { type } });
    insert.run(SCOPE, id ?? `other-${n}`, `c${n}`, command, n, text);
    prune(db, world, SCOPE);
  });
  sql.exec('COMMIT');
  const left = sql.prepare('SELECT rowid - 1 AS n FROM receipt ORDER BY rowid').all();
  return { db, sql, left: left.map((r) => r.n as number) };
}
/** Is `row` there once 1,000 receipts came after it, `after` the first of them? */
const stays = (row: Row, after: Row[] = [press]) =>
  played([row, ...after, ...silent(1000 - after.length)]).left.includes(0);

// Breaks: the window is one off, or a receipt inside it goes.
test('a receipt no reader needs stays while 999 are newer and goes with the 1,000th', () => {
  const row = { response: ops(advance(0, 600)) };
  assert.equal(played([row, press, ...silent(998)]).left.length, 1000);
  assert.deepEqual(played([row, press, ...silent(999)]).left[0], 1);
  assert.equal(played([row, press, ...silent(999)]).left.length, 1000);
});

const died = (more: object = {}) => event({ type: 'entity_died', ...more });
// Each line: the receipt, what comes after it (else `press`), and whether it stays; the break is a
// reader that misses it (stays) or a save that grows with every such receipt (goes).
const cases: [string, boolean, Row, Row[]?][] = [
  ['a refusal', false, { response: refused }],
  // The Chronicle.
  ['a line of the story', true, { response: says(['maud.leaves']) }],
  ['a routine line and a talk prompt', false, { response: says(['item.taken', 'dialogue.maud.prompt']) }], // prettier-ignore
  ["a round's lines", false, { response: says(['strike'], event({ type: 'attack_result' })) }],
  ['a bleed line, told while a fight is on', true, { response: says(['you.bleed']) }],
  ['a bandage in the fight now on', true, { response: says(['wrapped'], { outcome: 'bandaged', encounter_id: 'on' }) }], // prettier-ignore
  ['an hour into a new day', true, { response: ops(advance(DAY - 1, DAY)) }],
  ['an hour inside a day', false, { response: ops(advance(DAY, 2 * DAY - 1)) }],
  // The Combat page's opener.
  ['the opener of the fight now on', true, { response: ops(opens('on')) }],
  ['the opener of a fight that is over', false, { response: ops(opens('over')) }],
  // A release refuses a save with an accepted cheat.
  ['an accepted cheat', true, { type: 'dev_set_level', response: ops() }],
  ['a refused cheat', false, { type: 'dev_set_level', response: refused }],
  // The narration a reopen shows again: the newest that speaks, however old.
  ['the last to speak', true, { response: says(['item.taken']) }, [{ response: ops() }]],
  ['the last to speak, a Take maybe from a corpse', true, { response: says([], { outcome: 'taken' }) }, [{ response: ops() }]], // prettier-ignore
  ['the last to speak, before a Take', true, { response: says(['item.dropped']) }, [{ response: says([], { outcome: 'taken' }) }]], // prettier-ignore
  ["the player's death, with no line", true, { response: says([], died()) }, [{ response: ops() }]],
  ["an NPC's death, with no line", false, { response: says([], died({ victim_definition: 'rat' })) }, [{ response: ops() }]], // prettier-ignore
  // The next press's id follows the newest press's.
  ['the newest press, refused', true, { id: '00000000-0000-4000-8000-0000000000af', response: refused }, []], // prettier-ignore
  ['a press before the newest', false, { id: sessionId(8), response: refused }],
  // The open's newest accepted receipt, behind 1,000 refusals.
  ['the newest accepted', true, { response: ops() }, []],
  // A damaged receipt never stops the press that would judge it.
  ['one that is not JSON', true, { response: '{' }],
  ['one that is no decision', true, { response: { kind: 'accepted' } }],
];
for (const [name, kept, row, after] of cases)
  test(`${name} ${kept ? 'stays' : 'goes'}`, () => assert.equal(stays(row, after), kept));

// Breaks: a bandage tied in the fight now on speaks in the room's log, or one from an earlier fight in this one's.
test("a bandage's line is the fight's while that fight is on", () => {
  const tied = (encounter_id: string, ever?: boolean) => {
    const d = says(['wrapped'], { outcome: 'bandaged', encounter_id }) as never as Accepted;
    return combatLines(world, d, d.narration!, ever);
  };
  assert.deepEqual([tied('on'), tied('over'), tied('on', true)], [[0], [], []]);
});

// Breaks: a storage error while judging the old receipt is taken for a damaged one, and the press commits.
test('a storage error stops the commit', () => {
  const { db } = played([{ response: refused }, press, ...silent(998)]);
  const failing = Object.assign(Object.create(db), {
    runSync: () => {
      throw new Error('disk I/O error');
    },
  });
  db.execSync("INSERT INTO receipt SELECT scope, 'last', 'last', command, revision, response FROM receipt WHERE rowid = 1"); // prettier-ignore
  assert.throws(() => prune(failing, world, SCOPE), /disk I\/O/);
});

// Breaks: an entry's day counts only the advances still there, so a dropped day change puts it on an
// earlier day. By hand: 0 -> 300,000 is day 4 (3 * 86,400 = 259,200), as a dev clock skip of days in
// one step; the hours after it cross 345,600 into day 5 at the 13th (300,000 + 13 * 3,600 = 346,800).
test("the Chronicle's days hold over a jump of days and the silent hours after it", () => {
  const hours = (from: number, n: number): Row[] =>
    Array.from({ length: n }, (_, i) => ({
      response: ops(advance(from + i * 3600, from + (i + 1) * 3600)),
    }));
  const rows = [
    { response: says(['A']) },
    { response: ops(advance(0, 300_000)) },
    { response: says(['B']) },
    ...hours(300_000, 12),
    { response: says(['C']) },
    ...hours(343_200, 1),
    { response: says(['D']) },
    ...hours(346_800, 2400),
    { response: says(['E']) }, // 346,800 + 8,640,000 = 8,986,800: 104.01 days
  ];
  const { db, left } = played(rows);
  const told = chronicle({
    db,
    meta: { lineage_id: 'lineage' },
    fresh: { state: { clock: 0 } },
    world,
  } as unknown as Story);
  assert.deepEqual(
    told.map((e) => [e.record.lines[0]!.key, e.day]),
    [['A', 1], ['B', 4], ['C', 4], ['D', 5], ['E', 105]], // prettier-ignore
  );
  // Of the 1,419 older than the window: A, B, C, D, the jump, the 13th hour and the 58 later days begun.
  assert.equal(left.length, 1000 + 6 + 58);
});
