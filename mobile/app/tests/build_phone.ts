// npm run test:build, second file (tests/build.ts is at its size limit): the layout cases, the phone's
// the pre-walk found (loka-hcnlh.103) and the wide one's (audit F13, F14), in stable Chrome on the
// same showcase copy. The last case writes a name and takes it back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Page } from 'playwright';
import { book, chipped, file, LONG, palette, sheet, undo, until } from './builder.ts';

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
// Breaks (F4): the fit padding only the selection, so a room selected after it, in the walker's
// order (open the map, then tap), has its ＋ handles off the ground; the ground kept at half height
// when the sheet is full. Level -2 (6 by 2 cells, 8 by 4 with the cell round) fits the full-height
// ground at 44 px a cell.
test(
  'Full height grows the ground; a room selected after the fit shows its ＋ handles',
  LONG,
  async () => {
    const p = await book(390);
    await p.getByRole('button', { name: 'Project' }).click(LONG);
    await p.getByRole('button', { name: 'Map', exact: true }).first().click();
    await p.getByRole('button', { name: 'Level down' }).click();
    await p.getByRole('button', { name: 'Level down' }).click();
    const half = (await ground(p).boundingBox())!.height;
    await p.getByRole('button', { name: 'Full height' }).click();
    await p.waitForFunction((h) => {
      const e = [...document.querySelectorAll('[role=dialog] [style*="touch-action: none"]')].find(
        (d) => d.querySelector('[role=button]'),
      );
      return e && e.getBoundingClientRect().height > h + 100;
    }, half);
    const plus = ground(p).getByRole('button', { name: /^New room / });
    const g = (await ground(p).boundingBox())!;
    const off: string[] = [];
    for (const [key, title] of [
      ['sapper_cellar', "Sappers' Cellar"],
      ['drain', 'The Drain'],
    ]) {
      await ground(p)
        .getByRole('button', { name: new RegExp(`^${key}, `) })
        .click();
      await p.getByText(`${title} — selected`).waitFor();
      for (const b of await plus.all()) {
        const r = (await b.boundingBox())!;
        // no slack (F3.1): the map lays out inside the ground's 1 px rule, so a ＋ in its last
        // cell ends at the rule, not 1 px past it
        const inside =
          r.x >= g.x &&
          r.y >= g.y &&
          r.x + r.width <= g.x + g.width &&
          r.y + r.height <= g.y + g.height;
        if (!inside) off.push(`${key}: ${await b.getAttribute('aria-label')} at ${r.x},${r.y}`);
      }
    }
    assert.deepEqual(off, [], `ground ${g.x},${g.y} ${g.width}x${g.height}`);
    await p.close();
  },
);

const top = () =>
  [...document.querySelectorAll('[role=dialog] *')].find(
    (e) => e.scrollHeight > e.clientHeight + 50 && getComputedStyle(e).overflowY !== 'visible',
  );
// Breaks (F17): the restore running once, at the first size change, before the body's rows load,
// so a reload brings the stack back at the top; the head's lines coming with a late /story and
// pushing the place down by their height, a little more on each reload.
test('a reload brings the sheet back where it was scrolled', LONG, async () => {
  const p = await book(390);
  await p.getByRole('button', { name: 'Project' }).click(LONG);
  await p.getByRole('button', { name: 'Edit Crossroads Inn' }).click();
  await sheet(p).getByRole('button', { name: 'Fields' }).click();
  await p.waitForFunction(top);
  await p.evaluate(`(${top})().scrollTop = 300`);
  await p.waitForFunction(() => localStorage.getItem('loka-build')?.includes('"scroll":300'));
  await p.route(/__author\/story/, (r) => setTimeout(() => void r.continue(), 2000));
  await p.reload();
  await sheet(p).getByRole('textbox').first().waitFor();
  await p
    .waitForFunction(`(${top})()?.scrollTop === 300`, undefined, { timeout: 15_000 })
    .catch(async () => {
      const at = `(${top})() ?? {}`;
      const now = `(({ scrollTop, scrollHeight, clientHeight, innerText }) => [scrollTop, scrollHeight, clientHeight, innerText])(${at})`;
      throw new Error(`not back at 300: ${JSON.stringify(await p.evaluate(now))}`);
    });
  await p.close();
});

/** The open sheets' controls under a touch target (size.touch, 44 px) on either side. */
const small = (p: Page) =>
  p.evaluate(() =>
    [
      ...document.querySelectorAll(
        '[role=dialog] :is([role=button], [role=switch], input, textarea)',
      ),
    ]
      .map(
        (e) => [e.getAttribute('aria-label') || e.textContent, e.getBoundingClientRect()] as const,
      )
      .filter(([, r]) => r.width > 0 && (r.width < 44 || r.height < 44))
      .map(([name, r]) => `${name} ${r.width}x${r.height}`),
  );
const wide = (p: Page) => sheet(p).evaluate((e) => Math.round(e.getBoundingClientRect().width));

// Breaks (audit F14.1, F14.2; book-ui.md Wide layout): the docked sheet kept at 384 when the Book's
// full column leaves it 480, or kept at 480 once the notebook column takes the room; a field's rule
// running to the window's edge instead of stopping a space.md (8) short of the sheet's; Delete set an
// act's gap (8) from "Referred to by" instead of a page margin (24); a field under 44 px tall (F13.3).
test(
  'a docked sheet widens to 480 beside the full column; its fields and Delete fit',
  LONG,
  async () => {
    const p = await book(1280);
    await palette(p, 'crossroads_inn');
    assert.equal(await wide(p), 480, '1280 less the 768 column, at most 480');
    const by = (await sheet(p).getByRole('button', { name: 'Referred to by' }).boundingBox())!;
    const drop = (await sheet(p)
      .getByRole('button', { name: /^Delete (?!all)/ })
      .boundingBox())!;
    assert.ok(
      by.x - (drop.x + drop.width) >= 24,
      `Delete ends ${by.x - drop.x - drop.width} px short`,
    );
    await sheet(p).getByRole('button', { name: 'Fields' }).click();
    await sheet(p).locator('input').first().waitFor();
    const edge = await sheet(p).evaluate((e) => e.getBoundingClientRect().right);
    const rules = await sheet(p)
      .locator('input')
      .evaluateAll((all) => all.map((e) => e.getBoundingClientRect().right));
    assert.ok(rules.length > 0, `${rules.length} fields`);
    assert.deepEqual(
      rules.filter((r) => r > edge - 8),
      [],
      `the sheet ends at ${edge}`,
    );
    assert.deepEqual(await small(p), []);
    await p.getByRole('button', { name: 'Project' }).click();
    assert.equal(
      await wide(p),
      384,
      '1280 less the 384 notebook column leaves less than the 768 column',
    );
    await p.close();
  },
);

// Breaks (audit F14.1, F13.3): the Map docked at a sheet's 384 instead of half the free width (640);
// its edge not a named, keyed, dragged separator, or a drag past the Book's half column (1280 less
// 384); a map control under a touch target.
test('the docked Map takes half the width, and its edge moves by key and drag', LONG, async () => {
  const p = await book(1280);
  await p.getByRole('button', { name: 'Map', exact: true }).first().click();
  const edge = p.getByRole('separator', { name: 'Map width' });
  await edge.waitFor();
  assert.equal(await wide(p), 640);
  await edge.focus();
  await p.keyboard.press('ArrowLeft');
  assert.equal(await wide(p), 640 + 44, 'a key moves it a touch target');
  const at = (await edge.boundingBox())!;
  await p.mouse.move(at.x + at.width / 2, at.y + at.height / 2);
  await p.mouse.down();
  await p.mouse.move(at.x - 600, at.y + at.height / 2, { steps: 5 });
  await p.mouse.up();
  assert.equal(await wide(p), 1280 - 384, 'dragged far left, the Book keeps half its column');
  assert.deepEqual(await small(p), []);
  await p.close();
});

// Breaks (audit F13.3): a Room sheet or Fields control under 44 px on a phone (the fields were 20).
test('at 390 every Room sheet and Fields control is a touch target', LONG, async () => {
  const p = await book(390);
  await palette(p, 'crossroads_inn');
  await sheet(p).getByRole('button', { name: 'Referred to by' }).waitFor();
  assert.deepEqual(await small(p), []);
  await sheet(p).getByRole('button', { name: 'Fields' }).click();
  await sheet(p).locator('input').first().waitFor();
  assert.deepEqual(await small(p), []);
  await p.close();
});

// Breaks (audit F13.4, loka-hcnlh.62, not reproduced here): a long sheet's last control below the
// window or under the cues, so no scroll reaches it, at half height or full, at 390x844.
test(
  "a long sheet's last control can be scrolled to and pressed, half and full",
  LONG,
  async () => {
    const p = await book(390);
    await p.setViewportSize({ width: 390, height: 844 });
    await palette(p, 'crossroads_inn');
    await sheet(p).getByRole('button', { name: 'Fields' }).click();
    await sheet(p).locator('input').first().waitFor();
    for (const height of ['half', 'full']) {
      if (height === 'full') await p.getByRole('button', { name: 'Full height' }).click();
      const last = sheet(p).locator('[role=button], input').last();
      await last.scrollIntoViewIfNeeded();
      const hit = await last.evaluate((e) => {
        const r = e.getBoundingClientRect();
        const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
        return r.bottom <= innerHeight && !!top && e.contains(top);
      });
      assert.ok(hit, `${height}: the last control is covered or off the window`);
    }
    await p.close();
  },
);

// Breaks (loka-hcnlh.184.4): a person's own page opening at its top with the part pressed below the fold, at a
// first opening or a second (its files read already), or the page behind it scrolled with it; or a name
// written there still the old one in the field open on the page, as words alone bring no reload.
test(
  'a part pressed on the page is in view on its own page; both show a name written',
  LONG,
  async () => {
    const p = await book(390);
    await p.setViewportSize({ width: 390, height: 560 }); // half of it holds the name and look alone
    await p.getByRole('button', { name: 'Edit hob' }).click();
    const place = { name: 'Placement: Crossroads Inn' };
    const line = p.getByTestId('loka-open').getByRole('button', place);
    const name = 'Hob, the innkeeper';
    const says = (k: string) => file('text.json')['npc.hob.short'] === k;
    for (let i = 0; i < 2; i++) {
      await line.scrollIntoViewIfNeeded();
      const was = await line.boundingBox();
      await line.click();
      const part = sheet(p).getByRole('button', place);
      await part.waitFor();
      await p.waitForTimeout(500); // the slide in. mutate-skip: timing
      const [at, frame] = [(await part.boundingBox())!, (await sheet(p).boundingBox())!];
      assert.ok(at.y >= frame.y && at.y + at.height <= frame.y + frame.height, `${i}: in view`);
      assert.deepEqual(await line.boundingBox(), was, `${i}: the page stands`);
      await p
        .getByRole('button', { name: /^Close$/ })
        .last()
        .click();
    }
    await line.click();
    const field = sheet(p).getByRole('textbox', { name: 'name' });
    assert.equal(await field.inputValue(), name);
    await chipped(p, async () => {
      await field.fill('Hob the host');
      await field.blur();
    });
    await until(() => says('Hob the host'), 'the words in text.json');
    await p.waitForFunction(
      () =>
        document.querySelector<HTMLInputElement>('[data-testid=loka-open] input')?.value ===
        'Hob the host',
    );
    await undo(p).click();
    await until(() => says(name), 'Undo');
    await p.close();
  },
);
