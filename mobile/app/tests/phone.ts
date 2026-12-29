// size: allow 371, a test suite (one WebKit phone, its servers started once), not app source
// npm run test:phone (loka-hcnlh.61): the builder's phase 1-2 acceptance and the Safari save path in
// Playwright WebKit with an iPhone profile (touch, 393 px, iOS UA). The e2e runner cannot turn touch
// on, so this drives Playwright directly, as .storybook/live.ts does. It compiles a copy of
// cellar_sampler with `bin/loka dev --watch`, serves the author preview (`npm run author`) on free
// ports, and stops both. Out of reach of emulation: the real keyboard and the notch.
import { spawn, type ChildProcess } from 'node:child_process';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { after, before, test } from 'node:test';
import assert from 'node:assert/strict';
import { LABEL } from '../book/labels.ts';
import { devices, webkit, type BrowserContext, type Locator, type Page } from 'playwright';
import type { Request, Response } from 'playwright';

const app = resolve(import.meta.dirname, '..');
const repo = resolve(app, '../..');
const tmp = mkdtempSync(join(tmpdir(), 'loka-phone-'));
const cart = join(tmp, 'cart');
const artifact = '.dev-cartridge/phone/current.json'; // under mobile/app: Metro serves only its own tree
// ponytail: a probed port is free only until a server takes it; a clash fails before() as `exited`.
const free = () =>
  new Promise<number>((found) => {
    const probe = createServer().listen(0, () => {
      const { port } = probe.address() as { port: number };
      probe.close(() => found(port));
    });
  });
const [author, preview, metro, ca] = [await free(), await free(), await free(), await free()];
const env = {
  ...process.env,
  CI: undefined, // Metro does not watch files under CI (ci-info), so an edit would never reload the Book
  GITHUB_ACTIONS: undefined,
  LOKA_DEV_CARTRIDGE: artifact,
  LOKA_AUTHOR_PORT: `${author}`,
  LOKA_PREVIEW_PORT: `${preview}`,
  LOKA_METRO_PORT: `${metro}`,
  LOKA_CA_PORT: `${ca}`,
};
const url = `http://localhost:${preview}/`;
const servers: ChildProcess[] = [];
const serve = (cmd: string, args: string[], cwd: string) => {
  const s = spawn(cmd, args, { cwd, env, stdio: ['ignore', 'pipe', 'inherit'], detached: true });
  servers.push(s);
  return (s.stdout.resume(), s); // drained: a full pipe would stall the server
};
// Polls `ok` until true; fails early when a server has exited, as nothing then would answer.
async function wait(ok: () => boolean | Promise<boolean>, what: string) {
  for (
    const start = performance.now();
    !(await ok());
    await new Promise((r) => setTimeout(r, 500))
  ) {
    const dead = servers.find((s) => s.exitCode !== null || s.signalCode !== null);
    if (dead)
      throw new Error(`${dead.spawnargs.join(' ')} exited: ${dead.exitCode ?? dead.signalCode}`);
    if (performance.now() - start > 120_000) throw new Error(`${what} not in 120 s`);
  }
}
// iPhone 15: 393 x 659, touch, iOS Safari UA. A persistent profile, as Safari's: an ephemeral
// WebKit context opens no OPFS, so the save could not be opened at all.
const phone = (name: string) =>
  webkit.launchPersistentContext(join(tmp, name), {
    ...devices['iPhone 15'],
    reducedMotion: 'reduce', // the cross-fade: headless software rendering draws the curl too slowly
  });
const LONG = { timeout: 300_000 }; // the first page waits out Metro's cold bundle
let heard = ''; // the watcher's last lines, for a reload that never comes

before(async () => {
  cpSync(join(repo, 'cartridges/cellar_sampler'), cart, { recursive: true });
  let watching = false; // the watcher's line once its first compile wrote the artifact
  serve('bin/loka', ['dev', cart, '--watch'], repo).stdout.on(
    'data',
    (b) => ((heard = (heard + b).slice(-500)), (watching ||= `${b}`.includes('Watching '))),
  );
  await wait(() => watching, 'the watcher');
  assert.ok(existsSync(join(app, artifact)), 'bin/loka dev compiled the copy');
  serve('node', ['preview-server.cjs'], app);
  await wait(
    () =>
      fetch(url).then(
        (r) => r.ok,
        () => false,
      ),
    'the preview',
  );
});

after(async () => {
  await ctx?.close(); // the builder's profile lives in tmp
  for (const s of servers)
    try {
      process.kill(-s.pid!, 'SIGTERM');
    } catch {} // already gone
  rmSync(tmp, { recursive: true, force: true });
  rmSync(join(app, artifact, '..'), { recursive: true, force: true });
});

const room = (p: Page, name: string) => p.getByRole('button', { name: `${name}, look` });
// One step by the footer's walking key (tests/steps.ts); the keys listen once the last step landed.
async function go(p: Page, key: string, to: string) {
  await p.waitForTimeout(250);
  await p.getByRole('button', { name: 'Map', exact: true }).last().press(key);
  await room(p, to).waitFor();
}

// A warm page's wait, naming what it showed instead: a failed open waits for a tap (loka-4ndk5).
const back = (p: Page, l: Locator) =>
  l.waitFor({ timeout: 60_000 }).catch(async () => {
    throw new Error(`no ${l} in 60 s: ${await p.evaluate('document.body.innerText')}`);
  });
test(
  'the save holds ten actions over two reloads, and a second tab waits on Try again',
  LONG,
  async () => {
    const ctx = await phone('save');
    try {
      const p = ctx.pages()[0] ?? (await ctx.newPage());
      await p.goto(url, LONG);
      await room(p, 'Ferry Landing').tap(LONG);
      // nine steps up and down a line of rooms; only the last reaches North Gate, so a save short of it shows
      for (const [key, to] of [
        ['ArrowUp', 'Well Lane'],
        ['ArrowUp', 'Village Green'],
        ['ArrowDown', 'Well Lane'],
        ['ArrowDown', 'Ferry Landing'],
        ['ArrowUp', 'Well Lane'],
        ['ArrowUp', 'Village Green'],
        ['ArrowDown', 'Well Lane'],
        ['ArrowUp', 'Village Green'],
        ['ArrowUp', 'North Gate'],
      ])
        await go(p, key, to);
      // Catches: the OPFS save (patch-sqlite-web.cjs) not persisting over a reload.
      for (const _ of [1, 2]) {
        await p.reload();
        await back(p, room(p, 'North Gate'));
      }
      // Catches: a second tab crashing or offering only Start over on the held save, not Try again
      // (loka-hcnlh.19.2/.19.3); and Try again not reopening once the first tab lets go.
      const second = await ctx.newPage();
      await second.goto(url);
      await back(second, second.getByRole('button', { name: 'Try again' }));
      await p.close();
      await second.getByRole('button', { name: 'Try again' }).tap();
      await back(second, room(second, 'North Gate'));
    } finally {
      await ctx.close();
    }
  },
);

let ctx: BrowserContext;
let p: Page;
const sheet = () => p.getByRole('dialog');
const until = async (ok: () => boolean | Promise<boolean>, what: string) => {
  for (const start = performance.now(); !(await ok()); await new Promise((r) => setTimeout(r, 200)))
    if (performance.now() - start > 20_000) throw new Error(`not ${what} in 20 s`);
};
const said = () =>
  JSON.parse(readFileSync(join(cart, 'text.json'), 'utf8'))['room.ferry_landing.description'];
const exits = (key: string) =>
  JSON.parse(readFileSync(join(cart, `rooms/${key}.json`), 'utf8')).exits ?? {};
const built = () => JSON.parse(readFileSync(join(app, artifact), 'utf8')).sha256;
const path = (u: string) => new URL(u).pathname;
/** Runs a structural write's `gesture`, then waits for the Book that loaded its compile: App.tsx keeps
 * the artifact hash it loaded as loka_dev_hash (a 'load' event already gone hangs a wait on it).
 * Resolves the POSTs sent; a timeout names them, page errors, their replies, the sheet and the watcher. */
async function reloads(gesture: () => Promise<unknown>) {
  const was = built();
  const [sent, answered]: string[][] = [[], []];
  const post = (r: Request) => void (r.method() === 'POST' && sent.push(path(r.url())));
  const fault = (e: Error) => void sent.push(`a page error: ${e.message}`);
  const reply = (r: Response) =>
    void (r.request().method() === 'POST' && answered.push(`${path(r.url())} ${r.status()}`));
  const hash = () =>
    p.evaluate(() => (globalThis as { loka_dev_hash?: string }).loka_dev_hash).catch(() => '');
  p.on('request', post).on('response', reply).on('pageerror', fault);
  try {
    await gesture();
    await wait(async () => built() !== was && (await hash()) === built(), 'a reload');
    return sent;
  } catch (e) {
    const shown = await p.locator('[role=dialog]').allInnerTexts(); // a refusal shows at its top
    // which build the page plays, and where its last touches landed: a lost press or a lost reload
    const page = await p.evaluate(() => [
      (globalThis as { loka_dev_hash?: string }).loka_dev_hash,
      sessionStorage.getItem('loka-behind'),
      ...((globalThis as { touches_?: string[] }).touches_ ?? []).slice(-8),
    ]);
    const why = `page ${page}; built ${built()}; sent ${sent}; answered ${answered}; the sheet: ${shown}; the watcher: ${heard}`;
    throw new Error(`${(e as Error).message}; ${why}`);
  } finally {
    p.off('request', post).off('response', reply).off('pageerror', fault);
  }
}

// The builder's page, opened once with Build on; the checks run in order.
let opened: Promise<void> | undefined;
const builder = () =>
  (opened ??= (async () => {
    ctx = await phone('build');
    await ctx.addInitScript(() => {
      const seen: string[] = ((globalThis as { touches_?: string[] }).touches_ = []);
      for (const type of ['touchstart', 'click', 'scroll'])
        addEventListener(
          type,
          (e) => {
            const on = (e.target as HTMLElement).innerText?.slice(0, 20).replace(/\n/g, ' ');
            seen.push(`${type} [${on}] ${Math.round(performance.now())}`);
          },
          true,
        );
    });
    p = ctx.pages()[0] ?? (await ctx.newPage());
    await p.goto(`${url}?dev=1`, LONG);
    await p.getByRole('switch', { name: 'Build' }).tap(LONG);
    await p.getByRole('button', { name: /^Behind this page/ }).tap();
    await p.getByRole('button', { name: 'About this room' }).waitFor();
  })());

// Catches: the pane standing beside the page at phone width (WIDE), a sheet that leaves some of the page showing under it
// or hides the strip's tabs, a row overflowing it, or a Back that does not say where it goes.
test('a sheet covers the page, under the strip, and Back gives it back', LONG, async () => {
  await builder();
  await p.getByRole('button', { name: 'About this room' }).tap();
  await p.getByRole('button', { name: 'All settings', exact: true }).tap();
  const { width, height } = p.viewportSize()!;
  // its slide: up to the strip and the play line under it, a touch target each
  await until(async () => (await sheet().boundingBox())!.y <= 2 * 44 + 2, 'risen');
  const at = (await sheet().boundingBox())!;
  assert.deepEqual([at.x, at.width, Math.round(at.y + at.height)], [0, width, height]);
  const tab = (await p.getByRole('button', { name: 'Map', exact: true }).first().boundingBox())!;
  assert.ok(tab.y + tab.height <= at.y, `the tabs end at ${tab.y + tab.height}, over ${at.y}`);
  assert.equal(await sheet().getAttribute('aria-modal'), 'true');
  assert.ok(await p.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
  await sheet()
    .getByRole('button', { name: /^Back to / })
    .tap();
  await until(async () => !(await sheet().count()), 'back on the page');
});

// Catches: a tap on a line not opening its in-place field, Save not writing, or Undo not
// putting the words back.
test('a line edits in place, and Undo puts it back', LONG, async () => {
  await builder();
  const line = p.getByRole('button', { name: /^Reeds crowd .*, edit$/ });
  const was = said();
  await line.tap();
  await p.getByRole('textbox', { name: 'description' }).fill('A wet landing.'); // About this room has its own
  await p.getByRole('button', { name: 'Save' }).tap();
  await p.getByRole('button', { name: 'A wet landing., edit' }).waitFor();
  assert.equal(said(), 'A wet landing.', 'Save wrote the source');
  await p.getByRole('button', { name: 'Undo' }).tap();
  await p.getByRole('button', { name: `${was}, edit` }).waitFor();
  assert.equal(said(), was, 'Undo wrote the old words back');
});

// Catches: an exit gesture of the page that taps but writes nothing, or writes the wrong face.
test('the page adds an exit, makes one one-way and deletes one', LONG, async () => {
  await builder();
  const ways = () => p.getByTestId('loka-ways');
  // an exit edit is a structural compile: the Book reloads
  const side = (name: RegExp) => ways().getByRole('button', { name }).tap();
  await side(/^No exit south/);
  await reloads(async () => {
    await ways().getByRole('button', { name: 'New room' }).tap();
    // the new room's fields opened over it, the cursor in its name: the compile waits till that is left
    await sheet()
      .getByRole('button', { name: /^Back to / })
      .tap();
  });
  await ways()
    .getByRole('button', { name: /^South leads to / })
    .first()
    .waitFor();
  assert.ok(exits('ferry_landing').south, 'the new exit is in the source');
  await side(/^North leads to Well Lane/);
  await reloads(() => ways().getByRole('button', { name: 'One-way' }).tap());
  await until(() => exits('well_lane').south === undefined, 'one-way');
  assert.ok(exits('ferry_landing').north, 'the near face stays');
  const grown = exits('ferry_landing').south.to;
  await side(/^South leads to /);
  await reloads(() => ways().getByRole('button', { name: 'Remove', exact: true }).tap());
  await until(() => exits('ferry_landing').south === undefined, 'deleted');
  assert.equal(exits(grown).north, undefined, 'the far face goes too');
});

// Catches: the page's Add not making a person in this room, or its compile's reload shutting the new one.
test("the page's Add makes a person and opens it in place", LONG, async () => {
  await builder();
  const press = (name: string) =>
    p.getByTestId('loka-here').getByRole('button', { name, exact: true }).tap();
  await press('Add a person or item');
  await reloads(async () => {
    await press('Person');
    await p.getByRole('textbox', { name: 'Name', exact: true }).blur(); // the compile waits for it
  });
  await p.getByRole('button', { name: 'Edit who they are' }).waitFor();
  await p.getByText('They start in Ferry Landing.').waitFor();
});

// Catches: a match tap after typing letting the field's blur (which a browser sends before the
// press) read its refusal aloud, or the tap writing other than once. No sampler room key is a prefix
// of another, so a blur writing a typed key first is world.test.ts's CLICK case.
test('a long-list field: lantern, then a tap on lantern_cellar writes only it', LONG, async () => {
  await builder();
  const entry = () => JSON.parse(readFileSync(join(cart, 'cartridge.json'), 'utf8')).entry;
  const was = entry();
  await p.getByRole('button', { name: 'Project' }).tap();
  await sheet().getByRole('link', { name: 'World settings' }).tap();
  await sheet().getByRole('button', { name: 'Edit beginning' }).tap();
  await sheet().getByRole('button', { name: 'Ferry Landing', exact: true }).tap();
  const field = sheet().getByRole('textbox', { name: 'Room the player starts in' });
  await field.tap();
  await field.fill('lantern');
  await sheet().getByText('No room is called “lantern”.').waitFor();
  // what the sheet's polite lines say, kept over the write's reload; the strip's Building… is outside it
  await p.evaluate(() => {
    sessionStorage.told = '';
    for (const n of document.querySelectorAll('[role=dialog] [aria-live=polite]'))
      new MutationObserver(
        () => n.textContent && (sessionStorage.told += `${n.textContent}\n`),
      ).observe(n, { subtree: true, childList: true, characterData: true });
  });
  // a room picked by its title (loka-hcnlh.128); a new entry is structural: the Book reloads
  const sent = await reloads(() => sheet().getByRole('button', { name: 'Lantern Cellar' }).tap());
  assert.equal(await p.evaluate(() => sessionStorage.told), '');
  assert.equal(entry(), 'lantern_cellar', 'picked');
  assert.equal(sent.filter((s) => s.endsWith('/__author/change')).length, 1, 'one write');
  await p.getByRole('button', { name: 'Undo' }).tap(); // the reloaded strip's chip, read back from /journal
  await until(() => entry() === was, 'one Undo');
});
