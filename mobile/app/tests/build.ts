// size: allow 432, its cases share one served world
// npm run test:build (loka-hcnlh.33): the in-game builder's browser cases.
// It compiles a copy of toolbox_showcase with `bin/loka dev --watch`, serves the author preview on
// free ports, and drives the Book with Build on in stable Chrome at 390 and 1280 px, as phone.ts does
// in WebKit. Each case writes the copy, so the cases run in order and put back what they change.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import axe from 'axe-core';
import type { Page } from 'playwright';
import { LABEL } from '../book/labels.ts';
import {
  book,
  cart,
  chipped,
  file,
  LONG,
  search,
  quiet,
  sheet,
  stays,
  undo,
  until,
  wrote,
} from './builder.ts';

// Breaks: a Build control or sheet losing its accessible name, label or contrast (axe
// serious or critical), at the phone width or the wide one; and
// (audit F2.4) the phone strip's Build, Add, Project, Map and Checks wrapping to a second row.
test('Build on, its strip and a sheet add no serious or critical axe violation', LONG, async () => {
  const found: string[] = [];
  for (const width of [390, 1280]) {
    const p = await book(width);
    const chips = [
      p.getByRole('switch', { name: 'Build' }),
      ...['Add', 'Project', 'Map'].map((name) => p.getByRole('button', { name, exact: true })),
      p.getByRole('button', { name: /^Checks( \d+)?$/ }),
    ];
    const tops = await Promise.all(chips.map(async (c) => (await c.first().boundingBox())!.y));
    assert.equal(new Set(tops).size, 1, `${width}: the strip's chips on one row, not ${tops}`);
    await p.locator('[role=heading] [role=button]', { hasText: 'Crossroads Inn' }).waitFor(); // its pencil comes with /story, after the page: one of the five
    await p.addScriptTag({ content: axe.source });
    const seen = async (where: string) => {
      const bad = await p.evaluate(() =>
        (globalThis as unknown as { axe: typeof axe }).axe
          .run()
          .then((r) =>
            r.violations
              .filter((v) => v.impact === 'serious' || v.impact === 'critical')
              .map((v) => `${v.id} ×${v.nodes.length}`),
          ),
      );
      found.push(...bad.map((v) => `${width} ${where}: ${v}`));
    };
    await seen('page');
    await search(p, 'drill_yard'); // a page over the Book's, which is then inert
    await p.getByRole('dialog', { name: 'Drill Yard' }).waitFor();
    await seen('sheet');
    await p.close();
  }
  // Known, open: the room's look button nests one (Book side, for the designer; loka-hcnlh.96), and each line that
  // Build writes in place nests its links: here the description, Hob's line, the loaf's and the waterskin's (loka-mgcff.12).
  // Beside the page a found row's kind is its description, not its name (`hint`; loka-pk5u6). One more node fails.
  assert.deepEqual(found, [
    '390 page: nested-interactive ×5',
    '1280 page: nested-interactive ×5',
    '1280 sheet: label-content-name-mismatch ×1',
  ]);
});

// Breaks (loka-hcnlh.87): a click into the playtest's minutes keeping its value, so typing appends (605).
test('typing into the minutes field replaces its value', LONG, async () => {
  const p = await book(390); // mutate-skip: the phone width
  await p.getByRole('button', { name: /^Playtest/ }).click();
  const minutes = p.getByRole('textbox', { name: 'minutes to move on' });
  assert.equal(await minutes.inputValue(), '60');
  await minutes.click();
  await p.waitForFunction(() => {
    const e = document.activeElement as HTMLInputElement; // react-native-web selects in a timeout
    return e.selectionStart === 0 && e.selectionEnd === e.value.length;
  });
  await p.keyboard.type('5');
  assert.equal(await minutes.inputValue(), '5');
  await p.close();
});

const ringed = (el: Element) => {
  for (let e = el.parentElement, n = 3; e && n--; e = e.parentElement)
    if (getComputedStyle(e).borderLeftWidth === '1px') return true;
  return false;
};
// The refusal standing: its count on the strip, the strip's last good build, its row on Checks a
// sentence in Build's words.
async function refusal(p: Page) {
  const refused = p.getByRole('button', { name: 'Checks 1', exact: true });
  const lastGood = p.getByText('Playing the last good build');
  await refused.waitFor();
  await lastGood.waitFor();
  const box = () => sheet(p).getByRole('textbox', { name: 'Weight (grams)' });
  assert.ok(!(await box().evaluate(ringed)), 'no outline before the row is followed');
  await refused.click();
  await sheet(p).getByRole('heading', { name: 'To fix' }).waitFor();
  await sheet(p).getByText("The player cannot reach The Chandler's Storeroom.").waitFor();
  const row = sheet(p).getByText(/^an oilskin coat: weight \(grams\): this /);
  assert.doesNotMatch(await row.innerText(), /toolbox|schemas\/|\.json\b|mass_grams/);
  await row.getByRole('link', { name: 'an oilskin coat' }).click(); // its file's sheet, the field at fault outlined (form.tsx aiming)
  assert.ok(await box().evaluate(ringed), 'the field at fault is outlined');
  return lastGood;
}

/** Undo pressed once more: an undone write offers no Undo of the undo, but the one of the write before it, the first. */
async function undoneFirst(p: Page, first: () => boolean) {
  await undo(p).click();
  await until(first, 'Undo went on to the first');
  await undo(p).waitFor({ state: 'detached' });
}

// Breaks (on the builder's terms: a bad value is written and the compile refuses it,
// nothing is held): Undo putting back anything but the last good value, or the refusal outliving
// it; a refused write (409) or a failed one (a 500 not JSON) not shown, or clearing the last
// write's Undo; the Undo chip lost by a reload; the real refusal's row citing a schema, `.json` or
// qualified ref, or no `Playing the last good build` while it stands (loka-hcnlh.126); a room not reached left unsaid.
test(
  'a refused value is undone to the last good one; a failed write keeps the Undo',
  LONG,
  // size: allow 49, one Undo standing through one run of edits
  async () => {
    const p = await book(390);
    const rel = 'areas/fell_road/items/oilskin.json';
    const bytes = readFileSync(join(cart, rel), 'utf8');
    const mass = () => file(rel).mass_grams;
    try {
      await search(p, 'oilskin');
      for (const name of ['Edit what it is', 'Everything else', 'All settings', '500'])
        await sheet(p).getByRole('button', { name }).click();
      const field = p.getByRole('textbox', { name: 'Weight (grams)' });
      const set = async (v: string) => (await field.fill(v), await field.press('Tab'));
      const compiled = p.waitForEvent('load', LONG); // the reload a structural compile brings
      await set('600');
      await until(() => mass() === 600, 'mass 600 written');
      await compiled;
      await undo(p).waitFor(); // kept across that reload
      for (const [status, body, shown, value] of [
        [409, '"refused here"', 'refused here', '700'],
        [500, 'boom', 'a file changed since the map read it', '800'], // mapedit.ts said(): false why (loka-hcnlh.95)
      ] as const) {
        await p.route('**/__author/change', (r) => r.fulfill({ status, body }), { times: 1 });
        await set(value);
        await sheet(p).getByText(shown).waitFor();
        assert.equal(mass(), 600);
        assert.ok(await undo(p).isVisible(), `${status}: the last write's Undo stands`);
      }
      // typed, -1 is refused in place, nothing written; sent all the same, the compiler refuses it
      await set('-1');
      await sheet(p).getByText('It is 0 or more.').waitFor();
      assert.equal(mass(), 600);
      await p.route(
        '**/__author/change',
        (r) => r.continue({ postData: r.request().postData()!.replace('900', '-1') }),
        { times: 1 },
      );
      await set('900');
      const lastGood = await refusal(p);
      assert.equal(mass(), -1);
      await undo(p).click();
      await until(() => mass() === 600, 'Undo put back 600');
      await lastGood.waitFor({ state: 'detached' }); // Checks still says 1: the room not reached
      assert.ok(!(await field.evaluate(ringed)), 'outline cleared after Undo');
      await undoneFirst(p, () => readFileSync(join(cart, rel), 'utf8') === bytes);
    } finally {
      writeFileSync(join(cart, rel), bytes);
    }
    await p.close();
  },
);

// Breaks (final review F14): Build open in two tabs, the second still showing the old words and saving over the first's.
test('a second tab has no Build until the first goes', LONG, async () => {
  const p = await book(1280);
  const [other] = await Promise.all([
    p.waitForEvent('popup'),
    p.evaluate(() => void window.open(location.href)),
  ]);
  await other.getByText('Loka is already open in another tab.').waitFor(LONG);
  assert.equal(
    await other.getByRole('switch', { name: 'Build' }).count(),
    0,
    'Build edits there too',
  );
  await p.goto('about:blank'); // the first goes: the second may take over
  await other.getByRole('button', { name: 'Try again' }).click();
  await other.getByRole('switch', { name: 'Build' }).waitFor(LONG);
  await p.close();
});

// Breaks (review of #979, S2): Build open at two addresses, as on a computer and a phone, and the words typed in one written
// over those just saved in the other.
test('words saved at another address are asked about, not written over', LONG, async () => {
  const p = await book(1280);
  const other = await p.context().browser()!.newPage();
  const rel = 'text.json';
  const bytes = readFileSync(join(cart, rel), 'utf8');
  const name = () => file(rel)['item.oilskin.short'];
  const boxOf = (on: Page) => sheet(on).getByRole('textbox', { name: 'Name', exact: true });
  try {
    await other.goto(p.url().replace('localhost', '127.0.0.1'), LONG);
    await other.getByRole('switch', { name: 'Build' }).click(LONG);
    for (const on of [p, other]) {
      await search(on, 'oilskin');
      await sheet(on).getByRole('button', { name: 'Edit the words' }).click();
      await boxOf(on).waitFor();
    }
    await boxOf(other).click();
    await wrote(
      async () => (await boxOf(p).fill('a coat, one'), await boxOf(p).blur()),
      () => name() === 'a coat, one',
      'the first save',
    );
    await boxOf(other).fill('a coat, two');
    await boxOf(other).blur();
    await sheet(other).getByText('Changed on disk since you opened it. a coat, one').waitFor();
    assert.equal(name(), 'a coat, one');
    await sheet(other).getByRole('button', { name: 'Keep mine' }).click();
    await until(() => name() === 'a coat, two', 'mine, once it is asked for');
  } finally {
    writeFileSync(join(cart, rel), bytes);
    await other.close();
    await p.close();
  }
});

// Breaks: the warden's Combat or Schedule not on his own page, drawn from the showcase's own file
// and schema; Simulate fights not saying it runs, or offered twice; Add hour not writing the
// first free hour, or Undo not taking the last write back; the hour field drawn too narrow to type in
// (loka-hcnlh.89), or an hour past the day written; the window standing empty while a compile's reload opens the Book.
test("the warden's Combat and Schedule blocks run and write on the showcase", LONG, async () => {
  const p = await book(390);
  const rel = 'areas/low_wardle/npcs/warden.json';
  const bytes = readFileSync(join(cart, rel), 'utf8');
  const hours = () => Object.keys(file(rel).daily_schedule);
  const press = (name: RegExp) => sheet(p).getByRole('button', { name }).click();
  try {
    await search(p, 'warden', /^the WardenPerson/);
    for (const part of [/^Edit who they are$/, /^Everything else$/, /^Combat: /]) await press(part);
    await p.route(/__author\/fights\?target=warden$/, async (r) => {
      await new Promise((t) => setTimeout(t, 800));
      await r.fulfill({ json: { fights: { why: 'no world' } } });
    });
    const run = sheet(p).getByRole('button', { name: 'Simulate fights' });
    await run.click();
    await sheet(p).getByText('Simulating…').waitFor();
    assert.equal(await run.count(), 0); // one run at a time
    await sheet(p).getByText('no world').waitFor();
    await press(/^Schedule: /);
    await stays(p, () => press(/^Add hour$/)); // the reload keeps the part open (F19)
    await until(() => hours().length === 3, 'Add hour written');
    assert.deepEqual(hours(), ['0', '13', '14']);
    await press(/^From 14: /);
    const hour = sheet(p).getByRole('textbox', { name: 'hour 14' });
    await hour.fill('99').then(() => hour.blur());
    await p.getByRole('alert').getByText('an hour is below 24').waitFor(); // its page's top is out of sight
    assert.deepEqual(hours(), ['0', '13', '14']);
    const moved = p.waitForEvent('load', LONG); // a moved hour reloads the Book, as Add hour does
    await hour.fill('15');
    await chipped(p, async () => (await hour.blur(), await moved));
    assert.deepEqual(hours(), ['0', '13', '15']);
    await undo(p).click();
    await until(() => hours().includes('14'), 'Undo took the move back');
  } finally {
    writeFileSync(join(cart, rel), bytes);
  }
  await p.close();
});

// Breaks: One-way writing only one room, or Undo not putting back both legs.
test("a one-way exit's reverse comes back by Undo", LONG, async () => {
  const p = await book(390);
  const top = join(cart, 'areas/tidewater/rooms/cliff_top.json');
  const bytes = readFileSync(top, 'utf8');
  const south = () => 'south' in JSON.parse(readFileSync(top, 'utf8')).exits;
  const north = () => 'north' in file('areas/tidewater/rooms/cliff_path.json').exits;
  try {
    await search(p, 'cliff_path', /^Cliff PathRoom/);
    await sheet(p).getByRole('button', { name: 'North leads to Cliff Top.' }).click();
    await sheet(p).getByRole('button', { name: 'One-way' }).click();
    await until(() => !south(), 'the reverse leg removed').then(quiet); // and its reload, before Undo
    assert.ok(north());
    await undo(p).click();
    await until(south, 'Undo put back the reverse leg');
    assert.ok(north());
  } finally {
    writeFileSync(top, bytes);
  }
  await p.close();
});

/** A page's Delete, its last line: it says the thing's own name. */
const foot = (p: Page) => sheet(p).getByRole('button', { name: /^Delete / }).last(); // prettier-ignore

// Breaks: New sending a kind the server does not know, or asking for a key;
// Delete sending another file or an unread `was`; any of their refusals hidden.
test(
  'New found by its name and a page’s Delete send the starter and the file; refusals show',
  LONG,
  async () => {
    const p = await book(390);
    const sent: unknown[] = [];
    await p.route(/\/__author\/(new|delete)$/, (r) => {
      sent.push([new URL(r.request().url()).pathname, r.request().postDataJSON()]);
      const del = r.request().url().endsWith('/delete');
      return r.fulfill({ status: 400, json: del ? 'delete refused' : 'refused here' });
    });
    const rel = 'areas/fell_road/items/oilskin.json';
    await search(p, 'oilskin');
    const shown = sheet(p).getByRole('alert');
    await search(p, 'New room');
    await shown.filter({ hasText: 'refused here' }).waitFor();
    await search(p, 'oilskin');
    const drop = foot(p);
    for (const name of ['Edit what it is', 'Everything else'])
      await sheet(p).getByRole('button', { name }).click();
    await drop.click();
    await until(() => sent.length === 2, 'Delete sent');
    await shown.filter({ hasText: 'delete refused' }).waitFor();
    await p.route('**/__author/source?file=*', (r) => r.fulfill({ status: 404, json: {} }));
    await drop.click();
    await shown.filter({ hasText: 'not found' }).waitFor();
    await p.unroute('**/__author/source?file=*');
    await search(p, 'New outline');
    await until(() => sent.length === 3, 'New outline sent');
    const was = createHash('sha256')
      .update(readFileSync(join(cart, rel)))
      .digest('hex');
    assert.deepEqual(sent, [
      ['/__author/new', { kind: 'rooms', name: 'room_1' }],
      ['/__author/delete', { file: rel, was }],
      ['/__author/new', { kind: 'outline', name: 'outline' }],
    ]);
    await p.close();
  },
);

const gore = 'areas/combat/reactions/boar_gore.json';
/** Deletes boar_gore from its page, past the compile's reload. */
async function remove(p: Page) {
  const path = join(cart, gore);
  await search(p, 'boar_gore');
  await sheet(p).getByRole('button', { name: 'Everything else' }).click();
  const compiled = p.waitForEvent('load', LONG);
  await foot(p).click();
  await until(() => !existsSync(path), 'deleted');
  await compiled;
}

// Last: it deletes a file. Breaks: a Delete only git brings back; no Undo chip after a
// Delete (loka-hcnlh.88); a refused put-back (409) not shown.
test('the Undo chip and Recent put back the file Delete removed', LONG, async () => {
  let p = await book(390); // mutate-skip: the phone width
  const path = join(cart, gore);
  const bytes = readFileSync(path, 'utf8');
  try {
    await remove(p);
    await undo(p).click();
    await until(() => existsSync(path), 'the Undo chip put it back');
    assert.equal(readFileSync(path, 'utf8'), bytes);
    await p.close();
    p = await book(390); // mutate-skip: the phone width; a page that the put-back's compile no longer reloads
    await remove(p);
    // Project is open still: the page was opened from it
    await p.getByRole('button', { name: 'Recent changes', exact: true }).first().click();
    const back = sheet(p)
      .getByText(/ · boar gore: deleted$/) // loka-hcnlh.131: a deleted file's name is its stem's words
      .first() // the newest: the second Delete
      .locator('xpath=..') // its row
      .getByRole('button', { name: 'Undo' });
    await p.route('**/__author/undo', (r) => r.fulfill({ status: 409, json: { file: gore } }), {
      times: 1,
    });
    await back.click();
    await sheet(p).getByText('boar gore changed since; not undone.').waitFor();
    assert.equal(existsSync(path), false);
    await back.click();
    await until(() => existsSync(path), 'put back');
    assert.equal(readFileSync(path, 'utf8'), bytes);
  } finally {
    writeFileSync(path, bytes);
  }
  await p.close();
});

// Breaks (final review F1, F2): a cutscene made in Build blanking the window when it plays, and every reload after; or Go
// there starting the playtest again, so that what the player carries is gone.
test('Go there keeps what the player holds, and a new cutscene plays', LONG, async () => {
  const p = await book(1280); // mutate-skip: a viewport width
  const broke: string[] = [];
  p.on('pageerror', (e) => broke.push(e.message));
  const button = (name: string | RegExp) => p.getByRole('button', { name }).first();
  await button(/waterskin, open/).click();
  await button(/^Take/).click();
  await p
    .getByText(/^You take /)
    .first()
    .waitFor();
  await button('Add').click();
  await wrote(
    async () => {
      await button('Cutscene').click();
      await button('Back to Crossroads Inn').click(); // the cursor was in its Page 1: the compile waits till that is left
    },
    () => readdirSync(cart, { recursive: true }).some((f) => `${f}`.endsWith('cutscene_1.cut')),
    'the .cut',
  );
  await button(LABEL.close).click();
  await button(/ leads to The Loft\.$/).click();
  await button('Go there').click();
  await p.getByRole('heading', { name: 'The Loft' }).first().waitFor();
  await p.keyboard.press('PageDown'); // back on foot: the cutscene plays on the way in
  await button('Continue').waitFor();
  await p.reload();
  await button('Continue').click();
  await p.getByRole('heading', { name: 'Crossroads Inn' }).first().waitFor();
  await button(/opens Contents$/).click();
  await button(/^Inventory/).click();
  await p
    .getByText(/waterskin/)
    .first()
    .waitFor();
  assert.deepEqual(broke, []);
  await p.close();
});
