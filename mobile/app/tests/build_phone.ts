// npm run test:build, second file (tests/build.ts is at its size limit): the phone layout the
// pre-walk found (loka-hcnlh.103), in stable Chrome at 390 px on the same showcase copy. Read only.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Page } from 'playwright';
import { book, LONG, palette, sheet } from './builder.ts';

// Breaks (F3): the six Join buttons of a room with no exit squeezing its Exit to field (5.8 px).
test('a room with every side free keeps a usable Exit to field at 390', LONG, async () => {
  const p = await book(390);
  await palette(p, 'larder');
  const box = await sheet(p).getByRole('textbox', { name: 'Exit to' }).boundingBox();
  assert.ok(box!.width >= 150, `Exit to is ${box!.width} px`);
  await p.close();
});

const ground = (p: Page) =>
  sheet(p)
    .locator('[style*="touch-action: none"]')
    .filter({ has: p.getByRole('button') });
// Breaks (F4): the default fit centred on the current room, not the selection, so the selected
// room's ＋ handles sit off the ground; the ground kept at half height when the sheet is full.
test(
  'the map shows the selection with its ＋ handles; Full height grows the ground',
  LONG,
  async () => {
    const p = await book(390);
    await p.evaluate(() => localStorage.setItem('loka-build-map', 'larder')); // the selection kept
    await p.reload();
    await p.getByRole('button', { name: 'Notebook' }).click(LONG);
    await p.getByRole('button', { name: 'Map', exact: true }).first().click();
    const plus = ground(p).getByRole('button', { name: /^New room / });
    await plus.first().waitFor();
    const g = (await ground(p).boundingBox())!;
    const off: string[] = [];
    for (const b of await plus.all()) {
      const r = (await b.boundingBox())!;
      const inside =
        r.x >= g.x &&
        r.y >= g.y &&
        r.x + r.width <= g.x + g.width &&
        r.y + r.height <= g.y + g.height;
      if (!inside) off.push(`${await b.getAttribute('aria-label')} at ${r.x},${r.y}`);
    }
    assert.deepEqual(off, [], `ground ${g.x},${g.y} ${g.width}x${g.height}`);
    await p.getByRole('button', { name: 'Full height' }).click();
    await p.waitForFunction((h) => {
      const e = [...document.querySelectorAll('[role=dialog] [style*="touch-action: none"]')].find(
        (d) => d.querySelector('[role=button]'),
      );
      return e && e.getBoundingClientRect().height > h + 100;
    }, g.height);
    await p.close();
  },
);

const top = () =>
  [...document.querySelectorAll('[role=dialog] *')].find(
    (e) => e.scrollHeight > e.clientHeight + 50 && getComputedStyle(e).overflowY !== 'visible',
  );
// Breaks (F17): the restore running once, at the first size change, before the body's rows load,
// so a reload brings the stack back at the top.
test('a reload brings the sheet back where it was scrolled', LONG, async () => {
  const p = await book(390);
  await p.getByRole('button', { name: 'Notebook' }).click(LONG);
  await p.getByRole('button', { name: 'Edit Crossroads Inn' }).click();
  await sheet(p).getByRole('button', { name: 'Fields' }).click();
  await p.waitForFunction(top);
  await p.evaluate(`(${top})().scrollTop = 300`);
  await p.waitForFunction(() => localStorage.getItem('loka-build')?.includes('"scroll":300'));
  await p.reload();
  await p.waitForFunction(`(${top})()?.scrollTop === 300`, undefined, { timeout: 15_000 });
  await p.close();
});
