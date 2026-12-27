// size: allow 450, its cases share one served world
// npm run test:build, second file (tests/build.ts is at its size limit): the layout cases, the phone's
// (loka-hcnlh.103) and the wide one's (audit F13, F14), on the same copy. The last writes a name and takes it back.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { Page } from 'playwright';
import { LABEL } from '../book/labels.ts';
import { book, chipped, file, LONG, look, search, sheet, undo, until } from './builder.ts';

/** A room's own page: Everything else open, down to what uses it. */
const rest = async (p: Page) => {
  await sheet(p).getByRole('button', { name: 'Everything else' }).click();
  await sheet(p).getByRole('button', { name: 'Referred to by' }).waitFor();
};
const openFieldNamed = async (p: Page, name: string) => {
  await sheet(p).getByRole('button', { name: 'All settings' }).click();
  await sheet(p).getByRole('button', { name, exact: true }).click();
  await sheet(p).locator('input, textarea').first().waitFor();
};

// Breaks (loka-pi0di): the window scrolled by the focus a sheet's title takes as it rises from under it, the strip gone.
test('a sheet that rises on a phone scrolls nothing', LONG, async () => {
  const p = await book(390);
  await p.evaluate(() => {
    const w = globalThis as unknown as { moved: number };
    w.moved = 0;
    document.addEventListener('scroll', (e) => e.target === document && w.moved++, true);
  });
  for (const tab of ['Map', 'Project']) {
    await p.getByRole('button', { name: tab, exact: true }).first().click();
    await sheet(p).waitFor();
    await p.waitForTimeout(500); // the slide in. mutate-skip: timing
  }
  assert.equal(await p.evaluate(() => (globalThis as unknown as { moved: number }).moved), 0);
  await p.close();
});

// Breaks (F3): an open side's acts squeezing the field that finds a room by name (it was 5.8 px).
test('a free side keeps a usable field at 390', LONG, async () => {
  const p = await book(390);
  await search(p, 'larder');
  await sheet(p).getByRole('button', { name: 'No exit south.' }).click();
  const box = await sheet(p).getByRole('textbox', { name: 'or a room by name' }).boundingBox();
  assert.ok(box!.width >= 150, `the field is ${box!.width} px`);
  await p.close();
});

const ground = (p: Page) =>
  sheet(p)
    .locator('[style*="touch-action: none"]')
    .filter({ has: p.getByRole('button') });
// Breaks (F4): the fit padding only the selection, so a room selected after it, in the walker's
// order (open the map, then tap), has its ＋ handles off the ground; the ground short of the pane it is in, or the
// selection's bar under the window. Level -2 (6 by 2 cells, 8 by 4 with the cell round) fits the ground at 44 px a cell.
test(
  'the Map fills the phone; a room selected after the fit shows its ＋ handles',
  LONG,
  async () => {
    const p = await book(390);
    await p.getByRole('button', { name: 'Map', exact: true }).first().click();
    await p.getByRole('button', { name: 'Level down' }).click();
    await p.getByRole('button', { name: 'Level down' }).click();
    await p.getByRole('button', { name: 'Fit' }).click();
    const [pane, all] = [(await sheet(p).boundingBox())!, (await ground(p).boundingBox())!];
    assert.ok(all.width === 390 && all.height > pane.height * 0.75, `${all.width}x${all.height}`);
    const fit = (await p.getByRole('button', { name: 'Fit' }).boundingBox())!;
    assert.ok(fit.x + fit.width <= 390 - 24, `the controls end at ${fit.x + fit.width}`);
    const plus = ground(p).getByRole('button', { name: /^New room / });
    const off: string[] = [];
    for (const [key, title] of [
      ['sapper_cellar', "Sappers' Cellar"],
      ['drain', 'The Drain'],
    ]) {
      await ground(p)
        .getByRole('button', { name: new RegExp(`^${key}, `) })
        .click();
      await p.getByText(`${title} — selected`).waitFor();
      const g = (await ground(p).boundingBox())!; // the bar takes its foot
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
    assert.deepEqual(off, []);
    const act = (await sheet(p).getByRole('button', { name: 'Go there' }).boundingBox())!;
    assert.ok(act.y + act.height <= p.viewportSize()!.height, `Go there ends at ${act.y}`);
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
  await p.setViewportSize({ width: 390, height: 480 }); // more than 150 px of it under the foot
  await search(p, 'crossroads_inn');
  await rest(p);
  await sheet(p).getByRole('button', { name: 'All settings' }).click();
  await sheet(p).getByRole('button', { name: 'Back to Crossroads Inn' }).waitFor(); // not the page it opened from
  await p.waitForFunction(top);
  await p.evaluate(`(${top})().scrollTop = 150`);
  await p.waitForFunction(() => localStorage.getItem('loka-build')?.includes(':150'));
  await p.route(/__author\/story/, (r) => setTimeout(() => void r.continue(), 1200));
  await p.route(/__author\/source/, (r) => setTimeout(() => void r.continue(), 600));
  // Break (loka-pi0di): the browser's own keeping of a line in view, as rows load over it, taken for the author's scroll:
  // seen each time only where the page hears late that it grew
  await p.addInitScript(() => {
    const late =
      (f: ResizeObserverCallback): ResizeObserverCallback =>
      (e, o) =>
        void setTimeout(() => f(e, o), 60);
    const Real = ResizeObserver;
    globalThis.ResizeObserver = class extends Real { constructor(f: ResizeObserverCallback) { super(late(f)); } }; // prettier-ignore
  });
  const tall = await p.evaluate(`(${top})().scrollHeight`);
  await p.reload();
  await sheet(p).getByText('For a programmer').waitFor();
  await p.waitForFunction(`(${top})()?.scrollHeight >= ${tall} - 10`); // whole again: it stood right on the way there
  await p.waitForTimeout(300); // the late word of it. mutate-skip: timing
  await p
    .waitForFunction(`(${top})()?.scrollTop === 150`, undefined, { timeout: 5000 })
    .catch(async () => {
      const at = `(${top})() ?? {}`;
      const now = `(({ scrollTop, scrollHeight, clientHeight, innerText }) => [scrollTop, scrollHeight, clientHeight, innerText])(${at})`;
      throw new Error(`not back at 150: ${JSON.stringify(await p.evaluate(now))}`);
    });
  await p.close();
});

/** The open sheets' controls under `least` px tall or 44 wide (size.touch, or a mouse's row); a name in a sentence is as tall as its line. */
const small = (p: Page, least = 44) =>
  p.evaluate(
    (least) =>
      [
        ...document.querySelectorAll(
          ':is([role=dialog], [role=region]) :is([role=button], [role=link], [role=switch], input, textarea)',
        ),
      ]
        .filter((e) => !e.className.includes('textHasAncestor')) // a name among a sentence's words (react-native-web's mark)
        .map(
          (e) =>
            [e.getAttribute('aria-label') || e.textContent, e.getBoundingClientRect()] as const,
        )
        .filter(([, r]) => r.width > 0 && (r.width < 44 || r.height < least))
        .map(([name, r]) => `${name} ${r.width}x${r.height}`),
    least,
  );

// Breaks (audit 2026-12-22; book-ui.md, Page and pane): a pane beside the page before one is asked for; the page moved,
// narrowed or its lines turned by Build or by what is open beside it (its text stood at five places at 1440); the pane's
// text or its fields off the page's own 24 px margin, Delete set an act's gap (8) from "Referred to by" instead of a page
// margin (24), or a control too low to hit with a mouse (32).
test(
  'the page stands where it does in play; the pane comes when asked for, in its margin',
  LONG,
  async () => {
    const p = await book(1440);
    const words = p.getByText(/A low inn/).first();
    const was = await words.boundingBox();
    assert.equal(await sheet(p).count(), 0);
    await p.getByRole('switch', { name: 'Build' }).click();
    const plays = await words.boundingBox();
    assert.deepEqual([plays!.x, plays!.width, plays!.height], [was!.x, was!.width, was!.height]);
    await p.getByRole('switch', { name: 'Build' }).click();
    const left = 1440 - (1440 - 768) / 2;
    for (const tab of ['Project', 'Checks', 'Map']) {
      await p.getByRole('button', { name: new RegExp(`^${tab}`) }).first().click(); // prettier-ignore
      assert.deepEqual(await words.boundingBox(), was, `${tab} moves the page`);
      assert.equal((await sheet(p).boundingBox())!.x, left, tab);
    }
    await search(p, 'drill_yard');
    const over = (await sheet(p).boundingBox())!;
    assert.deepEqual([over.x, over.width], [left - 768, 768], "a page stands in the Book's place");
    assert.deepEqual(await words.boundingBox(), was, 'and moves nothing under it');
    await rest(p);
    const by = (await sheet(p).getByRole('button', { name: 'Referred to by' }).boundingBox())!;
    const drop = (await sheet(p)
      .getByRole('button', { name: /^Delete (?!all)/ })
      .boundingBox())!;
    assert.equal(drop.x, left - 768 + 24, 'its text on the same margin');
    assert.ok(
      by.x - (drop.x + drop.width) >= 24,
      `Delete ends ${by.x - drop.x - drop.width} px short`,
    );
    await openFieldNamed(p, 'Name: Drill Yard');
    const fields = sheet(p).locator('input, textarea');
    const ends = (all: Element[]) => all.map((e) => e.getBoundingClientRect().right);
    const rules = await fields.evaluateAll(ends);
    assert.ok(rules.length > 0 && Math.max(...rules) <= left - 24, `fields end at ${rules}`);
    assert.deepEqual(await small(p, 32), []);
    await p.close();
  },
);

// Breaks (audit F13.3): a control of a room's own page or its All settings under 44 px on a phone (the fields were 20).
test("at 390 every control of a room's page and All settings is a touch target", LONG, async () => {
  const p = await book(390);
  await search(p, 'crossroads_inn');
  await rest(p);
  assert.deepEqual(await small(p), []);
  await openFieldNamed(p, 'Name: Crossroads Inn');
  assert.deepEqual(await small(p), []);
  await p.close();
});

// Breaks (audit F13.4, loka-hcnlh.62, not reproduced here): a long sheet's last control below the
// window or under the cues, so no scroll reaches it, at 390x844.
test("a long sheet's last control can be scrolled to and pressed", LONG, async () => {
  const p = await book(390);
  await p.setViewportSize({ width: 390, height: 844 });
  await search(p, 'crossroads_inn');
  await rest(p);
  await openFieldNamed(p, 'Name: Crossroads Inn');
  const last = sheet(p).locator('[role=button], input').last();
  await last.scrollIntoViewIfNeeded();
  const hit = await last.evaluate((e) => {
    const r = e.getBoundingClientRect();
    const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
    return r.bottom <= innerHeight && !!top && e.contains(top);
  });
  assert.ok(hit, 'the last control is covered or off the window');
  await p.close();
});

// Breaks (loka-mgcff.3): what a press opens on a person's page left below the fold, or what was pressed scrolled out of sight.
test('what a press opens on a phone is in view, with what was pressed', LONG, async () => {
  const p = await book(390);
  await p.setViewportSize({ width: 390, height: 560 }); // what opens is under its foot
  await p.getByRole('button', { name: 'Hob, open' }).click(); // the game's own page of him
  const here = p.getByTestId('loka-here').getByRole('button');
  const box = async (l: typeof here) => (await l.first().boundingBox())!;
  const [rest, end] = [
    here.filter({ hasText: 'Everything else' }),
    here.filter({ hasText: /^Delete / }),
  ];
  const opened = async () => {
    await rest.click();
    await end.waitFor();
    await p.waitForTimeout(300); // its size is told after it is drawn. mutate-skip: timing
  };
  await p.getByRole('button', { name: 'Edit who they are' }).click();
  await opened();
  const [last, foot] = [await box(end), await box(p.getByRole('button', { name: LABEL.leave }))];
  assert.ok(last.y + last.height <= foot.y, `its end at ${last.y}, over ${foot.y}`);
  await rest.click();
  await p.setViewportSize({ width: 390, height: 320 }); // what opens is taller than the page
  await opened();
  const [pressed, strip] = [await box(rest), await box(p.getByText(/^Playtest/))];
  assert.ok(pressed.y >= strip.y + strip.height, `pressed at ${pressed.y}, under ${strip.y}`);
  await p.close();
});

// Breaks (loka-mgcff.5): a press whose words fit where they open scrolling the page to the end of the whole conversation.
test('an answer played in view leaves the page where it was', LONG, async () => {
  const p = await book(390);
  await p.setViewportSize({ width: 390, height: 640 });
  await search(p, 'bess', /Bess/); // her talk has four answers
  await sheet(p)
    .getByRole('link', { name: /^\d+ conversations?$/ })
    .click(); // no pencil first
  const every = sheet(p).getByRole('button', { name: 'Show every answer' });
  await every.waitFor();
  const first = sheet(p).locator('[data-testid=loka-line] [role=button][aria-expanded=false]:not([data-testid=loka-pen])').first(); // prettier-ignore
  await first.evaluate((e) => e.scrollIntoView({ block: 'center' }));
  await p.waitForTimeout(300); // mutate-skip: timing
  const was = (await first.boundingBox())!.y;
  const ask = await first.elementHandle();
  await ask!.click();
  await p.waitForTimeout(300); // its size is told after it is drawn. mutate-skip: timing
  assert.equal(await ask!.getAttribute('aria-expanded'), 'true');
  assert.ok((await every.boundingBox())!.y > 640, 'the end is out of view, or this shows nothing');
  assert.ok(Math.abs((await ask!.boundingBox())!.y - was) < 2, 'what was pressed moved');
  await p.close();
});

// Breaks (loka-hcnlh.184.4): a name written on a person's sheet still the old one at the head of the game's page of them, as
// words alone bring no reload.
test('a name written on their sheet is at the head of their page', LONG, async () => {
  const p = await book(390);
  await p.getByRole('button', { name: 'Hob, open' }).click();
  const name = 'Hob, the innkeeper';
  const says = (k: string) => file('text.json')['npc.hob.short'] === k;
  await search(p, 'hob', /innkeeper/);
  await sheet(p).getByRole('button', { name: 'Edit the words' }).click();
  const field = sheet(p).getByRole('textbox', { name: 'name' });
  assert.equal(await field.inputValue(), name);
  await chipped(p, async () => {
    await field.fill('Hob the host');
    await field.blur();
  });
  await until(() => says('Hob the host'), 'the words in text.json');
  await p.waitForFunction(() =>
    document
      .querySelector('[data-testid=loka-book] [role=heading]')
      ?.textContent?.includes('Hob the host'),
  );
  await undo(p).click();
  await until(() => says(name), 'Undo');
  await p.close();
});

// Breaks (final review, taste 1 and L4): Build's own words set in the player's status sizes, 11 to 13 px, or a line of a
// page starting 8 px off the others. A path's lines stand in by its rule and one margin.
for (const width of [390, 1440])
  test(
    `at ${width} no word of Build's is under 15 px, and a page's lines start on one edge`,
    LONG,
    async () => {
      const p = await book(width);
      const wrong: string[] = [];
      const seen = async (where: string) => {
        const { small, edges } = await look(p);
        wrong.push(...small.map((w) => `${where}: small: ${w}`));
        wrong.push(...edges.filter((e) => !/^(24|49) /.test(e)).map((e) => `${where}: at ${e}`));
      };
      const things = [
        ['oilskin', /Item/],
        ['warden', /Person/],
        ['letter', /Quest/],
        ['when', /Rule/],
        ['wanted', /Status/],
        ['cliff_path', /Room/],
      ] as const;
      for (const [words, row] of things) {
        await search(p, words, row);
        await p.getByRole('dialog').waitFor();
        await p.waitForTimeout(1000); // its files read. mutate-skip: timing
        await seen(words);
      }
      for (const page of ['World settings', 'Facts', 'Story']) {
        await p.keyboard.press('Meta+k');
        await p.getByRole('textbox', { name: 'Search names, words and commands' }).fill('');
        await p.getByRole('link', { name: page }).first().click();
        await p.waitForTimeout(500); // mutate-skip: timing
        await seen(page);
      }
      for (const tab of ['Map', 'Checks', 'Project', 'Add']) {
        const go = p.getByRole('button', { name: new RegExp(`^${tab}`) });
        await go.first().click();
        await p.waitForTimeout(300); // mutate-skip: timing
        if (tab === 'Project') await p.getByRole('button', { name: /^Items \d+$/ }).click();
        await seen(tab);
      }
      assert.deepEqual(wrong, []);
      await p.close();
    },
  );

// Breaks (loka-mgcff.16): a rule's title, which its page draws, scrolling off where any other page's stays.
test("a rule's title stays over its page", LONG, async () => {
  const p = await book(390);
  await p.setViewportSize({ width: 390, height: 460 }); // its page longer than the window
  await search(p, 'when', /Rule/);
  const [title, then] = [
    sheet(p)
      .getByText(/^When /)
      .last(),
    sheet(p).getByText('Then'),
  ];
  const top = async (l: typeof title) => (await l.boundingBox())!.y;
  const was = [await top(title), await top(then)];
  await sheet(p).getByRole('button', { name: 'Everything else' }).click();
  await p.waitForTimeout(500); // mutate-skip: timing
  await p.mouse.move(200, 400);
  await p.mouse.wheel(0, 120);
  await p.waitForTimeout(300); // mutate-skip: timing
  assert.ok((await top(then)) < was[1]! - 50, 'the page scrolls');
  assert.ok(Math.abs((await top(title)) - was[0]!) < 6, 'its title does not');
  await p.close();
});

// Breaks (final review F19): Tab from a room's name landing on a pencil, so the words typed next go nowhere.
test("Tab goes from a room's name to its description", LONG, async () => {
  const p = await book(1440);
  await p.getByRole('button', { name: 'Crossroads Inn, edit' }).first().click();
  const name = p.getByRole('textbox', { name: /^(title|name)$/ });
  await name.fill('');
  await name.press('Tab');
  await p.getByText('Nothing is written here now.').waitFor();
  await name.fill('The Crossroads'); // the usual case: saved first, one line open at a time
  await name.press('Tab');
  await p.getByRole('textbox', { name: 'description' }).waitFor();
  assert.equal(await p.evaluate(() => document.activeElement?.tagName), 'TEXTAREA');
  assert.match(await p.locator('body').innerText(), /The Crossroads/);
  await p.keyboard.press('Escape');
  await p.getByRole('button', { name: 'The Crossroads, edit' }).first().click();
  await name.press('Tab');
  await p.getByRole('textbox', { name: 'description' }).waitFor();
  await p.keyboard.press('Escape');
  await p.getByRole('button', { name: 'The Crossroads, edit' }).first().click();
  await p.route(/__author\/change/, (r) => setTimeout(() => void r.continue(), 1000));
  await name.fill('The Cross'); // gone on while it saves: what is typed is not the description
  await name.press('Tab');
  await p.keyboard.press('Meta+k');
  await p.waitForTimeout(2500); // mutate-skip: timing
  assert.equal(await p.getByRole('textbox', { name: 'description' }).count(), 0);
  await p.getByRole('button', { name: 'The Cross, edit' }).first().click();
  await name.fill('Crossroads Inn'); // as the other cases know it
  await name.press('Enter');
  await p.getByRole('button', { name: 'Crossroads Inn, edit' }).first().waitFor();
  await p.close();
});

// Breaks (final review, taste 4): Project a wall again, 6300 px of names, each a stop of Tab; its foot out of sight below them.
for (const width of [390, 1440])
  test(`at ${width} Project fits a screen, and an open kind is one stop of Tab`, LONG, async () => {
    const p = await book(width);
    const pane = p.locator('[role=dialog], [role=region]').last();
    await p.getByRole('button', { name: 'Project', exact: true }).first().click();
    const items = pane.getByRole('button', { name: /^Items \d+$/ });
    await items.waitFor();
    const last = await pane.getByRole('button', { name: /more kinds/ }).boundingBox();
    assert.ok(last!.y + last!.height < 800, `the last row ends at ${last!.y + last!.height}`);
    await items.click();
    const all = pane.locator('[role=link]');
    const at = () => all.evaluateAll((l) => l.indexOf(document.activeElement as HTMLElement));
    await pane.locator('[role=link][tabindex="0"]').nth(3).focus();
    const first = await at();
    for (let i = 1; i < 30; i++) {
      await p.keyboard.press('ArrowDown');
      assert.equal(await at(), first + i, 'Down goes on');
      const [name, over] = await Promise.all([
        all.nth(first + i).boundingBox(),
        pane.getByRole('button', { name: '＋ Add something' }).boundingBox(),
      ]);
      assert.ok(name!.y + name!.height <= over!.y + 1, `name ${i} is behind the foot`);
    }
    await p.keyboard.press('ArrowUp');
    assert.equal(await at(), first + 28, 'Up goes back');
    assert.equal(
      (await pane.locator('[role=link][tabindex="0"]').count()) - 3,
      1,
      'the pages’ three',
    );
    const foot = await pane.getByRole('button', { name: 'Recent changes' }).boundingBox();
    assert.ok(foot!.y < 800, 'the foot is out of sight');
    await p.close();
  });
