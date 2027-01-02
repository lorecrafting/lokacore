// What the tests of a fit share: releases edited from a cartridge, and a save read back row by row.
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { TestContext } from 'node:test';
import { presses } from '../../../../kernel/ts/play/press.ts';
import type { GameView } from '../../../../kernel/ts/src/contracts.gen.ts';
import { rulesHash } from '../../../../kernel/ts/src/content/cartridge.ts';
import { INSTALLED } from '../../../../kernel/ts/src/index.ts';
import { read } from '../../../../kernel/ts/test/read.ts';
import type { Carried } from '../fit.ts';
import { cartridgeOf, type Bundled } from '../session.ts';
import type { App } from './app-host.test.ts';
import { bundled, elapsedBundle } from './elapsed-host.test.ts';

export const START = new Date(2027, 0, 1, 12).getTime();
export const LATER = START + 600_000; // 30,000 on the game's clock: the ferry's 64,800 becomes 94,800, 2:20 of day 2

export const ferry = elapsedBundle() as Bundled;
export const rules = (b: Bundled) => rulesHash(cartridgeOf(b));
export const carry = (from: Bundled, into: Bundled, entry: Partial<Carried> = {}): Bundled => ({
  ...into,
  carries: [
    { rules_hash: rules(from), kernel_api: INSTALLED.kernel_api, into: rules(into), ...entry },
  ],
});
export const edited = (from: Bundled, edit: (c: any, ref: Ref) => void) => {
  const c = JSON.parse(from.canonical);
  const { id, version } = c.manifest;
  edit(c, (kind, key) => ({ cartridge_id: id, cartridge_version: version, kind, key }));
  return bundled(c);
};
export type Ref = (kind: string, key: string) => object;

export const folder = (t: TestContext) => {
  const dir = mkdtempSync(join(tmpdir(), 'loka-fit-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  return dir;
};
export const view = (app: App) => app.session.game()!.view().view as GameView;

export const press = (app: App, action: string, direction?: string) => {
  const game = app.session.game()!;
  const offered = presses(view(app), game).filter(
    (i) => i.action_key === action && (!direction || (i.input as any).direction === direction),
  );
  assert.equal(game.invoke(offered[0]!).kind, 'saved', action);
};

export type Row = { section: string; key: string; value: string };
export const saved = (dir: string) => {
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
export const added = (before: { rows: Row[] }, after: { rows: Row[] }) => {
  const old = new Set(before.rows.map((row) => JSON.stringify(row)));
  return after.rows.filter((row) => !old.has(JSON.stringify(row)));
};

export const sql = (dir: string, statement: string) => {
  const save = new DatabaseSync(join(dir, 'save.db'));
  save.exec(statement);
  save.close();
};

/** Zeroes the first page of one table or index of the file. */
export const damage = (path: string, name: string) => {
  const file = new DatabaseSync(path);
  const { n } = file.prepare('SELECT rootpage AS n FROM sqlite_master WHERE name = ?').get(name)!;
  const size = Number(file.prepare('PRAGMA page_size').get()!.page_size);
  file.close();
  writeFileSync(path, readFileSync(path).fill(0, (Number(n) - 1) * size, Number(n) * size));
};

export const showcase = read('protocol/fixtures/toolbox_showcase_hash.json') as Bundled;
export const of = (kind: string, key: string) => `toolbox_showcase@0.0.1:${kind}/${key}`;
