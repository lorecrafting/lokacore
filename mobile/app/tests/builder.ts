// The builder smoke's harness (tests/build.ts): a watched copy of toolbox_showcase, the author preview
// and stable Chrome, started before the cases and stopped after them.
import { spawn, type ChildProcess } from 'node:child_process';
import {
  cpSync,
  existsSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { createServer } from 'node:net';
import { tmpdir } from 'node:os';
import { join, resolve, sep } from 'node:path';
import { after, before } from 'node:test';
import assert from 'node:assert/strict';
import { chromium, type Browser, type Page } from 'playwright';

const app = resolve(import.meta.dirname, '..');
const repo = resolve(app, '../..');
const tmp = mkdtempSync(join(tmpdir(), 'loka-build-'));
export const cart = join(tmp, 'cart');
// under mobile/app: Metro serves only its own tree; a run's own, so two can go at once
const artifact = `.dev-cartridge/builder-${process.pid}/current.json`;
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
  const s = spawn(cmd, args, { cwd, env, stdio: ['ignore', 'pipe', 'pipe'], detached: true });
  servers.push(s);
  s.stderr.on('data', (b) => process.stderr.write(b));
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
export const LONG = { timeout: 300_000 }; // the first page waits out Metro's cold bundle
let browser: Browser;
// when (Date.now(), a file time's clock) the watcher last printed: a compile, its failure on
// stderr, or a Hold's release publishing one
let said = 0;
let held = false; // a compile waits for the page that has the Hold

before(async () => {
  cpSync(join(repo, 'cartridges/toolbox_showcase'), cart, { recursive: true });
  let watching = false; // the watcher's line once its first compile wrote the artifact
  const watcher = serve('bin/loka', ['dev', cart, '--watch'], repo);
  watcher.stderr!.on('data', () => (said = Date.now()));
  watcher.stdout!.on('data', (b) => {
    said = Date.now();
    const news = `${b}`.match(/^(Held|Preview|Text)/gm)?.at(-1);
    if (news) held = /^Held/.test(news);
    watching ||= `${b}`.includes('Watching ');
  });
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
  browser = await chromium.launch({ channel: 'chrome' });
});

after(async () => {
  await browser?.close();
  for (const s of servers)
    try {
      process.kill(-s.pid!, 'SIGTERM');
    } catch {} // already gone
  rmSync(tmp, { recursive: true, force: true });
  rmSync(join(app, artifact, '..'), { recursive: true, force: true });
});

// The newest write under the sources the watcher compiles: the copy, or the world New made beside
// it (build_world.ts). A delete moves its folder's time.
const changed = () =>
  Math.max(
    ...readdirSync(tmp, { recursive: true, encoding: 'utf8' })
      .filter((f) => !f.split(sep).includes('checkpoints')) // the page's save: the watcher compiles none
      .map((f) => statSync(join(tmp, f), { throwIfNoEntry: false })?.mtimeMs ?? 0),
  );
/** Waits until the watcher has printed since the source's last write, then nothing for 2.5 s: a
 * write's compile, and the reload it brings, are over. A slow compile prints seconds after its write.
 */
export async function quiet() {
  await wait(() => said > changed() && Date.now() - said > 2500, 'a quiet watcher'); // mutate-skip: timing
}
export const file = (rel: string) => JSON.parse(readFileSync(join(cart, rel), 'utf8'));
/** The Book at `width` with Build on, its first room drawn. */
export async function book(width: number) {
  // A case's last write compiles (or its Hold releases on close) after the case: let that reload
  // land on no page, not on this one mid-case. A case that failed left its page open, and its Hold with it.
  for (const c of browser.contexts()) await c.close();
  await wait(() => !held, "the last case's Hold gone");
  await quiet();
  const p = await browser.newPage({ viewport: { width, height: 800 } });
  await p.goto(`${url}?dev=1`, LONG);
  await p.getByRole('switch', { name: 'Build' }).click(LONG);
  return p;
}

/** The page or tool that is open, else the place beside the Book's page. */
export const sheet = (p: Page) =>
  p.locator('[role=dialog], body:not(:has([role=dialog])) [role=region]').last();
/** The description's own box, not the one off sight that takes what is typed until it opens (ahead.ts). */
export const described = (p: Page) =>
  p.locator('textarea[aria-label=description]:not([style*="-100vw"])');
export const undo = (p: Page) => p.getByRole('button', { name: /^Undo\b/ }); // the chip names its write: 'Undo Shop'
/** Runs `write`, then waits for the Undo chip Build.tsx keeps to be its: the disk and the reply both
 * come before the gesture ends, and a press before then is not this write's (loka-hcnlh.113). */
export async function chipped(p: Page, write: () => Promise<unknown>) {
  const was = await p.evaluate(() => localStorage.getItem('loka-build-undo'));
  await write();
  await p.waitForFunction((w) => localStorage.getItem('loka-build-undo') !== w, was);
}
export const slowed = (p: Page, url: string | RegExp, ms: number) =>
  p.route(url, async (r) => {
    await new Promise((d) => setTimeout(d, ms));
    await r.continue();
  });
/** Where the button `name` stands once the compile's news is on the page (a line above it, which moves it) and it has stood still,
 * with a hand at work in the page until the press: driven from here, a busy computer's hand would rest too long. */
export const working = async (p: Page, name: string, compiled: () => boolean) => {
  await p.evaluate(() => {
    const hand = setInterval(
      () => dispatchEvent(new KeyboardEvent('keydown', { key: 'Shift' })),
      200,
    );
    addEventListener('mousedown', () => clearInterval(hand), { capture: true, once: true });
  });
  await until(compiled, 'the compile');
  return p.evaluate(async (name) => {
    const all = [...document.querySelectorAll<HTMLElement>('[role=button]')];
    const button = all.findLast((e) => e.innerText === name)!;
    const at = () => button.getBoundingClientRect().toJSON() as DOMRect;
    for (let was = at(), still = 0; still < 3; was = at()) {
      await new Promise((r) => setTimeout(r, 100));
      const told = document.body.textContent!.includes('unreachable from the start');
      still = told && at().y === was.y ? still + 1 : 0;
    }
    return at();
  }, name);
};
/** The next reload is followed by another, as two compiles close together bring them on a busy computer: as soon as the page has
 * read back `key`, what the first left for it, long before it draws a box. */
export const twice = (p: Page, key: string) =>
  p.addInitScript((key) => {
    const read = Storage.prototype.getItem;
    Storage.prototype.getItem = function (k) {
      const found = read.call(this, k);
      if (k === key && found && !read.call(this, 'again'))
        (this.setItem('again', '1'), setTimeout(() => location.reload()));
      return found;
    };
  }, key);
/** Searches the Project panel for `words`, then opens the row named `row` (the top row when none). */
export async function search(p: Page, words: string, row?: RegExp) {
  await p.keyboard.press('Meta+k');
  await p.getByRole('textbox', { name: 'Search names, words and commands' }).fill(words);
  const found = p.getByTestId('loka-found').getByRole('button');
  await (row ? found.filter({ hasText: row }) : found).first().waitFor(); // once /story names the things
  if (row) await found.filter({ hasText: row }).first().click();
  else await p.keyboard.press('Enter');
}
/** Waits up to 15 s for `ok`: a write reaches the disk after the server's compile. */
export async function until(ok: () => boolean, what: string) {
  for (let t = 0; !ok(); t++) {
    assert.ok(t < 150, what);
    await new Promise((r) => setTimeout(r, 100));
  }
}
/** Runs `act`, waits for its write on the disk, then a quiet watcher. A page load is no sign: a write
 * can compile twice, and a reload can beat the reply that opens its sheet (cases open their own). */
export async function wrote(act: () => Promise<unknown>, ok: () => boolean, what: string) {
  await act();
  await until(ok, what);
  await quiet();
}
/** Build's own words on the page and beside it: those drawn under 15 px, and where each line of the open page starts, in px
 * from its left. What is centred, and the marks in the margin, start nowhere. */
export const look = (p: Page) =>
  p.evaluate(() => {
    const small: string[] = [];
    const lines = new Map<Element, { left: number; words: string }>();
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let t = walker.nextNode(); t; t = walker.nextNode()) {
      const e = t.parentElement!;
      const place = e.closest('[role=dialog], [role=region]');
      const range = document.createRange();
      range.selectNodeContents(t);
      const drawn = range.getClientRects()[0];
      const heard = (n: Element | null): boolean => !!n && (n.clientWidth === 1 || heard(n.parentElement)); // prettier-ignore
      if (!place || !t.textContent!.trim() || !drawn || !e.checkVisibility() || heard(e)) continue;
      const words = t.textContent!.slice(0, 40);
      if (parseFloat(getComputedStyle(e).fontSize) < 15) small.push(words);
      if (place.getAttribute('role') !== 'dialog' || e.closest('[aria-hidden]')) continue;
      let block: Element = e;
      while (getComputedStyle(block).display.startsWith('inline')) block = block.parentElement!;
      const centred = (n: Element | null, up = 4): boolean => {
        if (!n || !up) return false;
        const { textAlign, flexDirection, justifyContent, alignItems } = getComputedStyle(n);
        const across = flexDirection === 'row' ? justifyContent : alignItems;
        return [textAlign, across].includes('center') || centred(n.parentElement, up - 1);
      };
      if (centred(block)) continue;
      const left = Math.round(drawn.left - place.getBoundingClientRect().left - place.clientLeft);
      if (left < (lines.get(block)?.left ?? Infinity)) lines.set(block, { left, words });
    }
    // of what stands in one row, the first
    const all = [...lines].map(([b, l]) => ({ ...l, at: b.getBoundingClientRect() }));
    const first = all.filter(
      (l) =>
        !all.some(
          (o) => o.left < l.left && o.at.top < l.at.bottom - 2 && l.at.top < o.at.bottom - 2,
        ),
    );
    return { small, edges: first.map(({ left, words }) => `${left} ${words}`) };
  });

type Seen = { seen: [number, number] };
/** Counts a new page's frames: empty before its Book is drawn, and with the page as it was, which takes a press itself. */
function blanks() {
  const seen: Seen['seen'] = ((globalThis as unknown as Seen).seen = [0, 0]);
  const frame = () => {
    const root = document.querySelector('#root');
    const over = document.elementFromPoint(innerWidth / 2, innerHeight / 2)?.id === 'loka-stay';
    if (over) seen[1] += 1;
    else if (root && !root.childElementCount) seen[0] += 1;
    requestAnimationFrame(frame);
  };
  requestAnimationFrame(frame);
}
/** `act` reloads the Book, and the page stands in sight as it was until the new one is drawn (author/build/stay.ts). */
export async function stays(p: Page, act: () => Promise<void>) {
  await p.addInitScript(blanks);
  const compiled = p.waitForEvent('load', LONG);
  await act();
  await compiled;
  await p.waitForFunction(() => document.querySelector('#root')?.childElementCount && !document.querySelector('#loka-stay')); // prettier-ignore
  const [bare, kept] = await p.evaluate(() => (globalThis as unknown as Seen).seen);
  assert.ok(kept, `the page as it was, shown while the Book opened: ${kept} frames, ${bare} empty`);
  assert.equal(bare, 0, 'no frame of an empty window, nor one a press goes through');
}

export type Lines = [rel: string, ...paths: (string | number)[][]][];
/** Makes each of `lines` unwritten in the throwaway cartridge; the way back. */
export function unwrite(lines: Lines) {
  const was = lines.map(([rel]) => readFileSync(join(cart, rel), 'utf8'));
  for (const [rel, ...paths] of lines) {
    const all = file(rel);
    for (const path of paths) {
      const holder = path.slice(0, -1).reduce((o, k) => o[k], all);
      holder[path.at(-1)!] = rel === 'text.json' ? '~' : { prose: '~' };
    }
    writeFileSync(join(cart, rel), JSON.stringify(all));
  }
  return () => lines.forEach(([rel], i) => writeFileSync(join(cart, rel), was[i]!));
}
