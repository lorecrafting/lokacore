// What a release carries, and the copy a player goes back to (docs/system/save.md, When the rules changed and The spare
// copy; loka-tf2yw.22), on real files and real SQLite.
import assert from 'node:assert/strict';
import { copyFileSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { day, launch, names } from './__tests__/app-host.test.ts';
import {
  carry,
  damage,
  edited,
  ferry,
  folder,
  LATER,
  press,
  saved,
  sql,
  START,
} from './__tests__/fit-host.test.ts';
import type { Carried } from './fit.ts';
import type { Bundled } from './session.ts';

const withRoom = (from: Bundled, key: string) =>
  edited(from, (c) => {
    const at = `${c.manifest.id}@${c.manifest.version}:room`;
    c.rooms[`${at}/${key}`] = { ...c.rooms[`${at}/village_green`], key, exits: {} };
  });
const attic = withRoom(ferry, 'attic');
const alley = withRoom(attic, 'alley');

/** A closed save of the ferry, the lantern taken. */
function played(t: TestContext) {
  const dir = folder(t);
  const app = launch(dir, START, ferry);
  press(app, 'take');
  app.close();
  return dir;
}

// Breaks: a list that is not one, or with a wrong entry, throws at the open or is believed in part.
test('a bad list of carried releases carries nothing: the save is refused and not touched', (t) => {
  const dir = played(t);
  const before = readFileSync(join(dir, 'save.db'));
  const [good] = carry(ferry, attic).carries as Carried[];
  const other = { ...good!, rules_hash: '0'.repeat(64) };
  const { into: _, ...short } = good!;
  const lists = [null, undefined, 'list', {}, { length: 1, 0: good }, [], [null], [good, null], [[good]], [good, good],
    [good, { ...other, into: other.rules_hash }], [good, short], [{ ...good, note: '' }], [{ ...good, kernel_api: 1.168 }],
    [{ ...good, rules_hash: [good!.rules_hash] }], [good, { ...other, rules_hash: 'older' }]]; // prettier-ignore
  for (const carries of lists) {
    const app = launch(dir, LATER, { ...attic, carries });
    assert.equal(app.session.failed()?.kind, 'pinned_release_missing', JSON.stringify(carries));
    assert.equal(app.session.failed()?.startOver, false);
    app.close();
  }
  assert.deepEqual(readFileSync(join(dir, 'save.db')), before);
  const app = launch(dir, LATER, { ...attic, carries: [other, good] });
  assert.ok(app.session.game());
  app.close();
});

// Breaks: a damaged save, met first by an update, passes for one that waits: no Start over, and its copy not offered.
test('a save that is damaged when an update comes offers its copy and Start over', (t) => {
  const row = (dir: string) =>
    sql(dir, "UPDATE state_row SET value = '{' WHERE section = 'containers'");
  const page = (dir: string) => damage(join(dir, 'save.db'), 'state_row');
  for (const [next, spoil] of [
    [carry(ferry, attic), row],
    [attic, row],
    [attic, page],
    [carry(ferry, attic), (dir: string) => sql(dir, 'DROP TABLE state_row')],
  ] as const) {
    const dir = played(t);
    const first = launch(dir, LATER, ferry);
    first.session.copy();
    first.close();
    spoil(dir);
    const bytes = readFileSync(join(dir, 'save.db'));
    const app = launch(dir, LATER, next);
    const { kind, startOver, spare } = app.session.failed()!;
    const copy = next !== attic ? day(dir, '.a') : undefined; // the release opens no copy either
    assert.deepEqual([kind, startOver, spare], ['save_corrupt', true, copy], `${spoil}`);
    assert.deepEqual(readFileSync(join(dir, 'save.db')), bytes);
    app.session.startOver();
    assert.ok(app.session.game());
    app.close();
  }
});

// Breaks: a release without a clock, which no check lets out, calls a sound save damaged and offers to delete it.
test('a release without a clock keeps a save that has one', (t) => {
  const dir = played(t);
  const still = edited(ferry, (c) => delete c.manifest.time_policy);
  for (const next of [still, carry(ferry, still)]) {
    const app = launch(dir, LATER, next);
    const { kind, startOver } = app.session.failed()!;
    assert.deepEqual([kind, startOver], ['pinned_release_missing', false]);
    app.close();
  }
});

// Breaks: the day's copy from before the update left standing, so the updated save has none that day; the copy of the
// save as it was before an update replaced by a later day's, kept past the next update, or not
// offered by the release that mends the update.
test('the copy made before an update stays until the next one, whatever the days bring', (t) => {
  const dir = played(t);
  const path = (suffix: string) => join(dir, `save.db${suffix}`);
  const DAY = 86_400_000;
  const on = (days: number, b: Bundled) => {
    const app = launch(dir, LATER + days * DAY, b);
    assert.ok(app.session.game(), JSON.stringify(app.session.failed()));
    app.session.copy();
    app.close();
  };
  on(0, ferry);
  on(0, carry(ferry, attic));
  const today = folder(t);
  copyFileSync(path('.a'), join(today, 'save.db'));
  assert.equal(saved(today).pin.content_hash, attic.sha256);
  const before = readFileSync(path('.before'));
  for (const days of [1, 2, 3]) on(days, attic);
  assert.deepEqual(names(dir), ['save.db', 'save.db.b', 'save.db.before']);
  assert.deepEqual(readFileSync(path('.before')), before);

  const back = folder(t); // broken by the update: the save, and the copies made since
  copyFileSync(path('.before'), join(back, 'save.db.before'));
  for (const name of ['save.db', 'save.db.b']) writeFileSync(join(back, name), 'broken');
  const app = launch(back, LATER + 4 * DAY, carry(ferry, alley));
  assert.equal(app.session.failed()?.spare, day(dir, '.before'));
  app.session.restore();
  assert.equal(saved(back).pin.names.length, 10); // fitted, with both new rooms
  app.close();

  on(4, carry(attic, alley));
  const kept = folder(t);
  copyFileSync(path('.before'), join(kept, 'save.db'));
  assert.equal(saved(kept).pin.content_hash, attic.sha256);
});
