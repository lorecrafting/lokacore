// size: allow 530, every break of the fit shares one played save and its hand-checked ids
// A save opens in a release with other rules that carries it, or is refused with nothing written (docs/system/save.md,
// When the rules changed; loka-tf2yw.22), on real files and real SQLite, and with the process killed at each step.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import {
  copyFileSync,
  existsSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test, type TestContext } from 'node:test';
import { fileURLToPath } from 'node:url';
import { presses } from '../../../kernel/ts/play/press.ts';
import { id } from '../../../kernel/ts/src/foundation/id_source.ts';
import { NIL } from '../../../kernel/ts/src/runtime/fresh.ts';
import { rulesHash } from '../../../kernel/ts/src/content/cartridge.ts';
import { INSTALLED } from '../../../kernel/ts/src/index.ts';
import { gen } from '../../../kernel/ts/test/sim.ts';
import type { GameView } from '../../../kernel/ts/src/contracts.gen.ts';
import { read } from '../../../kernel/ts/test/read.ts';
import { day, launch, names, type App } from './__tests__/app-host.test.ts';
import { dreamHost } from './__tests__/dream-host.test.ts';
import { bundled, elapsedBundle, sqliteHost } from './__tests__/elapsed-host.test.ts';
import type { Carried } from './fit.ts';
import { cartridgeOf, CONTEXT, openGame, type Bundled } from './session.ts';

const START = new Date(2027, 0, 1, 12).getTime();
const LATER = START + 600_000; // 30,000 on the game's clock: the ferry's 64,800 becomes 94,800, 2:20 of day 2

const ferry = elapsedBundle() as Bundled;
const rules = (b: Bundled) => rulesHash(cartridgeOf(b));
const carry = (from: Bundled, into: Bundled, entry: Partial<Carried> = {}): Bundled => ({
  ...into,
  carries: [
    { rules_hash: rules(from), kernel_api: INSTALLED.kernel_api, into: rules(into), ...entry },
  ],
});
const edited = (from: Bundled, edit: (c: any, ref: Ref) => void) => {
  const c = JSON.parse(from.canonical);
  const { id, version } = c.manifest;
  edit(c, (kind, key) => ({ cartridge_id: id, cartridge_version: version, kind, key }));
  return bundled(c);
};
type Ref = (kind: string, key: string) => object;

/** The ferry with a person, a room with a detail, and a thing in it: each sorts before everything of its kind. */
const more = (from: Bundled) =>
  edited(from, (c, ref) => {
    const at = (kind: string, key: string) =>
      `${c.manifest.id}@${c.manifest.version}:${kind}/${key}`;
    const [attic, green] = [ref('room', 'attic'), ref('room', 'village_green')];
    c.rooms[at('room', 'attic')] = {
      name: 'attic',
      description: 'attic',
      details: { beam: { aliases: ['beam'], description: 'beam' } },
      exits: { west: { to: green } },
      key: 'attic',
    };
    c.rooms[at('room', 'village_green')].exits.east = { to: attic };
    c.npcs[at('npc', 'ada')] = {
      ...c.npcs[at('npc', 'bram')],
      key: 'ada',
      name: 'ada',
      daily_schedule: { 1: attic, 5: green },
    };
    c.items[at('item', 'apple')] = {
      ...c.items[at('item', 'lantern')],
      key: 'apple',
      name: 'apple',
      location: { in: 'room', room: attic },
    };
    for (const key of ['attic', 'beam', 'ada', 'apple']) c.text[key] = key;
  });

/** And one more room, west of the green. */
const withAlley = (from: Bundled) =>
  edited(from, (c, ref) => {
    const at = `${c.manifest.id}@${c.manifest.version}:room`;
    const green = c.rooms[`${at}/village_green`];
    c.rooms[`${at}/alley`] = { ...green, key: 'alley', exits: {} };
    green.exits = { ...green.exits, west: { to: ref('room', 'alley') } };
  });

const folder = (t: TestContext) => {
  const dir = mkdtempSync(join(tmpdir(), 'loka-fit-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};
const view = (app: App) => app.session.game()!.view().view as GameView;
const place = (app: App) => (view(app).place.title as { key: string }).key;
const press = (app: App, action: string, direction?: string) => {
  const game = app.session.game()!;
  const offered = presses(view(app), game).filter(
    (i) => i.action_key === action && (!direction || (i.input as any).direction === direction),
  );
  assert.equal(game.invoke(offered[0]!).kind, 'saved', action);
};
/** A closed save of `b`, ten minutes old: the lantern taken, the player on the green. */
function played(t: TestContext, b = ferry) {
  const dir = folder(t);
  const first = launch(dir, START, b);
  press(first, 'take');
  press(first, 'move');
  first.close();
  launch(dir, LATER, b).close();
  return dir;
}
type Row = { section: string; key: string; value: string };
const saved = (dir: string) => {
  const sql = new DatabaseSync(join(dir, 'save.db'));
  try {
    const all = (q: string) =>
      sql
        .prepare(q)
        .all()
        .map((row) => ({ ...row })) as any[];
    const tables = all(
      "SELECT name FROM sqlite_master WHERE name IN ('head', 'receipt', 'elapsed') ORDER BY name = 'head' DESC",
    );
    const { pin, ...save } = all('SELECT * FROM save')[0];
    return {
      pin: JSON.parse(pin),
      rows: all('SELECT * FROM state_row ORDER BY section, key') as Row[],
      rest: [save, ...tables.map(({ name }) => all(`SELECT * FROM ${name}`))],
    };
  } finally {
    sql.close();
  }
};
const added = (before: { rows: Row[] }, after: { rows: Row[] }) => {
  const old = new Set(before.rows.map((row) => JSON.stringify(row)));
  return after.rows.filter((row) => !old.has(JSON.stringify(row)));
};

const startId = (place: number) => id(CONTEXT as never, NIL, place); // the contract's own, held to fresh_ids.json
const due = (rows: Row[], key: string) =>
  rows
    .filter(({ section }) => section === 'jobs')
    .map(({ value }) => JSON.parse(value))
    .filter(({ job }) => job.key === key)
    .map(({ due_time }) => due_time);

// Breaks: a new room that sorts first takes an old one's id and the player stands elsewhere; a new person without a
// row, or with the hour a new game would give (1:00 of day 2, 90000, gone by at 2:20); an old row, the clock or a
// press changed; the new rows kept in memory alone; the second update losing what the first added.
test('a new room, person and thing come into a played save; the player, every old row and the clock stay', (t) => {
  const dir = played(t);
  const before = saved(dir);
  const next = more(ferry);
  const app = launch(dir, LATER, carry(ferry, next));
  assert.equal(place(app), 'room.village_green.title');
  app.close();
  const after = saved(dir);
  const old = ['character', 'body', 'room/ferry_landing', 'room/village_green', 'room/ferry_landing/mooring_post', 'npc/bram', 'item/lantern', 'job/npc/bram']; // prettier-ignore
  const fresh = ['room/attic', 'room/attic/beam', 'npc/ada', 'item/apple', 'job/npc/ada'];
  assert.deepEqual(before.pin.names, old);
  assert.deepEqual(after.pin.names, [...old, ...fresh]);
  assert.deepEqual(
    [after.pin.content_hash, after.pin.rules_hash, after.pin.kernel_api],
    [next.sha256, rules(next), INSTALLED.kernel_api],
  );
  assert.deepEqual(after.rest, before.rest);
  const rows = added(before, after);
  assert.equal(after.rows.length, before.rows.length + rows.length);
  const places = rows.filter((r) => r.section === 'containers').map((r) => [r.key, JSON.parse(r.value)]); // prettier-ignore
  const [landing, attic, ada, apple] = [2, 8, 10, 11].map(startId);
  assert.deepEqual(Object.fromEntries(places), { [ada!]: landing, [apple!]: attic });
  assert.deepEqual(due(rows, 'ada'), [86400 + 5 * 3600]); // 5:00 of day 2
  assert.equal(rows.length, 3);

  const third = withAlley(next);
  const again = launch(dir, LATER + 200_000, carry(next, third)); // 10,000 on: 104,800, past 5:00
  assert.deepEqual(saved(dir).pin.names, [...old, ...fresh, 'room/alley']);
  const here = () => view(again).entities.map((e) => e.name as string);
  assert.ok(here().includes('ada'), here().join()); // her first hour came
  press(again, 'move', 'east');
  assert.deepEqual([place(again), here()], ['attic', ['apple']]);
  again.close();
});

// Breaks: each of these opens, moves the pin, adds a row, makes a copy for nothing or is called damage.
const release = (from: Bundled, edit: (c: any) => void = () => {}) =>
  carry(from, edited(more(from), edit));
const sql = (dir: string, statement: string) => {
  const save = new DatabaseSync(join(dir, 'save.db'));
  save.exec(statement);
  save.close();
};
/** Zeroes the first page of one table or index of the file. */
const damage = (path: string, name: string) => {
  const file = new DatabaseSync(path);
  const { n } = file.prepare('SELECT rootpage AS n FROM sqlite_master WHERE name = ?').get(name)!;
  const size = Number(file.prepare('PRAGMA page_size').get()!.page_size);
  file.close();
  writeFileSync(path, readFileSync(path).fill(0, (Number(n) - 1) * size, Number(n) * size));
};
const pin = (value: string) => (dir: string) => sql(dir, `UPDATE save SET pin = ${value}`);
const job = (kind: string) => (dir: string) => sql(dir, `INSERT INTO state_row VALUES ('jobs', '${startId(99)}', '{"due_time":100000,"job":{"cartridge_id":"ferry_sampler","cartridge_version":"0.0.1","key":"gone","kind":"${kind}"},"status":"pending"}')`); // prettier-ignore
const accept = (app: App) => {
  press(app, 'move', 'south');
  press(app, 'lantern');
};
const attic = more(ferry);
for (const [name, next, { from = ferry, play, edit }] of [
  ['a room removed with the player in it', carry(attic, ferry), { from: attic, play: (app) => press(app, 'move', 'east') }], // prettier-ignore
  ['a carried thing removed', release(ferry, (c) => (c.items = {})), {}],
  ['a quest in progress removed', release(ferry, (c) => { c.quests = {}; c.dialogues = {}; c.story_points = {}; }), { play: accept }], // prettier-ignore
  ['the conversation of an open choice removed', release(ferry, (c) => { c.dialogues = {}; c.story_points = {}; }), { play: (app) => { accept(app); press(app, 'move', 'north'); press(app, 'bram'); } }], // prettier-ignore
  ['a job of a removed reaction', release(ferry), { edit: job('reaction') }],
  ['a job of a removed scene', release(ferry), { edit: job('scene') }],
  ['another kernel_api in the pin', release(ferry), { edit: pin("json_set(pin, '$.kernel_api', '1.0')") }], // prettier-ignore
  ['another kernel_api in the list', carry(ferry, attic, { kernel_api: '1.0' }), {}],
  ['other rules in the list', carry(ferry, attic, { rules_hash: rules(attic) }), {}],
  ['a list made for another release', carry(ferry, attic, { into: rules(ferry) }), {}],
  ['no list', attic, {}],
  ['another cartridge in the pin', release(ferry), { edit: pin("json_set(pin, '$.cartridge_id', 'other')") }], // prettier-ignore
  ['another version in the pin', release(ferry), { edit: pin("json_set(pin, '$.cartridge_version', '0.0.2')") }], // prettier-ignore
  ['no names in the pin', release(ferry), { edit: pin("json_remove(pin, '$.names')") }],
  ['a name twice in the pin', release(ferry), { edit: pin("json_set(pin, '$.names[6]', 'npc/bram')") }], // prettier-ignore
  ['a name that is no text', release(ferry), { edit: pin("json_set(pin, '$.names[6]', 6)") }],
  ['two names in each other\'s place', release(ferry), { edit: pin("json_set(pin, '$.names[2]', 'npc/bram', '$.names[5]', 'room/ferry_landing')") }], // prettier-ignore
  ['a row that does not parse', release(ferry), { edit: (dir) => sql(dir, "UPDATE state_row SET value = '{' WHERE section = 'jobs'") }], // prettier-ignore
  ['a job in the past', release(ferry), { edit: (dir) => sql(dir, "DROP TABLE report; UPDATE state_row SET value = json_set(value, '$.due_time', 1) WHERE section = 'jobs'") }], // prettier-ignore
] as [
  string,
  Bundled,
  { from?: Bundled; play?: (app: App) => void; edit?: (dir: string) => void },
][])
  test(`${name}: the plain refusal, and nothing is written`, (t) => {
    const dir = played(t, from);
    if (play) {
      const app = launch(dir, LATER, from);
      play(app);
      app.close();
    }
    edit?.(dir);
    const bytes = readFileSync(join(dir, 'save.db'));
    const app = launch(dir, LATER, next);
    assert.equal(app.session.game(), undefined);
    assert.equal(app.session.failed()!.kind, 'pinned_release_missing');
    app.close();
    assert.deepEqual(readFileSync(join(dir, 'save.db')), bytes);
    assert.deepEqual(names(dir), ['save.db']);
  });

// Breaks: a removed name giving its place, and its id, to another; a removed room refused though nobody is in it.
test('a room removed while nobody is in it leaves the other names their places', (t) => {
  const from = withAlley(attic);
  const dir = played(t, from);
  const before = saved(dir);
  const app = launch(dir, LATER, carry(from, attic));
  assert.equal(place(app), 'room.village_green.title');
  press(app, 'move', 'east');
  assert.equal(place(app), 'attic');
  app.close();
  assert.ok(before.pin.names.includes('room/alley'));
  assert.deepEqual(saved(dir).pin.names, before.pin.names);
});

/** A closed save of the dream cartridge, whose clock starts at 0: asleep, at the fourth line of a dream. */
function dreaming(t: TestContext) {
  const dir = folder(t);
  const a = dreamHost(join(dir, 'save.db'));
  a.start();
  for (let i = 0; i < 3; i++) a.next();
  assert.equal(a.dream().index, 4);
  a.sql.close();
  return { dir, from: a.b as Bundled };
}

// Breaks: a save whose rows are sound but whose first screen the release cannot draw, moved into it for good; a check
// or a screen that throws on it, thrown at the player in place of the refusal.
for (const [name, edit] of [
  ['a dream cut shorter than the player has dreamt', (dream) => dream.steps.splice(0, 2)],
  [
    'the fact of an open dream removed',
    (_, c) => delete c.facts['scene_sampler@0.0.1:fact/dream_seen'],
  ],
] as [string, (dream: any, c: any) => void][])
  test(`${name}: the plain refusal, and nothing is written`, (t) => {
    const { dir, from } = dreaming(t);
    const bytes = readFileSync(join(dir, 'save.db'));
    const next = edited(from, (c) => edit(c.scenes['scene_sampler@0.0.1:scene/fen_dream'], c));
    const app = launch(dir, LATER, carry(from, next));
    assert.equal(app.session.failed()?.kind, 'pinned_release_missing');
    app.close();
    assert.deepEqual(readFileSync(join(dir, 'save.db')), bytes);
  });

// Breaks: an old pool given the row that only a world built after time 0 stores: full again, or set back.
test('a world that starts at 0 gains a room, and no row', (t) => {
  const { dir, from } = dreaming(t);
  sql(dir, 'UPDATE head SET clock = 3600');
  const before = saved(dir);
  const app = launch(dir, LATER, carry(from, withAlley(from)));
  assert.ok(app.session.game(), JSON.stringify(app.session.failed()));
  app.close();
  const after = saved(dir);
  assert.deepEqual(after.pin.names, [...before.pin.names, 'room/alley']);
  assert.deepEqual(after.rows, before.rows);
});

// Breaks: a fit without a copy to go back to; a copy the game can open but SQLite finds damaged trusted (the daily
// look reads only what it needs); the copy of another day lost to one that failed.
for (const [name, spoil] of [
  ['the copy cannot be written', () => { throw new Error('no space'); }], // prettier-ignore
  ['a page of the copy is damaged', (dir) => existsSync(join(dir, 'save.db.b')) && damage(join(dir, 'save.db.b'), 'sqlite_autoindex_receipt_1')], // prettier-ignore
] as [string, (dir: string) => unknown][])
  test(`${name}: no fit, and the save and its older copy stay`, (t) => {
    const dir = played(t);
    const day1 = launch(dir, LATER, ferry);
    day1.session.copy();
    day1.close();
    const files = () => ['save.db', 'save.db.a'].map((name) => readFileSync(join(dir, name)));
    const before = files();
    const step = (q: string) => {
      if (q.includes(name.includes('page') ? 'open .b' : 'VACUUM')) spoil(dir);
    };
    const app = launch(dir, LATER, carry(ferry, attic), { step });
    assert.equal(app.session.failed()?.kind, 'pinned_release_missing');
    app.close();
    assert.deepEqual(names(dir), ['save.db', 'save.db.a']);
    assert.deepEqual(files(), before);
    const then = launch(dir, LATER, carry(ferry, attic));
    assert.equal(place(then), 'room.village_green.title');
    then.close();
  });

// Breaks: rows without the pin, or the pin without its rows, after a COMMIT that failed or whose answer was lost; play
// that goes on without knowing which.
for (const kind of ['failed', 'lost'] as const)
  test(`a ${kind} COMMIT of the fit stops the open, whole or not at all; the next open plays`, (t) => {
    const dir = played(t);
    const before = saved(dir);
    const next = carry(ferry, attic);
    const a = sqliteHost(join(dir, 'save.db'));
    a.sql.exec(`PRAGMA foreign_keys = ON; CREATE TABLE parent (id INTEGER PRIMARY KEY);
      CREATE TABLE child (id INTEGER REFERENCES parent DEFERRABLE INITIALLY DEFERRED)`);
    Object.assign(a.fault, { kind, armed: true });
    const spare = () => {};
    assert.throws(() => openGame(a.db, next, { ...a.host, spare }), /outcome of the pin move/);
    a.sql.close();
    const after = saved(dir);
    assert.equal(after.rows.length, before.rows.length + (kind === 'lost' ? 3 : 0));
    assert.equal(after.pin.names.length, kind === 'lost' ? 13 : 8);
    const then = launch(dir, LATER, next);
    assert.equal(place(then), 'room.village_green.title');
    then.close();
    assert.equal(saved(dir).rows.length, before.rows.length + 3);
  });

// The child of the test below: opens the save in KILL_DIR and is killed before its KILL_AT-th step.
if (process.env.KILL_DIR) {
  let left = Number(process.env.KILL_AT);
  const step = () => void (left-- === 0 && process.kill(process.pid, 'SIGKILL'));
  assert.ok(launch(process.env.KILL_DIR, LATER, carry(ferry, attic), { step }).session.game());
  process.exit(0);
}

// Breaks: half a fit on the disk; a fit written before a good copy of the save as it was is there; a save that the
// next open refuses, or whose player it moves.
test('a process killed at any step of the fit leaves the old save or the new one, and no fit without its copy', (t) => {
  const from = played(t);
  const before = saved(from);
  const now = launch(from, LATER, ferry);
  now.session.copy(); // today's, already there
  now.close();
  const seen = { old: 0, new: 0 };
  for (let at = 0, done = false; !done; at++) {
    const dir = folder(t);
    for (const name of names(from)) copyFileSync(join(from, name), join(dir, name));
    const child = spawnSync(process.execPath, [fileURLToPath(import.meta.url)], {
      env: { ...process.env, KILL_DIR: dir, KILL_AT: String(at), NODE_TEST_CONTEXT: undefined },
      encoding: 'utf8',
    });
    done = child.status === 0;
    assert.ok(done || child.signal === 'SIGKILL', child.stderr);
    const where = `killed before step ${at}: ${names(dir)}`;
    const { pin, rows, rest } = saved(dir);
    const fitted = pin.content_hash === attic.sha256;
    seen[fitted ? 'new' : 'old']++;
    assert.deepEqual(rest, before.rest, where);
    assert.deepEqual([rows.length - before.rows.length, pin.names.length], fitted ? [3, 13] : [0, 8], where); // prettier-ignore
    const copies = ['.a', '.b'].filter((x) => names(dir).includes(`save.db${x}`) && day(dir, x));
    assert.ok(copies.length, where);
    for (const suffix of copies) {
      const kept = folder(t);
      copyFileSync(join(dir, `save.db${suffix}`), join(kept, 'save.db'));
      assert.deepEqual(saved(kept), before, where);
    }
    const then = launch(dir, LATER, carry(ferry, attic));
    assert.equal(place(then), 'room.village_green.title', where);
    then.close();
    assert.equal(saved(dir).rows.length, before.rows.length + 3, where);
  }
  assert.ok(seen.old > 10 && seen.new > 1, JSON.stringify(seen));
});

// Breaks: a copy from before the update, which only a fit opens, not offered for a damaged save, or written by being
// looked at; the player asked to start over beside it.
test('a copy from before the update is offered as it is, and fits when it is played on', (t) => {
  const dir = played(t);
  const old = launch(dir, LATER, ferry);
  old.session.copy();
  old.close();
  const save = join(dir, 'save.db');
  writeFileSync(save, readFileSync(save).fill(0, 0, 100)); // no SQLite file any more
  const copy = readFileSync(`${save}.a`);
  const app = launch(dir, LATER, carry(ferry, attic));
  assert.deepEqual([app.session.failed()!.kind, app.session.failed()!.spare], ['save_corrupt', 20270101]); // prettier-ignore
  assert.deepEqual(readFileSync(`${save}.a`), copy);
  app.session.restore();
  assert.equal(place(app), 'room.village_green.title');
  app.close();
  assert.equal(saved(dir).pin.content_hash, attic.sha256);
});

const showcase = read('protocol/fixtures/toolbox_showcase_hash.json') as Bundled;
const of = (kind: string, key: string) => `toolbox_showcase@0.0.1:${kind}/${key}`;
const HENS = of('population', 'hens');

// Breaks: a population without its members, slots or job, or with a job or a flight of a new game, gone by; a lamp
// without its fuel, a skin without its drink, a shelf without its job; a raised number of hens without the slots for it, or never born; an old row changed; a world with every
// mechanic that stops within 200 presses or does not reopen.
test('the showcase, grown by a population, a shelf and two more hens, plays on', (t) => {
  const next = edited(showcase, (c, ref) => {
    const hens = c.populations[HENS];
    c.npcs[of('npc', 'a_duck')] = { ...c.npcs[of('npc', 'hen')], key: 'a_duck' };
    c.populations[of('population', 'a_ducks')] = {
      ...hens,
      key: 'a_ducks',
      npc: ref('npc', 'a_duck'),
      birth_when: { ...hens.birth_when, plan: ref('population', 'a_ducks') },
    };
    Object.assign(hens, { cap: 6, day_target: 6, night_target: 6 });
    c.items[of('item', 'a_loaf')] = { ...c.items[of('item', 'apple')], key: 'a_loaf', location: { in: 'room', room: ref('room', 'midden') } }; // prettier-ignore
    c.items[of('item', 'a_lamp')] = { ...c.items[of('item', 'attic_lantern')], key: 'a_lamp' };
    c.items[of('item', 'a_skin')] = { ...c.items[of('item', 'fold_skin')], key: 'a_skin' };
    c.replenish[of('replenish', 'a_loaves')] = { ...c.replenish[of('replenish', 'grain_return')], key: 'a_loaves', every: 7200, items: [ref('item', 'a_loaf')] }; // prettier-ignore
  });
  const walk = (app: App, seed: number) => {
    const g = gen(seed);
    const game = app.session.game()!;
    for (let i = 0; i < 200; i++) game.invoke(g.pick(presses(view(app), game)));
  };
  const dir = folder(t);
  launch(dir, START, showcase).close();
  const first = launch(dir, LATER, showcase); // 25,200 and 30,000: 55,200, 15:20 of day 1
  walk(first, 4);
  first.close();
  const before = saved(dir);
  assert.equal((before.rest[1] as any[])[0].clock, 55200);
  const app = launch(dir, LATER, carry(showcase, next));
  assert.ok(app.session.game(), JSON.stringify(app.session.failed()));
  app.close();
  const after = saved(dir);
  const rows = added(before, after);
  assert.equal(after.rows.length, before.rows.length + rows.length);
  assert.deepEqual(after.rest, before.rest);
  const count: Record<string, number> = {};
  for (const { section } of rows) count[section] = (count[section] ?? 0) + 1;
  // Two ducks and the feather each holds; the loaf, the lamp, the skin; the ducks' two pools of health.
  assert.deepEqual(count, { containers: 7, created: 4, fuel: 1, jobs: 2, liquids: 1, population_plans: 1, population_slots: 6, resources: 2 }); // prettier-ignore
  assert.deepEqual(due(rows, 'a_ducks'), [57600]); // their first flight, at 16:00
  assert.deepEqual(due(rows, 'a_loaves'), [55200 + 7200]);
  const slots = rows
    .filter((r) => r.section === 'population_slots')
    .map(({ key, value }) => [JSON.parse(key), JSON.parse(value).generation])
    .map(([{ plan, slot }, generation]) => `${plan.key} ${slot}: ${generation}`);
  // Two ducks by day, as in a new game; the two hens more hatch in play.
  const ducks = ['a_ducks 1: 1', 'a_ducks 2: 1', 'a_ducks 3: 0', 'a_ducks 4: 0'];
  assert.deepEqual(slots, [...ducks, 'hens 5: 0', 'hens 6: 0']);
  const DAY = 86_400_000 / 50;
  const later = launch(dir, LATER + 2 * DAY, next);
  walk(later, 18);
  later.close();
  const last = launch(dir, LATER + 4 * DAY, next);
  assert.ok(last.session.game(), JSON.stringify(last.session.failed()));
  last.close();
  for (const { key, value } of saved(dir).rows)
    if (/"(a_ducks|hens)".*"slot"/.test(key)) {
      assert.ok(JSON.parse(value).generation > 0, key);
    }
});

// Breaks: a pool given a new game's standing rate while the player rests, which an ordinary load refuses.
test('a player who rests gains a pool that recovers at the resting rate', (t) => {
  const dir = folder(t);
  launch(dir, START, showcase).close();
  const resting = launch(dir, START, showcase);
  press(resting, 'rest');
  resting.close();
  const before = saved(dir);
  const next = edited(showcase, (c) => {
    const regen = {
      by_position: { resting: 7, sitting: 5, sleeping: 9, standing: 3 },
      every: 3600,
    };
    c.resources[of('resource', 'zeal')] = { ...c.resources[of('resource', 'ma')], key: 'zeal', regen }; // prettier-ignore
  });
  const app = launch(dir, START, carry(showcase, next));
  assert.ok(app.session.game(), JSON.stringify(app.session.failed()));
  app.close();
  const rows = added(before, saved(dir)).map(({ value }) => JSON.parse(value));
  assert.deepEqual(rows, [{ at: 25200, rate: 7, remainder: 0, value: 5 }]);
});

// Breaks: a place a hen was born in forgotten by the release, its row left in the save for no rule to read.
for (const [name, edit] of [
  ['fewer places in a population', (c) => Object.assign(c.populations[HENS], { cap: 3 })],
  ['a removed population', (c) => delete c.populations[HENS]],
] as [string, (c: any) => void][])
  test(`${name}: the plain refusal, and nothing is written`, (t) => {
    const dir = folder(t);
    launch(dir, START, showcase).close();
    const bytes = readFileSync(join(dir, 'save.db'));
    const app = launch(dir, START, carry(showcase, edited(showcase, edit)));
    assert.equal(app.session.failed()?.kind, 'pinned_release_missing');
    app.close();
    assert.deepEqual(readFileSync(join(dir, 'save.db')), bytes);
  });
