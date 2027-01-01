// A save opens in an app whose words changed and nothing else (docs/system/save.md, When only words changed;
// loka-tf2yw.22), on Node with real SQLite. What must not change is measured against the same play with the old words.
import assert from 'node:assert/strict';
import { copyFileSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { presses } from '../../../kernel/ts/play/press.ts';
import type { GameView } from '../../../kernel/ts/src/contracts.gen.ts';
import { read } from '../../../kernel/ts/test/read.ts';
import { gen } from '../../../kernel/ts/test/sim.ts';
import type { Intent } from '../../packages/game-view/session.ts';
import { newWorld } from '../../../kernel/ts/src/index.ts';
import {
  bundled,
  elapsedBundle,
  elapsedHost,
  receipts,
  sqliteHost,
} from './__tests__/elapsed-host.test.ts';
import { openStory } from './authority.ts';
import { cartridgeOf, CONTEXT, openGame, SEED, type Bundled } from './session.ts';

const edited = (from: Bundled, edit: (c: any) => void) => {
  const c = JSON.parse(from.canonical);
  edit(c);
  return bundled(c);
};
/** Every word a player or an author reads, by where the cartridge keeps them (cartridge.md): none is left as it was. */
const reworded = (from: Bundled) =>
  edited(from, (c) => {
    for (const [i, key] of Object.keys(c.text).entries()) c.text[key] = `Reworded ${i}.`;
    for (const fact of Object.values(c.facts) as any[]) fact.meaning = 'Reworded.';
    c.manifest.title = 'Reworded';
  });
const file = (t: TestContext) => {
  const dir = mkdtempSync(join(tmpdir(), 'loka-words-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return join(dir, 'save.db');
};
const pinOf = (sql: ReturnType<typeof sqliteHost>['sql']) =>
  JSON.parse(sql.prepare('SELECT pin FROM save').get()!.pin as string);

const PRESSES = 200;
/** Opens the save at `path` and presses on: what `press` answers, each decision, then every row. */
function played(
  path: string,
  bundle: Bundled,
  press: (i: number, view: () => GameView, game: ReturnType<typeof openGame>) => Intent,
) {
  const clock = { wall: 10000, mono: 0 };
  const { sql, game } = elapsedHost(path, clock, bundle);
  const decisions = [];
  for (let i = 0; i < PRESSES; i++) {
    for (const k of ['wall', 'mono'] as const) clock[k] += i % 50 === 49 ? 600_000 : 3_000;
    game.pulse('active');
    decisions.push(game.invoke(press(i, () => game.view().view as GameView, game)));
  }
  const tables = ['head', 'state_row', 'receipt', 'save', 'elapsed', 'report'];
  const rows = tables.map((t) => sql.prepare(`SELECT * FROM ${t}`).all());
  const pin = pinOf(sql);
  (rows[3]![0] as { pin: unknown }).pin = { ...pin, content_hash: 'the release that runs' };
  sql.close();
  return { decisions, rows, runs: pin.content_hash };
}

// Breaks: a word that decides something, is saved in a row or is counted as a rule (the save then refuses); a pin
// left on the old release. The showcase has every mechanic; 200 presses on the saved game, the same on both.
test('with every word changed a save opens, and the same presses leave the same rows and decisions', (t) => {
  const old = read('protocol/fixtures/toolbox_showcase_hash.json') as Bundled;
  const words = reworded(old);
  const reached = new Set<string>();
  for (const seed of [9, 10, 18]) {
    const [path, copy] = [file(t), file(t)];
    const g = gen(seed);
    const intents: Intent[] = [];
    const any = (_: number, view: () => GameView, game: ReturnType<typeof openGame>) => {
      const offered = presses(view(), game);
      const kinds = [...new Set(offered.map((o) => o.action_key))]; // by kind: one with many buttons is not pressed most
      const untried = kinds.filter((k) => !intents.some((i) => i.action_key === k));
      const kind =
        kinds.includes('move' as never) && !g.int(3)
          ? 'move'
          : g.pick(untried.length ? untried : kinds);
      intents.push(g.pick(offered.filter((o) => o.action_key === kind)));
      return intents.at(-1)!;
    };
    played(path, old, any);
    copyFileSync(path, copy);
    intents.length = 0;
    const before = played(path, old, any);
    const after = played(copy, words, (i) => intents[i]!);
    assert.deepEqual(after.decisions, before.decisions);
    assert.deepEqual(after.rows, before.rows);
    assert.deepEqual([before.runs, after.runs], [old.sha256, words.sha256]);
    for (const i of intents) reached.add(i.action_key);
  }
  // The walks fight with moves, flee, buy, take an errand, dress and play dice: a walk that stays in bed proves little.
  for (const kind of [
    'attack',
    'flee',
    'buy_plot',
    'wizard_errand',
    'wear',
    'throw_bones',
    'strong_blow',
  ])
    assert.ok(reached.has(kind), kind);
});

const ferry = elapsedBundle();
const words = reworded(ferry);
const open = (host: ReturnType<typeof sqliteHost>, bundle: Bundled) => {
  const fresh = newWorld(cartridgeOf(bundle), CONTEXT as never, SEED as never);
  return openStory(host.db, [{ content_hash: bundle.sha256, fresh }], host.host);
};
type Open = Extract<ReturnType<typeof openStory>, { kind: 'open' }>;
const LOOK = (story: Open) => ({
  invocation_id: 'bbbbbbbb-0000-4000-8000-000000000001',
  actor_id: story.world().character,
  action_key: 'look',
  target_ids: [],
  input: {},
});
/** A closed save of the old words with one press in it, then changed by `edit`, SQL; and the press's answer. */
const pressed = (t: TestContext, edit = '') => {
  const path = file(t);
  const a = sqliteHost(path);
  const story = open(a, ferry) as Open;
  const answer = story.invoke(LOOK(story));
  assert.equal(answer.kind, 'saved');
  a.sql.exec(edit);
  a.sql.close();
  return { path, answer };
};

// Breaks: a changed rule or any other kernel_api let in along with the words; a rules_hash not compared, or one the
// pin lacks taken as a match; a refusal that writes, or a pin moved before the save's own checks.
const pin = (value: string) => `UPDATE save SET pin = ${value}`;
const faster = edited(words, (c) => (c.manifest.time_policy.rate = 51)); // 50 in the save's release
for (const [name, next, edit, kind = 'pinned_release_missing'] of [
  ['a changed number', faster, undefined],
  ['another kernel_api', words, pin("json_set(pin, '$.kernel_api', '1.0')")],
  ['another rules_hash in the pin', words, pin("json_set(pin, '$.rules_hash', 'another')")],
  ['no rules_hash in the pin', words, pin("json_remove(pin, '$.rules_hash')")],
  ['a damaged save', words, "UPDATE head SET rng = '[]'", 'save_corrupt'],
] as const)
  test(`changed words with ${name} are refused, and nothing is written`, (t) => {
    const { path } = pressed(t, edit);
    const bytes = readFileSync(path);
    const b = sqliteHost(path);
    assert.equal(open(b, next).kind, kind);
    b.sql.close();
    assert.deepEqual(readFileSync(path), bytes);
  });

// Breaks: a COMMIT of the new pin that failed taken for done (play goes on under a pin the save does not hold), or one
// that leaves a save the next open refuses; a trace that goes on naming the old release; a press from before the
// change, sent again, decided a second time.
for (const kind of ['failed', 'lost'] as const)
  test(`a ${kind} COMMIT of the new pin stops the open; the next open plays, and an old press keeps its answer`, (t) => {
    const { path, answer } = pressed(t);
    const a = sqliteHost(path);
    a.sql.exec(`PRAGMA foreign_keys = ON; CREATE TABLE parent (id INTEGER PRIMARY KEY);
      CREATE TABLE child (id INTEGER REFERENCES parent DEFERRABLE INITIALLY DEFERRED)`);
    Object.assign(a.fault, { kind, armed: true });
    assert.throws(() => open(a, words), /outcome of the pin move unknown/);
    assert.equal(pinOf(a.sql).content_hash, (kind === 'failed' ? ferry : words).sha256);
    a.sql.close();
    const b = sqliteHost(path);
    const story = open(b, words) as Open;
    assert.equal(story.kind, 'open');
    assert.equal(pinOf(b.sql).content_hash, words.sha256);
    assert.deepEqual(story.invoke(LOOK(story)), { ...answer, replay: true });
    assert.equal(receipts(b.sql), 1);
    assert.equal(JSON.parse(story.trace().at(-1)!).ids.content_hash, words.sha256);
    b.sql.close();
  });
