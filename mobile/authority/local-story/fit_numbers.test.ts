// A save opens in a release whose numbers changed, and the time away it owes is settled before the fit is written
// (docs/system/save.md, When the rules changed; loka-tf2yw.22), on real files and real SQLite.
import assert from 'node:assert/strict';
import { copyFileSync, mkdirSync, readFileSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { launch, names } from './__tests__/app-host.test.ts';
import {
  added,
  carry,
  edited,
  ferry,
  folder,
  LATER,
  of,
  press,
  saved,
  showcase,
  sql,
  START,
  type Row,
} from './__tests__/fit-host.test.ts';

const pool = (key: string, row: string) => (dir: string) =>
  sql(dir, `UPDATE state_row SET value = '${row}' WHERE section = 'resources' AND key LIKE '%"key":"${key}"%' AND value LIKE '%rate%'`); // prettier-ignore
const HP = of('resource', 'hp');
const MA = of('resource', 'ma');
const values = (rows: Row[]) => rows.map(({ value }) => JSON.parse(value));
const lamp = (c: any) => Object.assign(c.items[of('item', 'lantern')].fuel, { capacity: 1000, initial: 1000 }); // prettier-ignore
const lit = (row: string) => (dir: string) =>
  sql(dir, `UPDATE state_row SET value = '${row}' WHERE section = 'fuel' AND value LIKE '%36000%'`);

// The showcase's clock starts at 25200, where every row of a new save stands.
// Breaks: a lowered maximum, of a person, a population, a pool or a purse, a new pace, or a pool that begins or
// stops to recover, that locks the save out; the time before the update counted at the new pace; a value raised, or a
// row touched that the release allows.
for (const [name, edit, expected, play] of [
  ['the health of a person lowered', (c) => Object.assign(c.npcs[of('npc', 'gil')].hp, { maximum: 8, start: 8 }), [{ at: 25200, value: 8 }]], // prettier-ignore
  ['the health of a population lowered', (c) => Object.assign(c.npcs[of('npc', 'goblin')].hp, { maximum: 7, start: 7 }), [{ at: 25200, value: 7 }, { at: 25200, value: 7 }]], // prettier-ignore
  ['a recovering pool lowered', (c) => Object.assign(c.resources[HP], { maximum: 15, start: 15 }), [{ at: 25200, rate: 0, remainder: 0, value: 15 }]], // prettier-ignore
  ['the purse lowered under the player and three shops', (c) => Object.assign(c.resources[of('resource', 'pennies')], { maximum: 5, start: 5 }), Array(4).fill({ at: 25200, value: 5 })], // prettier-ignore
  ['the pace of a standing player changed', (c) => (c.resources[HP].regen.by_position.standing = 3), [{ at: 25200, rate: 3, remainder: 0, value: 12 }], pool('hp', '{"at":3600,"rate":0,"remainder":5,"value":12}')], // prettier-ignore
  ['a shorter interval than the part already earned', (c) => (c.resources[MA].regen.every = 1800), [{ at: 25200, rate: 1, remainder: 0, value: 2 }], pool('ma', '{"at":21600,"rate":1,"remainder":1800,"value":2}')], // prettier-ignore
  ['a purse that begins to fill by itself, and not the shops', (c) => (c.resources[of('resource', 'pennies')].regen = { by_position: { resting: 4, sitting: 3, sleeping: 5, standing: 2 }, every: 60 }), [{ at: 25200, rate: 2, remainder: 0, value: 10 }]], // prettier-ignore
  ['a pool that stops', (c) => delete c.resources[MA].regen, [{ at: 25200, value: 2 }], pool('ma', '{"at":21600,"rate":1,"remainder":1800,"value":2}')], // prettier-ignore
  ['a raised maximum, and another pace lying down', (c) => { c.resources[HP].maximum = 25; c.resources[HP].regen.by_position.resting = 9; c.npcs[of('npc', 'gil')].hp.maximum = 12; }, []], // prettier-ignore
  ['a smaller lamp, full', lamp, [{ at: 25200, lit: false, remaining: 1000 }, { at: 25200, lit: false, remaining: 1000 }].slice(1)], // prettier-ignore
  ['a smaller lamp that has burnt since', lamp, [{ at: 25200, lit: true, remaining: 800 }], lit('{"at":24000,"lit":true,"remaining":2000}')], // prettier-ignore
  ['a smaller skin', (c) => { const { vessel } = c.items[of('item', 'waterskin')]; vessel.capacity = vessel.initial.quantity = 3; }, [{ kind: { cartridge_id: 'toolbox_showcase', cartridge_version: '0.0.1', key: 'water', kind: 'liquid' }, quantity: 3 }]], // prettier-ignore
] as [string, (c: any) => void, object[], ((dir: string) => void)?][])
  test(`${name}: the save opens, and only what the new number forbids changes`, (t) => {
    const dir = folder(t);
    launch(dir, START, showcase).close();
    play?.(dir);
    const before = saved(dir);
    const next = edited(showcase, edit);
    const app = launch(dir, START, carry(showcase, next));
    assert.ok(app.session.game(), JSON.stringify(app.session.failed()));
    app.close();
    const after = saved(dir);
    assert.deepEqual(values(added(before, after)), expected);
    assert.equal(after.rows.length, before.rows.length);
    assert.deepEqual(after.rest, before.rest);
    const then = launch(dir, LATER, next);
    press(then, 'look');
    then.close();
  });

// Breaks: the health of one born later in play, whom a new world does not hold, left above the new maximum: refused.
test('hens born in the evening, whose health is lowered: each has the new maximum, from when it had its own', (t) => {
  const dir = folder(t);
  const hardy = edited(showcase, (c) => Object.assign(c.npcs[of('npc', 'hen')].hp, { maximum: 3, start: 3 })); // prettier-ignore
  launch(dir, START, hardy).close();
  // 50,000 on the clock: 7 in the morning to 20:53, past the births at 20:00.
  const evening = launch(dir, START + 1_000_000, hardy);
  const game = evening.session.game()!;
  let status = game.pulse('resume');
  while (status.kind === 'catching_up') status = game.pulse('drain');
  evening.close();
  const before = saved(dir);
  const app = launch(dir, START + 1_000_000, carry(hardy, showcase));
  assert.ok(app.session.game(), JSON.stringify(app.session.failed()));
  app.close();
  const hens = values(before.rows.filter(({ section }) => section === 'resources')).filter(({ value }) => value === 3); // prettier-ignore
  assert.deepEqual(hens.map(({ at }) => at).sort(), [25200, 25200, 72000, 72000]);
  assert.deepEqual(values(added(before, saved(dir))), hens.map(({ at }) => ({ at, value: 1 }))); // prettier-ignore
});

// Breaks: a value raised to a new minimum; a damaged row, one written after the clock too, put right by the way.
const stand3 = (c: any) => (c.resources[HP].regen.by_position.standing = 3);
for (const [name, edit, damage] of [
  ['a minimum above the value', (c) => (c.resources[HP].minimum = 15), pool('hp', '{"at":3600,"rate":0,"remainder":0,"value":12}')], // prettier-ignore
  ['a new pace for a row from the future', stand3, pool('hp', '{"at":99999,"rate":0,"remainder":0,"value":12}')], // prettier-ignore
  ['a new pace for a row without its time', stand3, pool('hp', '{"at":null,"rate":0,"remainder":0,"value":12}')], // prettier-ignore
  ['a new pace for a row without its old one', stand3, pool('hp', '{"at":3600,"remainder":0,"value":12}')], // prettier-ignore
  ['a new pace for a row with a fraction below none', stand3, pool('hp', '{"at":3600,"rate":0,"remainder":-1,"value":12}')], // prettier-ignore
  ['a new pace for the player, and a person whose row has one', stand3, (dir) => sql(dir, `UPDATE state_row SET value = '{"at":25200,"rate":1,"remainder":0,"value":5}' WHERE section = 'resources' AND key LIKE '%"key":"hp"%' AND value NOT LIKE '%rate%'`)], // prettier-ignore
] as [string, (c: any) => void, (dir: string) => void][])
  test(`${name}: the plain refusal, and nothing is written`, (t) => {
    const dir = folder(t);
    launch(dir, START, showcase).close();
    damage(dir);
    const bytes = readFileSync(join(dir, 'save.db'));
    const next = edited(showcase, edit);
    const app = launch(dir, START, carry(showcase, next));
    assert.equal(app.session.failed()?.kind, 'pinned_release_missing');
    app.close();
    assert.deepEqual(readFileSync(join(dir, 'save.db')), bytes);
  });

const F = 'ferry_sampler@0.0.1';
/** `n` things moved from the landing to the green, all at once, every `every` seconds. */
const restock = (c: any, ref: (kind: string, key: string) => object, n: number, every: number) => {
  for (let i = 0; i < n; i++) {
    const key = `sack_${every}_${i}`;
    const at = (room: string) => ({ in: 'room', room: ref('room', room) });
    c.items[`${F}:item/${key}`] = { ...c.items[`${F}:item/lantern`], key, location: at('store') };
    (c.replenish ??= {})[`${F}:replenish/${key}`] = { key, items: [ref('item', key)], from: at('store'), to: at('store'), cap: 1, count: 1, every }; // prettier-ignore
  }
  c.rooms[`${F}:room/store`] = { ...c.rooms[`${F}:room/village_green`], key: 'store', exits: {} };
};
const plain = edited(ferry, () => {});
/** The landing asks a fact the release does not have, from hour `from` to `to`. */
const undrawn = (c: any, ref: (kind: string, key: string) => object, from: number, to: number) => {
  const landing = c.rooms[`${F}:room/ferry_landing`];
  const items = [{ op: 'time_window', from, to }, { op: 'fact_compare', fact: ref('fact', 'gone'), equals: 1 }]; // prettier-ignore
  landing.variants = [{ description: landing.description, when: { op: 'all', items } }];
};

/** The receipt the catch-up would write at `LATER`, of another intent, in the save before it. */
const inTheWay = (dir: string) => {
  const ahead = `${dir}/ahead`;
  mkdirSync(ahead);
  copyFileSync(join(dir, 'save.db'), join(ahead, 'save.db'));
  launch(ahead, LATER, plain).close();
  sql(dir, `ATTACH '${ahead}/save.db' AS ahead;
    INSERT INTO receipt SELECT * FROM ahead.receipt;
    UPDATE receipt SET revision = 0, intent_digest = '${'x'.repeat(64)}', response = '{"kind":"rejected"}';`); // prettier-ignore
  rmSync(ahead, { recursive: true });
};

// Breaks: a save written in its new form that then does not open, for the time away it owes: a clock that faults, past
// the sixteen steps one open takes; a catch-up the store refuses; a page that cannot be drawn where time
// stops, or before it starts.
for (const [name, edit, play] of [
  ['1,025 jobs due at once, after twenty smaller steps', (c, ref) => { restock(c, ref, 1, 600); restock(c, ref, 1024, 4 * 3600); }], // prettier-ignore
  ['a receipt in the way of the catch-up', (c) => (c.text.more = 'more'), inTheWay],
  ['a room that cannot be drawn after seven in the evening', (c, ref) => undrawn(c, ref, 19, 18)],
  ['one that cannot be drawn until seven, when the recap tells the time away', (c, ref) => { undrawn(c, ref, 18, 19); c.manifest.time_policy.recap_after_minutes = 30; }], // prettier-ignore
] as [string, (c: any, ref: any) => void, ((dir: string) => void)?][])
  test(`${name}: the plain refusal, and nothing is written`, (t) => {
    const dir = folder(t);
    launch(dir, START, plain).close();
    play?.(dir);
    const bytes = readFileSync(join(dir, 'save.db'));
    const app = launch(dir, LATER, carry(plain, edited(ferry, edit)));
    assert.equal(app.session.failed()?.kind, 'pinned_release_missing');
    app.close();
    assert.deepEqual(names(dir), ['save.db']);
    assert.deepEqual(readFileSync(join(dir, 'save.db')), bytes);
  });

// Breaks: a good save refused since its time away takes more than one pulse of sixteen steps; the trial waiting for
// ever for room in a full trace, which it may not clear.
test('fifty steps of time away, and a full trace of an older game: the save opens', (t) => {
  const dir = folder(t);
  launch(dir, START, plain).close();
  sql(dir, `INSERT INTO trace (rowid, ordinal, record)
    SELECT -5000, 0, replace(record, (SELECT run_id FROM save), 'an-older-game') FROM trace WHERE ordinal = 0`); // prettier-ignore
  const app = launch(
    dir,
    LATER,
    carry(
      plain,
      edited(ferry, (c, ref) => restock(c, ref, 1, 600)),
    ),
  );
  assert.ok(app.session.game(), JSON.stringify(app.session.failed()));
  app.close();
});
