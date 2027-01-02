// The release check (docs/system/save.md, The release check): which releases the next one may carry, on real save
// files of the ferry, which has a clock, a person who walks by it, a talk and a thing to take.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { cpSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { test, type TestContext } from 'node:test';
import { gunzipSync, gzipSync } from 'node:zlib';
import {
  carry,
  edited,
  ferry,
  of,
  rules,
  showcase,
} from '../../../mobile/authority/local-story/__tests__/fit-host.test.ts';
import type { Bundled } from '../../../mobile/authority/local-story/session.ts';
import { opened } from '../play/breaks.ts';
import { halted, refusal, release } from '../play/release.ts';
import { rowsOf, spoiled } from '../play/release_diff.ts';
import { INSTALLED } from '../src/index.ts';

const folder = (t: TestContext) => {
  const dir = mkdtempSync(join(tmpdir(), 'loka-release-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};
/** Every file under `dir`, with its bytes. */
const files = (dir: string) =>
  readdirSync(dir, { recursive: true, withFileTypes: true })
    .filter((entry) => entry.isFile())
    .map((entry) => join(entry.parentPath, entry.name))
    .sort()
    .map((path) => [path.slice(dir.length + 1), readFileSync(path).toString('base64')] as const);
const named = (dir: string) => files(dir).map(([name]) => name);
const list = (dir: string) => JSON.parse(readFileSync(join(dir, 'releases/carries.json'), 'utf8'));
const entry = (from: Bundled, into: Bundled) => ({
  rules_hash: rules(from),
  kernel_api: INSTALLED.kernel_api,
  into: rules(into),
});
const passes = (dir: string, built: Bundled) => {
  const out = release(dir, built);
  assert.ok('said' in out, JSON.stringify(out));
  return out.said;
};
const at = (kind: string, key: string) => `ferry_sampler@0.0.1:${kind}/${key}`;
const withRoom = (from: Bundled, key: string) =>
  edited(from, (c) => {
    c.rooms[at('room', key)] = { ...c.rooms[at('room', 'village_green')], key, exits: {} };
  });

/** Leaves one save of a release: each is played on, and one is enough here. */
const one = (dir: string, n: number) =>
  ['50', '200'].map((f) => rmSync(join(dir, `releases/${n}/${f}-presses.db.gz`)));

// Breaks: a release leaves no saves to test the next with; the next lists nothing, itself, or only the last one; a
// release of words alone, or a second run, keeps the same saves again.
test('each release keeps its saves, and the next carries every older one', (t) => {
  const dir = folder(t);
  passes(dir, ferry);
  assert.deepEqual(list(dir), []);
  const kept = ['0-presses.db.gz', '200-presses.db.gz', '50-presses.db.gz', 'cartridge.json.gz'];
  assert.deepEqual(named(dir), [...kept.map((f) => `releases/1/${f}`), 'releases/carries.json']);
  for (const name of ['50-presses.db.gz', '200-presses.db.gz'])
    assert.ok(rowsOf(gunzipSync(readFileSync(join(dir, 'releases/1', name)))).rows.receipt!.length);
  one(dir, 1);
  const second = withRoom(ferry, 'alcove');
  passes(dir, second);
  assert.deepEqual(list(dir), [entry(ferry, second)]);
  one(dir, 2);
  const before = named(dir);
  passes(
    dir,
    edited(second, (c) => (c.text['room.village_green.title'] = 'The green')),
  );
  assert.deepEqual(list(dir), [entry(ferry, second), entry(second, second)]);
  assert.deepEqual(named(dir), before);
});

/** A rule that writes more than one proposal may hold: no compiler sees it, only play faults on it. */
const flood = (on: object) => (c: any) => {
  const fact = { cartridge_id: 'ferry_sampler', cartridge_version: '0.0.1', kind: 'fact', key: 'search_plan' }; // prettier-ignore
  const values = c.facts[at('fact', 'search_plan')].value_type.values;
  c.reactions = {
    [at('reaction', 'flood')]: {
      key: 'flood',
      on,
      steps: Array.from({ length: 5000 }, (_, i) => ({ op: 'fact.assign', fact, value: values[i % 2] })), // prettier-ignore
    },
  };
};
const lantern = { cartridge_id: 'ferry_sampler', cartridge_version: '0.0.1', kind: 'item', key: 'lantern' }; // prettier-ignore
const renamed = (defs: Record<string, any>, from: string, to: string) => {
  defs[to] = defs[from];
  delete defs[from];
};

// Breaks: a name removed or renamed passes, of a definition, a part of one, a fact's value or a text; a save that does not open, or
// opens and then sticks, as time passes or at a press, is listed; a new game that sticks is kept; a failed run writes the list or keeps saves.
test('a release that an older save does not survive stops, says why, and writes nothing', (t) => {
  const dir = folder(t);
  passes(dir, ferry);
  const before = files(dir);
  for (const [edit, why] of [
    [(c) => delete c.quests, /^removed or renamed since releases\/1: quests lantern$/],
    [(c) => renamed(c.rooms[at('room', 'ferry_landing')].details, 'mooring_post', 'post'), /: rooms ferry_landing, details mooring_post$/], // prettier-ignore
    [(c) => renamed(c.dialogues[at('dialogue', 'bram')].choices, 'leave', 'go'), /: dialogues bram, choices leave$/], // prettier-ignore
    [(c) => renamed(c.text, 'item.lantern.room', 'item.lantern.lies'), /: text item.lantern.room$/],
    [(c) => (c.facts[at('fact', 'search_plan')].value_type.values[1] = 'later'), /: facts search_plan, value \w+$/], // prettier-ignore
    [(c) => (c.manifest.version = '0.0.2'), /: version 0.0.1$/],
    [(c) => renamed(c.npcs[at('npc', 'bram')].daily_schedule, '19', '20'), /^releases\/1\/0-presses.db.gz does not open: this version does not allow what changed in npcs bram \(daily_schedule\)$/], // prettier-ignore
    [flood({ event: 'clock_hour' }), /^releases\/1\/0-presses.db.gz opens, then: .*fault/],
    [flood({ event: 'item_acquired', item: lantern }), /^releases\/1\/0-presses.db.gz opens, then at press \d+: .*fault/], // prettier-ignore
  ] as [(c: any) => void, RegExp][]) {
    const out = release(dir, edited(ferry, edit));
    assert.ok('failed' in out, `passed: ${why}`);
    assert.match(out.failed[0]!, why);
    assert.deepEqual(files(dir), before, `${why} wrote`);
  }
  const sticks = edited(ferry, flood({ event: 'item_acquired', item: lantern }));
  assert.throws(
    () => release(folder(t), sticks),
    /a new game breaks at press \d+ \(seed 2\): .*fault/,
  );
});

// Breaks: time is waited for no longer than a player's long wait (8 hours here), or as time away (a
// story with a recap leaves that to the first pulse), which is capped at 1 hour here; so what a save's later job does is never met.
test('a save is played on until its furthest job', (t) => {
  const dir = folder(t);
  const green = { cartridge_id: 'ferry_sampler', cartridge_version: '0.0.1', kind: 'room', key: 'village_green' }; // prettier-ignore
  const late = edited(ferry, (c) => {
    c.npcs[at('npc', 'bram')].daily_schedule = { 17: green }; // 23 hours on
    Object.assign(c.manifest.time_policy, { away_cap_hours: 1, recap_after_minutes: 30 });
  });
  passes(dir, late);
  one(dir, 1);
  const out = release(dir, edited(late, flood({ event: 'entity_entered_room', room: green })));
  assert.ok('failed' in out);
  assert.match(out.failed[0]!, /^releases\/1\/0-presses.db.gz opens, then: .*fault/);
});

// Breaks: a save whose page has no button once its jobs are met, or that no longer opens as it was then, is listed.
test('a save that stops after its jobs are met is refused', () => {
  const open = opened(ferry);
  assert.equal(halted(open), undefined);
  assert.match(halted({ ...open, offered: () => [] })!, /^nothing to press/);
  assert.equal(halted({ ...open, reopen: () => 'another game' }), 'another game');
  open.close();
});

// Breaks: a save refused for a number, where no name is gone, is told of a removal or of nothing;
// or a change is blamed that it does open with, or all of them when none is the cause; a damaged one is told the same.
test('a save that does not open names what the new version changed', () => {
  const first = opened(showcase);
  const save = readFileSync(first.file);
  first.close();
  const next = edited(showcase, (c) => {
    c.npcs[of('npc', 'goblin')].hp.start = 6; // a change that it does open with
    for (const key of ['den_goblins', 'hens']) c.populations[of('population', key)].cap = 1;
  });
  const into = carry(showcase, next);
  const no = 'does not open: this version does not allow';
  assert.equal(
    refusal(into, showcase, save, 1),
    `${no} what changed in populations den_goblins (cap); populations hens (cap)`,
  );
  const apart = edited(next, (c) => (c.npcs[of('npc', 'goblin')].hp.start = 5)); // has the small caps too: not the cause
  assert.equal(refusal(into, apart, save, 1), `${no} something the save holds`);
  assert.equal(refusal(into, showcase, Buffer.from('no save'), 1), 'does not open: save_corrupt');
});

// Breaks: a save put there by hand stands for a release it was not made in, or a damaged one, or a folder with no save, for none.
test('a kept save of another release, and a damaged one, are refused', (t) => {
  const dir = folder(t);
  passes(dir, ferry);
  const other = folder(t);
  passes(other, withRoom(ferry, 'alcove'));
  const save = join(dir, 'releases/1/0-presses.db.gz');
  cpSync(join(other, 'releases/1/0-presses.db.gz'), save);
  const before = files(dir);
  assert.throws(() => release(dir, ferry), /^Error: releases\/1\/0-presses.db.gz was not made in/);
  assert.deepEqual(files(dir), before);
  writeFileSync(save, readFileSync(save).subarray(0, -9));
  assert.throws(() => release(dir, ferry), /releases\/1\/0-presses.db.gz/);
  for (const name of named(dir)) if (name.endsWith('.db.gz')) rmSync(join(dir, name));
  assert.throws(() => release(dir, ferry), /releases\/1 has no whole cartridge or no save/);
});

/** A save of `from` opened in `into` and then altered by `sql`, as `spoiled` judges it. */
function judged(t: TestContext, from: Bundled, into: Bundled, sql = '') {
  const first = opened(from);
  const before = readFileSync(first.file);
  first.close();
  const open = opened(carry(from, into), before);
  const file = join(folder(t), 'after.db');
  cpSync(open.file, file);
  const save = new DatabaseSync(file);
  save.exec(sql);
  save.close();
  const why = spoiled(before, readFileSync(file), JSON.parse(from.canonical), open.game().world());
  open.close();
  return why;
}
const gone = (section: string) => `DELETE FROM state_row WHERE section = '${section}'`;
const hp = (value: number) =>
  `UPDATE state_row SET value = json_set(value, '$.value', ${value}) WHERE section = 'resources' AND key LIKE '%"key":"hp"%' AND value LIKE '%rate%'`; // prettier-ignore

// Breaks: an old row is altered that no changed number forbids, or two names trade places (the player then stands in
// another room), and the save passes; or a changed number, of each kind
// that corrects a row, is taken for damage and the release never goes out; an error on the way is not a reason.
test('an old row may change only where a number of its own did, and never upward', (t) => {
  const more = withRoom(ferry, 'alcove');
  assert.equal(judged(t, ferry, more), undefined);
  assert.match(judged(t, ferry, more, gone('containers'))!, /lost or changed: containers /);
  const swapped =
    "json_set(pin, '$.names[2]', 'room/village_green', '$.names[3]', 'room/ferry_landing')";
  assert.match(judged(t, ferry, more, `UPDATE save SET pin = ${swapped}`)!, /lost its place: room\/ferry_landing$/); // prettier-ignore
  assert.match(judged(t, ferry, more, 'UPDATE head SET clock = clock + 1')!, /: head$/);
  const numbers = edited(showcase, (c) => {
    Object.assign(c.npcs[of('npc', 'gil')].hp, { maximum: 8, start: 8 });
    Object.assign(c.npcs[of('npc', 'goblin')].hp, { maximum: 7, start: 7 });
    Object.assign(c.resources[of('resource', 'hp')], { maximum: 15, start: 15 });
    Object.assign(c.resources[of('resource', 'pennies')], { maximum: 5, start: 5 });
    Object.assign(c.items[of('item', 'lantern')].fuel, { capacity: 1000, initial: 1000 });
    const { vessel } = c.items[of('item', 'waterskin')];
    vessel.capacity = vessel.initial.quantity = 3;
  });
  assert.equal(judged(t, showcase, numbers), undefined);
  const pace = edited(
    showcase,
    (c) => (c.resources[of('resource', 'hp')].regen.by_position.standing = 1),
  );
  assert.equal(judged(t, showcase, pace), undefined); // the same amount, from another time
  assert.match(judged(t, showcase, numbers, gone('resources'))!, /lost or changed: resources /);
  assert.match(judged(t, showcase, numbers, hp(21))!, /no number of it was: resources .*"hp"/);
  const first = opened(showcase);
  const save = readFileSync(first.file);
  first.close();
  // the same save, said to be of a release that had these numbers already
  assert.match(refusal(carry(showcase, numbers), numbers, save, 1)!, /^opens, then: an old row was changed/); // prettier-ignore
  const unread = { ...numbers, canonical: '' };
  assert.match(refusal(carry(showcase, numbers), unread, save, 1)!, /^opens, then: threw /);
  const other = edited(showcase, (c) => (c.npcs[of('npc', 'gil')].hp.maximum = 30));
  assert.match(judged(t, showcase, other, hp(3))!, /no number of it was: resources .*"hp"/);
});

// Breaks: a release that fails exits as one that passes; a word it does not know is passed over; a cartridge kept outside the repository, as a private one is,
// has its files written elsewhere.
test('bin/loka release, on a cartridge outside the repository', (t) => {
  const source = join(folder(t), 'private');
  const root = resolve(import.meta.dirname, '../../..');
  cpSync(join(root, 'cartridges/scene_sampler'), source, { recursive: true });
  const run = (...more: string[]) =>
    spawnSync(join(root, 'bin/loka'), ['release', source, ...more], {
      cwd: source,
      encoding: 'utf8',
    });
  assert.equal(run('--dry').status, 2);
  const first = run();
  assert.equal(first.status, 0, first.stderr);
  const before = named(source);
  assert.ok(before.includes('releases/1/cartridge.json.gz'));
  rmSync(join(source, 'releases/1/0-presses.db.gz'));
  const gz = join(source, 'releases/1/cartridge.json.gz');
  const older = gunzipSync(readFileSync(gz)).toString().replace('"rooms":{', '"rooms":{"x@1:room/gone":{},'); // prettier-ignore
  writeFileSync(gz, gzipSync(older));
  const second = run();
  assert.equal(second.status, 1);
  assert.match(second.stderr, /^removed or renamed since releases\/1: rooms gone\n/m);
});
