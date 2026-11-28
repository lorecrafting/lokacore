// Web reloads the page on each compiled write (App.tsx): the generic form's open blocks, drafts and
// focused field come back (formwrite.ts, loka-hcnlh.102 F19, loka-hcnlh.106).
import assert from 'node:assert/strict';
import { test } from 'node:test';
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
});
