// The Combat and Schedule blocks' writes and reads (kernel/ts/play/blocks.ts).
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { Ajv2020 } from 'ajv/dist/2020.js';
import {
  addCase,
  addHour,
  fightOf,
  fightsShown,
  NOT_TARGET,
  NO_TARGETS,
  rehour,
} from '../play/blocks.ts';
import { added, allowed, engaging, pickKind } from '../play/card.ts';

const ROOT = join(import.meta.dirname, '../../..');
const read = (f: string) => JSON.parse(readFileSync(join(ROOT, f), 'utf8'));
const defs = read('schemas/source/defs.schema.json').$defs;
const stub = read('schemas/source/npcs.schema.json');
const npcs = { ...stub, $ref: stub.$ref.replace(/^defs\.schema\.json/, ''), $defs: defs };
const warden = read('cartridges/toolbox_showcase/areas/low_wardle/npcs/warden.json');

// Break: an hour the compiler refuses is written (calendar.ex schedules/3: not below hours_per_day;
// SCHEMA: not a whole number; 24 with no calendar), a moved hour overwrites another, or the move loses rows.
test('an hour moves to a free whole hour below the day, keeping its value', () => {
  const s = { '8': 'gate', '13': 'green' };
  assert.deepEqual(rehour(s, '8', '9', 24), { '9': 'gate', '13': 'green' });
  assert.deepEqual(rehour(s, '8', '23', 24), { '23': 'gate', '13': 'green' });
  assert.deepEqual(rehour(s, '8', '0', 24), { '0': 'gate', '13': 'green' });
  assert.deepEqual(rehour(s, '8', '8', 24), s); // the same hour, retyped
  assert.equal(typeof rehour(s, '8', '24', 24), 'string');
  assert.equal(typeof rehour(s, '8', '13', 24), 'string');
  for (const bad of ['', '8.5', '08', '-1', 'x'])
    assert.equal(typeof rehour(s, '8', bad), 'string');
  assert.equal(typeof rehour(s, '8', '24'), 'string'); // no calendar: the compiler's 24
  assert.deepEqual(rehour(s, '8', '23'), { '23': 'gate', '13': 'green' });
});

// Break: a new case after the room for when none holds, which the compiler refuses in the middle; or a last case that depends.
test('a new case stands before the last, which is for when none before it holds', () => {
  const [fog, always] = [
    { op: 'fact_compare', fact: 'fog', equals: true },
    { op: 'all', items: [] },
  ];
  const loft = { room: 'loft', when: fog };
  assert.deepEqual(addCase([loft, 'hall']), [loft, { room: 'hall', when: always }, 'hall']);
  const walk = { room: 'hall', walks: true };
  assert.deepEqual(addCase([walk]), [{ room: 'hall', when: always }, walk]);
  assert.deepEqual(addCase([loft]), [loft, 'loft']);
  assert.deepEqual(addCase([]), ['']);
});

// Break: a line to attack with given to someone who never attacks, which the compiler refuses (standing.ex `bad?`), or
// guessed for one whose parent may hold the rest.
test('only a hostile person who fights is given words as they attack', () => {
  const [hostile, attack] = [{ op: 'all', items: [] }, { chance: 50 }];
  const line = { hostile, engage: { prose: '~' } };
  assert.deepEqual(engaging({ attack, disposition: { hostile } }), { attack, disposition: line });
  for (const doc of [
    { disposition: { hostile } },
    { attack, disposition: { friendly: hostile } },
    { attack, disposition: { hostile, arrest: { to: 'cell' } } },
    { attack, unattackable: true, disposition: { hostile } },
    { attack, extends: 'thug', disposition: { hostile } },
    { attack, disposition: { hostile, engage: { prose: 'Ha!' } } }, // written: never overwritten
  ])
    assert.equal(engaging(doc), doc);
  // Break: one made calm still set to attack when they walk in, which the compiler refuses (`arrivals`).
  const comes = { attacks_on_arrival: true, friendly: hostile };
  assert.deepEqual(engaging({ attack, disposition: { ...comes, engage: { prose: 'Ha!' } } }), {
    attack,
    disposition: { friendly: hostile, engage: { prose: 'Ha!' } },
  });
  assert.deepEqual(engaging({ attack, disposition: comes }), {
    attack,
    disposition: { friendly: hostile },
  });
});

// Break: the add overwrites a present hour, invents a room, or runs past the day's last hour.
test("an added hour is the first free one, at the NPC's own room", () => {
  assert.deepEqual(addHour({}, 'gate', 24), { '0': 'gate' });
  assert.deepEqual(addHour({ '0': 'a', '2': 'b' }, 'gate', 24), {
    '0': 'a',
    '2': 'b',
    '1': 'gate',
  });
  assert.equal(addHour({ '0': 'a', '1': 'b' }, 'gate', 2), undefined);
  assert.equal(addHour({}, undefined, 24), undefined);
  assert.equal(addHour({}, '', 24), undefined);
  const day = Object.fromEntries(Array.from({ length: 24 }, (_, h) => [String(h), 'a']));
  assert.equal(addHour(day, 'gate'), undefined); // no calendar: the compiler's 24
});

// Break: a block's write leaves the NPC schema (the compiler's SCHEMA_VIOLATION): an hour, a moved
// hour, or the menu's schedule and attack adds on the showcase warden.
test("the blocks' writes keep the showcase warden a valid NPC", () => {
  const validate = new Ajv2020({ strict: false }).compile(npcs);
  const { daily_schedule: schedule, attack: _a, ...bare } = warden;
  const docs = {
    added: { ...warden, daily_schedule: addHour(schedule, warden.room, 24) },
    moved: { ...warden, daily_schedule: rehour(schedule, '13', '15', 24) },
    schedule: added(bare, 'daily_schedule', defs, 'source.NpcDefinition'),
    attack: added(bare, 'attack', defs, 'source.NpcDefinition'),
  };
  for (const [what, doc] of Object.entries(docs)) {
    assert.ok(validate(doc), `${what}: ${JSON.stringify(validate.errors)}`);
  }
});

// Break: the Combat block shows another target's numbers (a population of the same key, or a key
// that only ends like it), or hides why the report did not run.
test("an NPC's fight rows are its own target's", () => {
  const t = (target: string) => ({
    target,
    rating: { first_win_level: 1, first_win_build: null },
    cells: [],
  });
  const report = {
    report: {
      seeds: 1,
      rounds: 1,
      targets: [t('c@1:npc/old_warden'), t('c@1:population/warden'), t('c@1:npc/warden')],
    },
  };
  assert.deepEqual(fightOf(report, 'warden'), t('c@1:npc/warden'));
  assert.equal(fightOf(report, 'rat'), undefined);
  assert.equal(fightOf({ why: 'no world' }, 'warden'), 'no world');
  // Break: a weapon shown one NPC's rows, an NPC every target, a missing target or an empty world
  // shown nothing, or a failed run's reason dropped (Build's Combat block).
  assert.deepEqual(fightsShown(report, 'warden', false), t('c@1:npc/warden'));
  assert.equal(fightsShown(report, 'rat', false), NOT_TARGET);
  assert.deepEqual(fightsShown(report, 'warden', true), report.report.targets);
  assert.equal(fightsShown({ report: { ...report.report, targets: [] } }, 'x', true), NO_TARGETS);
  assert.equal(fightsShown({ why: 'no world' }, 'warden', true), 'no world');
});

// Break: the add menu offers a block's field the compiler refuses (skills.ex weapon: a weapon names
// a skill and is wielded; calendar.ex template_schedules: a spawn template has no schedule), or an
// hour's own room key (a lone room, a case list's fallback) loses the room picker's kind.
test("a block's fields are offered only where they compile", () => {
  assert.deepEqual(allowed('items', ['weapon'], { skill: 1 }, { slot: 'wield' }), ['weapon']);
  assert.deepEqual(allowed('items', ['weapon'], { skill: 1 }, { slot: 'body' }), []);
  assert.deepEqual(allowed('items', ['weapon'], {}, { slot: 'wield' }), []);
  const sched = { schedule: 1 };
  assert.deepEqual(allowed('npcs', ['daily_schedule'], sched, {}), ['daily_schedule']);
  assert.deepEqual(allowed('npcs', ['daily_schedule'], sched, { spawn_template: true }), []);
  assert.equal(pickKind(['daily_schedule', '8', '1']), 'room');
});

test("the showcase warden given an attack and a moved, added hour by the card's adds compiles", () => {
  // Breaks: the attack's add (card.ts minimal) or the Schedule block's writes (blocks.ts addHour,
  // rehour) leave a value the compiler refuses, past the schema (the test above reads the schema).
  const dir = mkdtempSync(join(tmpdir(), 'loka-blocks-'));
  const copy = join(dir, 'showcase');
  cpSync(join(ROOT, 'cartridges/toolbox_showcase'), copy, { recursive: true });
  const file = join(copy, 'areas/low_wardle/npcs/warden.json');
  const { attack: _a, daily_schedule: _s, ...bare } = JSON.parse(readFileSync(file, 'utf8'));
  const npc = ['attack', 'daily_schedule'].reduce(
    (doc, f) => added(doc, f, defs, 'source.NpcDefinition')!,
    bare,
  );
  const hour = addHour(npc.daily_schedule as Record<string, unknown>, npc.room)!;
  npc.daily_schedule = rehour(addHour(hour, npc.room)!, '0', '23');
  writeFileSync(file, JSON.stringify(npc));
  const compiled = spawnSync(
    'mix',
    ['loka.compile', copy, join(dir, 'showcase.json'), '--allow-placeholders'],
    { cwd: ROOT, encoding: 'utf8' },
  );
  rmSync(dir, { recursive: true });
  assert.equal(compiled.status, 0, compiled.stdout + compiled.stderr);
});
