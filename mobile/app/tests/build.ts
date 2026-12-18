// size: allow 335, a test suite (one Chrome, its servers started once), not app source
// npm run test:build (loka-hcnlh.33): the in-game builder's browser cases (ported from the retired
// author panel's panel.test.ts and map.test.ts).
// It compiles a copy of toolbox_showcase with `bin/loka dev --watch`, serves the author preview on
// free ports, and drives the Book with Build on in stable Chrome at 390 and 1280 px, as phone.ts does
// in WebKit. Each case writes the copy, so the cases run in order and put back what they change.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import axe from 'axe-core';
import type { Page } from 'playwright';
import { book, cart, chipped, file, LONG, palette, quiet, sheet, undo, until } from './builder.ts';

// Breaks (panel :301): a Build control or sheet losing its accessible name, label or contrast (axe
// serious or critical), at the phone width or the wide one (the notebook a column there); and
// (audit F2.4) the phone strip's Build, Add, Notebook, Map and Checks wrapping to a second row.
test('Build on, its strip and a sheet add no serious or critical axe violation', LONG, async () => {
  const found: string[] = [];
  for (const width of [390, 1280]) {
    const p = await book(width);
    const chips = [
      p.getByRole('switch', { name: 'Build' }),
      ...['Add', 'Notebook', 'Map'].map((name) => p.getByRole('button', { name, exact: true })),
      p.getByRole('button', { name: /^Checks( \d+)?$/ }),
    ];
    const tops = await Promise.all(chips.map(async (c) => (await c.first().boundingBox())!.y));
    assert.equal(new Set(tops).size, 1, `${width}: the strip's chips on one row, not ${tops}`);
    await p.getByRole('button', { name: 'Notebook' }).click();
    await p.getByRole('button', { name: 'Edit Crossroads Inn' }).click();
    await p.getByRole('dialog', { name: 'Crossroads Inn' }).waitFor();
    await p.addScriptTag({ content: axe.source });
    const seen = await p.evaluate(() =>
      (globalThis as unknown as { axe: typeof axe }).axe
        .run()
        .then((r) =>
          r.violations
            .filter((v) => v.impact === 'serious' || v.impact === 'critical')
            .map((v) => `${v.id} ×${v.nodes.length}`),
        ),
    );
    found.push(...seen.map((v) => `${width}: ${v}`));
    await p.close();
  }
  // Known, open: the room's look button nests one (Book side, for the designer; loka-hcnlh.96).
  // A new violation, or one more node, fails.
  const known = ['nested-interactive ×2'];
  assert.deepEqual(
    found,
    [390, 1280].flatMap((w) => known.map((v) => `${w}: ${v}`)),
  );
});

// Breaks (loka-hcnlh.87): a click into Tools minutes keeping its value, so typing appends (605).
test('typing into the Tools minutes field replaces its value', LONG, async () => {
  const p = await book(390); // mutate-skip: the phone width
  await p.getByRole('button', { name: 'Notebook' }).click();
  await p.getByRole('button', { name: 'Tools', exact: true }).first().click();
  const minutes = p.getByRole('textbox', { name: 'minutes' });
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
// The refusal standing: its count on the strip, the kind in the Checks sheet's title, the strip's
// last good build, its row in builder words.
async function refusal(p: Page) {
  const refused = p.getByRole('button', { name: 'Checks 1', exact: true });
  const lastGood = p.getByText('Playing the last good build');
  await refused.waitFor();
  await lastGood.waitFor();
  const box = () => sheet(p).getByRole('textbox', { name: 'mass_grams' });
  assert.ok(!(await box().evaluate(ringed)), 'no outline before the row is followed');
  await refused.click();
  await p.getByText(/Checks · 1 refused/).waitFor();
  const row = p.getByRole('link', { name: /^areas\/fell_road\/items\/oilskin: mass_grams: / });
  assert.doesNotMatch(await row.innerText(), /prologue@|schemas\/|\.json\b/);
  await row.click(); // its file's sheet, the field at fault outlined (form.tsx aiming)
  assert.ok(await box().evaluate(ringed), 'the field at fault is outlined');
  return [refused, lastGood];
}

// Breaks (panel :199, on the builder's terms: a bad value is written and the compile refuses it,
// nothing is held): Undo putting back anything but the last good value, or the refusal outliving
// it; a refused write (409) or a failed one (a 500 not JSON) not shown, or clearing the last
// write's Undo; the Undo chip lost by a reload; the real refusal's row citing a schema, `.json` or
// qualified ref, or no `Playing the last good build` while it stands (loka-hcnlh.126).
test(
  'a refused value is undone to the last good one; a failed write keeps the Undo',
  LONG,
  async () => {
    const p = await book(390);
    const rel = 'areas/fell_road/items/oilskin.json';
    const bytes = readFileSync(join(cart, rel), 'utf8');
    const mass = () => file(rel).mass_grams;
    try {
      await palette(p, 'oilskin');
      await sheet(p).getByRole('button', { name: 'Fields' }).click();
      const field = p.getByRole('textbox', { name: 'mass_grams' });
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
      await set('-1');
      const [refused, lastGood] = await refusal(p);
      assert.equal(mass(), -1);
      await undo(p).click();
      await until(() => mass() === 600, 'Undo put back 600');
      await refused.waitFor({ state: 'detached' });
      await lastGood.waitFor({ state: 'detached' });
      assert.ok(!(await field.evaluate(ringed)), 'outline cleared after Undo');
      assert.equal(await undo(p).count(), 0); // an undone write offers no Undo of the undo
    } finally {
      writeFileSync(join(cart, rel), bytes);
    }
    await p.close();
  },
);

// Breaks (panel :276): a nested set read late, after its link moved to another dialogue, shows
// under that one (generic.tsx load() filing the late read under the newest file).
test("a slow read of a link's old target never shows under its new one", LONG, async () => {
  const p = await book(390);
  const rel = 'areas/combat/dialogues/aldous_talk.json';
  const bytes = readFileSync(join(cart, rel), 'utf8');
  let yard!: () => void;
  const asked = new Promise<void>((r) => (yard = r));
  p.on('request', (r) => r.url().includes('aldous_yard') && yard());
  let landed!: () => void;
  const late = new Promise<void>((r) => (landed = r));
  await p.route('**/__author/source?file=*aldous_lesson*', async (r) => {
    const s = await (await r.fetch()).json();
    await asked; // lands after aldous_yard's read
    await new Promise((t) => setTimeout(t, 300));
    const doc = { ...JSON.parse(s.bytes), entry: false }; // a nested set: it would draw a preview
    await r.fulfill({ json: { ...s, bytes: JSON.stringify(doc) } });
    landed();
  });
  try {
    await palette(p, 'aldous_talk', /^aldous_talk · /);
    // aldous_talk's own read after the write; other dialogues' schema reads (the drawn links) come too
    const reread = p
      .waitForResponse('**/__author/change')
      .then(() => p.waitForResponse('**/__author/source?file=*aldous_talk*'))
      .then(() => p.waitForRequest('**/__author/schema/dialogues')) // load(): source, then its schema
      .then((r) => r.response());
    await sheet(p).getByRole('button', { name: 'aldous_lesson', exact: true }).first().click(); // bounty's then: the first choice
    await until(() => file(rel).choices.bounty.then === 'aldous_lesson', 'then aldous_lesson');
    await reread; // its `was` read again: a pick before then is refused as changed since
    await sheet(p).getByRole('button', { name: 'aldous_yard', exact: true }).first().click();
    await until(() => file(rel).choices.bounty.then === 'aldous_yard', 'then aldous_yard');
    await late;
    await p.waitForTimeout(500); // the late read rendered, if it would
    const opened = sheet(p).getByRole('button', { name: /^Open aldous_/ });
    assert.equal(await opened.count(), 0);
  } finally {
    writeFileSync(join(cart, rel), bytes);
  }
  await p.close();
});

// Breaks (panel :331): the warden's Combat or Schedule block not drawn on the showcase's own file
// and schema; Run fights not saying it runs, or offered twice; Add hour not writing the
// first free hour, or Undo not taking the last write back; the hour field drawn too narrow to type in
// (loka-hcnlh.89), or an hour past the day written.
test("the warden's Combat and Schedule blocks run and write on the showcase", LONG, async () => {
  const p = await book(390);
  const rel = 'areas/low_wardle/npcs/warden.json';
  const bytes = readFileSync(join(cart, rel), 'utf8');
  const hours = () => Object.keys(file(rel).daily_schedule);
  try {
    await palette(p, 'warden', /^warden · the Warden · npc$/);
    await sheet(p).getByRole('button', { name: 'Fields' }).click();
    await p.route('**/__author/fights', async (r) => {
      await new Promise((t) => setTimeout(t, 800));
      await r.fulfill({ json: { fights: { why: 'no world' } } });
    });
    const run = sheet(p).getByRole('button', { name: 'Run fights' });
    await run.click();
    await sheet(p).getByText('running the fights…').waitFor();
    assert.equal(await run.count(), 0); // one run at a time
    await sheet(p).getByText('no world').waitFor();
    await sheet(p).getByRole('button', { name: 'daily_schedule' }).click();
    const compiled = p.waitForEvent('load', LONG);
    await sheet(p).getByRole('button', { name: 'Add hour' }).click();
    await until(() => hours().length === 3, 'Add hour written');
    await compiled; // the reload keeps the block open: 'hour 14' below is filled without a re-click (F19)
    assert.deepEqual(hours(), ['0', '13', '14']);
    const hour = sheet(p).getByRole('textbox', { name: 'hour 14' });
    await hour.fill('99');
    await hour.blur();
    await sheet(p).getByText('an hour is below 24').waitFor();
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

// Breaks (panel :519): One-way writing only one room, or Undo not putting back both legs.
test("a one-way exit's reverse comes back by Undo", LONG, async () => {
  const p = await book(390);
  const top = join(cart, 'areas/tidewater/rooms/cliff_top.json');
  const bytes = readFileSync(top, 'utf8');
  const south = () => 'south' in JSON.parse(readFileSync(top, 'utf8')).exits;
  const north = () => 'north' in file('areas/tidewater/rooms/cliff_path.json').exits;
  try {
    await palette(p, 'cliff_path', /^cliff_path · /);
    await sheet(p).getByRole('button', { name: 'One-way' }).first().click(); // north → Cliff Top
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

// Breaks (panel :548): palette New sending a kind the server does not know, or asking for a key;
// Delete sending another file or an unread `was`; any of their refusals hidden.
test(
  'palette New and Delete send the starter and the selected file; refusals show',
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
    await palette(p, 'oilskin');
    const shown = sheet(p).getByRole('alert');
    await palette(p, 'New rooms');
    await shown.filter({ hasText: 'refused here' }).waitFor();
    await palette(p, 'Delete the selected definition');
    await until(() => sent.length === 2, 'Delete sent');
    await shown.filter({ hasText: 'delete refused' }).waitFor();
    await p.route('**/__author/source?file=*', (r) => r.fulfill({ status: 404, json: {} }));
    await palette(p, 'Delete the selected definition');
    await shown.filter({ hasText: 'not found' }).waitFor();
    await p.unroute('**/__author/source?file=*');
    await palette(p, 'New outline');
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
/** Deletes boar_gore from the palette, past the compile's reload. */
async function remove(p: Page) {
  const path = join(cart, gore);
  await palette(p, 'boar_gore', /^boar_gore · /);
  const compiled = p.waitForEvent('load', LONG);
  await palette(p, 'Delete the selected definition');
  await until(() => !existsSync(path), 'deleted');
  await compiled;
}

// Last: it deletes a file. Breaks (panel :592): a Delete only git brings back; no Undo chip after a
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
    await p.getByRole('button', { name: 'Notebook' }).click();
    await p.getByRole('button', { name: 'Recent', exact: true }).first().click();
    const back = sheet(p)
      .getByText(/ · boar_gore: deleted$/) // loka-hcnlh.131: a deleted file's name is its stem
      .first() // the newest: the second Delete
      .locator('xpath=..') // its row
      .getByRole('button', { name: 'Undo' });
    await p.route('**/__author/undo', (r) => r.fulfill({ status: 409, json: { file: gore } }), {
      times: 1,
    });
    await back.click();
    await sheet(p).getByText('boar_gore changed since; not undone.').waitFor();
    assert.equal(existsSync(path), false);
    await back.click();
    await until(() => existsSync(path), 'put back');
    assert.equal(readFileSync(path, 'utf8'), bytes);
  } finally {
    writeFileSync(path, bytes);
  }
  await p.close();
});
