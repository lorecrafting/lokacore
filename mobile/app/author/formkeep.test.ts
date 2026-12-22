// Web reloads the page on each compiled write (App.tsx): the generic form's open blocks, drafts and
// focused field come back (formwrite.ts, loka-hcnlh.102 F19, loka-hcnlh.106).
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import '../book/__tests__/combat-book.test.ts'; // registers the .tsx loader

test('the open blocks, drafts and focused field outlive a page reload', async () => {
  const stored = new Map<string, string>();
  const hides: (() => void)[] = [];
  Object.assign(globalThis, {
    sessionStorage: {
      getItem: (k: string) => stored.get(k) ?? null,
      setItem: (k: string, v: string) => stored.set(k, v),
    },
    addEventListener: (type: string, f: () => void) => type === 'pagehide' && hides.push(f),
  });
  const page = (n: number) =>
    import(`./build/formwrite.ts?page=${n}`) as Promise<typeof import('./build/formwrite.ts')>;
  const before = await page(1);
  const hide = hides.at(-1)!; // page 1's
  before.opened.add('npcs/warden.json:["daily_schedule"]');
  before.drafts.set('npcs/warden.json:["name"]', 'Ward');
  before.focusing('npcs/warden.json:["name"]', () => {}).onFocus();
  hides.forEach((f) => f());
  const after = await page(2);
  assert.deepEqual([...after.opened], ['npcs/warden.json:["daily_schedule"]']);
  assert.deepEqual([...after.drafts], [['npcs/warden.json:["name"]', 'Ward']]);
  assert.equal(after.focusing('npcs/warden.json:["name"]', () => {}).autoFocus, true);
  assert.equal(after.focusing('npcs/warden.json:["title"]', () => {}).autoFocus, false);
  let wrote = 0;
  after.focusing('npcs/warden.json:["name"]', () => wrote++).onBlur(); // left: written, not refocused
  hides.forEach((f) => f());
  assert.equal(wrote, 1);
  assert.equal((await page(3)).focusing('npcs/warden.json:["name"]', () => {}).autoFocus, false);
  // Breaks: a new shop's sheet not scrolled to the shop, whose write reloads the page before it is drawn;
  // or a field already scrolled to pulling the sheet back on every later reload.
  before.aimAt('npcs/warden.json', ['shop']);
  hide();
  const fresh = await page(4);
  assert.deepEqual(fresh.aim, { key: 'npcs/warden.json:["shop"]', due: true });
  before.aim.due = false; // scrolled to
  hide();
  assert.equal((await page(5)).aim.key, '');
});

// Breaks (audit F4.5): the reload a write causes wiping its Saved, so on web the author never sees it;
// or a Saved past its 2 s brought back, or one still shown after them (no redraw scheduled on the reload).
test("a write's Saved outlives the reload it causes, for the rest of its 2 s", async (t) => {
  const page = (n: number) =>
    import(`./build/formwrite.ts?saved=${n}`) as Promise<typeof import('./build/formwrite.ts')>;
  const hides: (() => void)[] = [];
  const stored = new Map<string, string>();
  Object.assign(globalThis, {
    sessionStorage: {
      getItem: (k: string) => stored.get(k) ?? null,
      setItem: (k: string, v: string) => stored.set(k, v),
    },
    addEventListener: (type: string, f: () => void) => type === 'pagehide' && hides.push(f),
  });
  (await page(1)).wrote('rooms/hut.json:["name"]');
  hides.splice(0).forEach((f) => f());
  const { known } = await import('./build/room.tsx');
  let redraws = 0;
  known.redraw = () => void redraws++;
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() });
  t.after(() => mock.timers.reset());
  const after = await page(2);
  assert.equal(after.isSaved('rooms/hut.json:["name"]'), true);
  assert.equal(after.isSaved('rooms/hut.json:["description"]'), false);
  mock.timers.tick(1000);
  assert.equal([redraws, after.isSaved('rooms/hut.json:["name"]')].join(), '0,true');
  mock.timers.tick(1000);
  assert.equal(
    [redraws, after.isSaved('rooms/hut.json:["name"]')].join(),
    '1,false',
    'redrawn at 2 s',
  );
});
