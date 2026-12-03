// npm run test:build (loka-hcnlh.129): the autonomous 6.7 gate. From a blank world made in Build,
// it authors a small world through the Build UI only (no panel, no file write), plays it, reloads
// and finds it all still there. The cases share one page and run in order: each builds on the last.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Page } from 'playwright';
import { LABEL } from '../book/labels.ts';
import { book, cart, chipped, LONG, palette, quiet, sheet, undo, until } from './builder.ts';

const world = join(dirname(cart), 'yard'); // New blank world makes it beside the harness's copy
const yard = (rel: string) => JSON.parse(readFileSync(join(world, rel), 'utf8'));
const has = (rel: string) => existsSync(join(world, rel));
const CASE = { timeout: 90_000 }; // a missed step fails in seconds and names itself; never 5 minutes

let p: Page;
const button = (name: string | RegExp) => p.getByRole('button', { name }).first();
const build = () => p.getByRole('switch', { name: 'Build' }).click();
/** Runs `act`, waits for its write on the disk, then a quiet watcher. A page load is no sign: a write
 * can compile twice, and a reload can beat the reply that opens its sheet (cases open their own). */
async function wrote(act: () => Promise<unknown>, ok: () => boolean, what: string) {
  await act();
  await until(ok, what);
  await quiet();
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
async function contents(entry?: string) {
  await shut();
  await button('Notebook').click();
  await button('Contents').click();
  if (entry) await button(entry).click();
}
/** The sheet of `key`, its row picked in the palette by `kind`, the row's last word. */
async function find(key: string, kind: string) {
  await shut();
  await palette(p, key, new RegExp(`^${key} · .*${kind}$`));
}
/** The sheet of file `rel`, opened from Contents. */
async function opened(rel: string) {
  await contents(rel);
  await sheet(p).getByRole('heading', { name: rel }).waitFor();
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
  p.setDefaultTimeout(15_000); // a missed control fails in seconds
  await button('Notebook').click();
  await button('Tools').click();
  await button('Worlds').click();
  await p.getByRole('textbox', { name: 'new_world' }).fill('yard');
  await wrote(
    () => button('New blank world').click(),
    () => has('rooms/start.json'),
    'the world',
  );
  await button('Edit start').waitFor({ timeout: 60_000 }); // its one room, Build still on
});

// Breaks: Contents New rooms or the map's Join… not writing the room or its exit.
test('a room is added and joined to the start by an exit', CASE, async () => {
  await wrote(
    () => contents('New rooms'),
    () => has('rooms/room_1.json'),
    'the room',
  );
  await onMap('start');
  await wrote(
    async () => {
      await button('Join…').click();
      await button(/^room_1, /).click();
    },
    () => yard('rooms/start.json').exits?.east?.to === 'room_1',
    'the exit',
  );
  await button(/^start, .*exits: east to room_1/).waitFor();
  await shut();
});

// Breaks: the page's in-place field not writing the room's words.
test("the room's words are written in place", CASE, async () => {
  await button('Unwritten description, edit').click();
  await p.getByRole('textbox', { name: 'description' }).fill('A bare yard.');
  await wrote(
    () => p.keyboard.press('Enter'),
    () => yard('rooms/start.json').description.prose === 'A bare yard.',
    'the words',
  );
  await p.getByText('A bare yard.').waitFor();
});

// Breaks: the Room sheet's ＋ Add here Person, the Person sheet's ＋ Add dialogue, the dialogue
// sheet's Add choice or the conversation's in-place words; a written choice not offered in play.
test('a person with a dialogue choice is added and talked to', CASE, async () => {
  await onMap('start');
  await button('Sheet').click();
  await wrote(
    () => button('Person').click(),
    () => has('npcs/npc_1.json'),
    'the person',
  );
  await find('npc_1', 'npc');
  const talk = 'dialogues/dialogue_1.json';
  await wrote(
    () => button('＋ Add dialogue').click(),
    () => has(talk) && yard(talk).npc === 'npc_1', // the second of its two writes
    'the dialogue, spoken by the person',
  );
  await opened(talk);
  await sheet(p).getByRole('button', { name: 'choices', exact: true }).click();
  await sheet(p).getByRole('textbox', { name: 'Choice key' }).fill('ask');
  await wrote(
    () => sheet(p).getByRole('button', { name: 'Add choice' }).click(),
    () => !!yard(talk).choices.ask,
    'the choice',
  );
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
test('a resource is made and its numbers set', CASE, async () => {
  await wrote(
    () => contents('New resources'),
    () => has('resources.json'),
    'the resource',
  );
  await contents(); // Contents lists no resources.json, the palette's row opens Contents: Find it
  await p.getByRole('textbox', { name: 'key or words' }).fill('resource_1');
  await button('Find').click();
  await button(/^resources\.json:\d+$/).click();
  await sheet(p).getByRole('heading', { name: 'resources.json' }).waitFor();
  await sheet(p).getByRole('button', { name: 'resources', exact: true }).click();
  await sheet(p).getByRole('button', { name: 'resource_1', exact: true }).click();
  const start = sheet(p).getByRole('textbox', { name: 'start' });
  await start.fill('5');
  await wrote(
    () => start.press('Enter'),
    () => yard('resources.json').resources.resource_1.start === 5,
    'the start',
  );
  assert.deepEqual(yard('resources.json').resources.resource_1, {
    gain: 0,
    maximum: 10,
    minimum: 0,
    start: 5,
  });
});

// Breaks: the Room sheet's ＋ Add here Item, or the Item sheet's holder not moving it onto a person.
test('an item is added to the room, then put on the person', CASE, async () => {
  await shut();
  await onMap('start');
  await button('Sheet').click();
  const item = 'items/item_1.json';
  await wrote(
    () => button('Item').click(),
    () => has(item) && !!yard(item).location,
    'the item',
  );
  assert.deepEqual(yard(item).location, { in: 'room', room: 'start' });
  await find('item_1', 'item');
  await sheet(p).getByRole('button', { name: 'Person', exact: true }).click();
  await sheet(p).getByRole('textbox', { name: 'Person' }).fill('npc_1');
  await wrote(
    () => sheet(p).getByRole('button', { name: 'Move', exact: true }).click(),
    () => yard(item).location.in === 'npc',
    'the item reaches the person',
  );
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
test('a shop is made with an offer and bought from in play', CASE, async () => {
  await opened('npcs/npc_1.json');
  await sheet(p).getByRole('button', { name: 'Add mechanic…' }).click();
  await wrote(
    () =>
      sheet(p)
        .getByRole('button', { name: /^shop, needs/ })
        .click(),
    () => !!yard('npcs/npc_1.json').shop,
    'the shop',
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
test('a cutscene and a reaction are made', CASE, async () => {
  await wrote(
    () => contents('New cutscene'),
    () => has('scenes/cutscene_1.cut'),
    'the .cut',
  );
  const rule = 'reactions/reaction_1.json';
  await wrote(
    () => contents('New reactions'),
    () => has(rule),
    'the reaction',
  );
  assert.ok(yard(rule).on.event);
});

// Breaks: the Undo chip not taking back the last Build write.
test('Undo takes back a room made on the map', CASE, async () => {
  await shut();
  await onMap('start');
  const grown = 'rooms/room_2.json';
  await chipped(p, () =>
    wrote(
      () => button('New room south').click(),
      () => has(grown),
      'grown',
    ),
  );
  await button(/^room_2, /).waitFor();
  await wrote(
    () => undo(p).click(),
    () => !has(grown),
    'Undo took the room back',
  );
  await button(/^room_2, /).waitFor({ state: 'detached' });
});

// Breaks: any of it living only in the page: the reload starts from what Build wrote and play saved.
test('after a reload, in play, everything is still there', CASE, async () => {
  await shut();
  await build(); // play
  await p.reload({ timeout: 60_000 });
  await p.getByText('A bare yard.').waitFor({ timeout: 60_000 });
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
