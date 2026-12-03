// npm run test:build (loka-hcnlh.129): the autonomous 6.7 gate. From a blank world made in Build,
// it authors a small world through the Build UI only (no panel, no file write), plays it, reloads
// and finds it all still there. The cases share one page and run in order: each builds on the last.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Page } from 'playwright';
import { LABEL } from '../book/labels.ts';
import { book, cart, chipped, LONG, sheet, undo, until } from './builder.ts';

const world = join(dirname(cart), 'yard'); // New blank world makes it beside the harness's copy
const yard = (rel: string) => JSON.parse(readFileSync(join(world, rel), 'utf8'));

let p: Page;
const button = (name: string | RegExp) => p.getByRole('button', { name }).first();
const build = () => p.getByRole('switch', { name: 'Build' }).click();
/** Runs `act`, then waits out the reload a structural compile brings. */
async function reloaded(act: () => Promise<unknown>) {
  const loaded = p.waitForEvent('load', LONG);
  await act();
  await loaded;
}
/** The Build map, `room` selected on it. */
async function onMap(room: string) {
  await button('Map').click();
  await button(new RegExp(`^${room}, `)).click();
}
/** Closes every open sheet and the Notebook, back to the page. */
async function shut() {
  const close = p.getByRole('button', { name: /^(Back|Close)$/ });
  for (let i = 0; i < 6 && (await close.count()); i++) await close.first().click();
}
async function contents(entry: string) {
  await shut();
  await button('Notebook').click();
  await button('Contents').click();
  await button(entry).click();
}
/** The player's numbers on the Character page, then back to the room. */
async function character() {
  await button(/opens Contents$/).click();
  await button('Character, open').click();
  const text = (await p.getByText(/^resource_1\s+\d+$/).innerText()).replace(/\s+/g, ' ');
  await button(LABEL.backToContents).click();
  await button(LABEL.backToWorld).click();
  return text;
}

// Breaks: Tools · Worlds' New blank world not making a world, or not switching the Book to it.
test('a blank world is made and opened from Build', LONG, async () => {
  p = await book(1280);
  p.setDefaultTimeout(15_000); // a missed control fails in seconds; a reload waits LONG
  await button('Notebook').click();
  await button('Tools').click();
  await button('Worlds').click();
  await p.getByRole('textbox', { name: 'new_world' }).fill('yard');
  await reloaded(() => button('New blank world').click());
  await button('Edit start').waitFor(LONG); // the blank world's one room, Build still on
});

// Breaks: Contents New rooms or the map's Join… not writing the room or its exit.
test('a room is added and joined to the start by an exit', LONG, async () => {
  await shut();
  await button('Notebook').click();
  await button('Contents').click();
  await reloaded(() => button('New rooms').click());
  await onMap('start');
  await reloaded(async () => {
    await button('Join…').click();
    await button(/^room_1, /).click();
  });
  await button(/^start, .*exits: east to room_1/).waitFor();
  await shut();
});

// Breaks: the page's in-place field not writing the room's words.
test("the room's words are written in place", LONG, async () => {
  await button('Unwritten description, edit').click();
  await p.getByRole('textbox', { name: 'description' }).fill('A bare yard.');
  await p.keyboard.press('Enter');
  await p.getByText('A bare yard.').waitFor();
});

// Breaks: the Room sheet's ＋ Add here Person, the Person sheet's ＋ Add dialogue, the dialogue
// sheet's Add choice or the conversation's in-place words; a written choice not offered in play.
test('a person with a dialogue choice is added and talked to', LONG, async () => {
  await onMap('start');
  await button('Sheet').click();
  await reloaded(() => button('Person').click());
  await button('＋ Add dialogue').waitFor(LONG); // the new person's sheet opens after the reload
  await reloaded(() => button('＋ Add dialogue').click());
  await sheet(p).getByRole('button', { name: 'choices', exact: true }).click();
  await sheet(p).getByRole('textbox', { name: 'Choice key' }).fill('ask');
  await reloaded(() => sheet(p).getByRole('button', { name: 'Add choice' }).click());
  await shut();
  await button('Unwritten name, open').click();
  await button(/^Talk/).click();
  await p.getByRole('button', { name: 'words' }).last().click(); // the new choice, after `one`
  await p.getByRole('textbox', { name: 'label' }).fill('Ask the way');
  await p.keyboard.press('Enter');
  await button('Ask the way').waitFor();
  await button(LABEL.leaveConversation).click();
  await build(); // play
  await button(/^Talk/).click();
  await button('Ask the way').waitFor();
  await button(LABEL.leaveConversation).click();
  await button(LABEL.leave).click();
  await build();
});

// Breaks: Contents New resources not writing a resource, or its numbers not taking an edit.
test('a resource is made and its numbers set', LONG, async () => {
  await reloaded(() => contents('New resources'));
  await sheet(p).getByRole('button', { name: 'resources', exact: true }).click();
  await sheet(p).getByRole('button', { name: 'resource_1', exact: true }).click();
  const start = sheet(p).getByRole('textbox', { name: 'start' });
  await start.fill('5');
  await reloaded(() => start.press('Enter'));
  assert.deepEqual(yard('resources.json').resources.resource_1, {
    gain: 0,
    maximum: 10,
    minimum: 0,
    start: 5,
  });
});

// Breaks: the Room sheet's ＋ Add here Item, or the Item sheet's holder not moving it onto a person.
test('an item is added to the room, then put on the person', LONG, async () => {
  await shut();
  await onMap('start');
  await button('Sheet').click();
  await reloaded(() => button('Item').click());
  await until(() => existsSync(join(world, 'items/item_1.json')), 'the item is written');
  assert.deepEqual(yard('items/item_1.json').location, { in: 'room', room: 'start' });
  await sheet(p).getByRole('button', { name: 'Person', exact: true }).click();
  await sheet(p).getByRole('textbox', { name: 'Person' }).fill('npc_1');
  await reloaded(() => sheet(p).getByRole('button', { name: 'Move', exact: true }).click());
  await until(() => yard('items/item_1.json').location.in === 'npc', 'the item reaches the person');
  assert.deepEqual(yard('items/item_1.json').location, { in: 'npc', npc: 'npc_1' });
});

// Breaks: the Item sheet's Person holder not offering the people to pick (loka-hcnlh.128). Today
// the holder is a typed key (the case above); this case turns green when the pick list lands.
test('the person is picked from a list, not typed', { todo: 'loka-hcnlh.128' }, async () => {
  await sheet(p).getByRole('button', { name: 'Person', exact: true }).click(); // the kind: no write
  await sheet(p).getByRole('button', { name: 'npc_1', exact: true }).waitFor({ timeout: 5_000 });
});

// Breaks: Add mechanic… shop not seeding an offer of what the person holds, priced in the resource;
// Trade not selling it for that price.
test('a shop is made with an offer and bought from in play', LONG, async () => {
  await contents('npcs/npc_1.json');
  await sheet(p).getByRole('button', { name: 'Add mechanic…' }).click();
  await reloaded(() =>
    sheet(p)
      .getByRole('button', { name: /^shop, needs/ })
      .click(),
  );
  const shop = yard('npcs/npc_1.json').shop;
  assert.deepEqual(
    [shop.resource, shop.offers],
    ['resource_1', [{ item: 'item_1', buy: 1, sell: 1 }]],
  );
  await shut();
  await build(); // play
  assert.equal(await character(), 'resource_1 5');
  await button(/, open$/).click(); // the person: the room's own heading reads ", look"
  await button('Trade').click();
  await button(/Buy for 1 /).click();
  await p.getByText(/^You buy/).waitFor();
  await button(LABEL.leave).click();
  await button(LABEL.leave).click();
  assert.equal(await character(), 'resource_1 4');
  await build();
});

// Breaks: Contents New cutscene writing no .cut (loka-hcnlh.50) or New reactions writing no rule.
test('a cutscene and a reaction are made', LONG, async () => {
  await reloaded(() => contents('New cutscene'));
  await sheet(p).getByRole('heading', { name: 'scenes/cutscene_1.json' }).waitFor(); // opened on it
  assert.ok(existsSync(join(world, 'scenes/cutscene_1.cut')));
  await reloaded(() => contents('New reactions'));
  await sheet(p).getByRole('heading', { name: 'reactions/reaction_1.json' }).waitFor();
  assert.ok(yard('reactions/reaction_1.json').on.event);
});

// Breaks: the Undo chip not taking back the last Build write.
test('Undo takes back a room made on the map', LONG, async () => {
  await shut();
  await onMap('start');
  await chipped(p, () => reloaded(() => button('New room south').click()));
  await button(/^room_2, /).waitFor();
  await reloaded(() => undo(p).click());
  await button(/^room_2, /).waitFor({ state: 'detached' });
  assert.ok(!existsSync(join(world, 'rooms/room_2.json')));
});

// Breaks: any of it living only in the page: the reload starts from what Build wrote and play saved.
test('after a reload, in play, everything is still there', LONG, async () => {
  await shut();
  await build(); // play
  await p.reload(LONG);
  await p.getByText('A bare yard.').waitFor(LONG);
  assert.equal(await character(), 'resource_1 4');
  await button(/, open$/).click();
  await button(/^Talk/).click();
  await button('Ask the way').waitFor();
  await button(LABEL.leaveConversation).click();
  await button('Trade').click();
  assert.ok(await button(/Buy for 1 /).isDisabled()); // sold out: the one it held is ours
  await button(LABEL.leave).click();
  await button(LABEL.leave).click();
  await build();
  await onMap('start');
  await button(/^start, .*exits: east to room_1/).waitFor();
});

test.after(() => p?.close());
