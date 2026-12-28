// npm run test:world (loka-hcnlh.129), the 6.7 gate: from a blank world, authored through Build only
// (no panel, no file write), played and reloaded. The cases share one page and run in order.
// size: allow 446, the gate's cases share one page, run in order and share its helpers
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Page } from 'playwright';
import { LABEL } from '../book/labels.ts';
import { book, cart, chipped, LONG, quiet, sheet, undo, wrote } from './builder.ts';

const world = join(dirname(cart), 'yard'); // New world makes it beside the harness's copy
const yard = (rel: string) => JSON.parse(readFileSync(join(world, rel), 'utf8'));
const has = (rel: string) => existsSync(join(world, rel));
const [SHORT, CASE] = [{ timeout: 5000 }, { timeout: 60_000 }]; // a stuck case names itself. mutate-skip: waits

let p: Page;
const button = (name: string | RegExp) => p.getByRole('button', { name }).first();
/** In the pane: the Book beside it has a `Contents` and room names of its own. */
const inPane = (name: string | RegExp) => sheet(p).getByRole('button', { name }).first();
const build = () => p.getByRole('switch', { name: 'Build' }).click();
/** The room's Add, behind its page, which stays open once it is. */
async function adding() {
  const behind = button(/^Behind this page/);
  if ((await behind.getAttribute('aria-expanded')) !== 'true') await behind.click();
  await button('Add a person or item').click();
}
/** The Build map, `room` selected on it. */
async function onMap(room: string) {
  await shut(); // a page being worked in stands on beside it
  await button('Map').click();
  await inPane(new RegExp(`^${room}, `)).click();
}
/** Closes every open sheet, back to the page. */
async function shut() {
  await p.getByRole('switch', { name: 'Build' }).waitFor(); // a reloaded Book still drawing has nothing open yet
  // of a page or a pane, not of what stands open in the Book under it
  const close = p
    .locator('[role=dialog], [role=region]')
    .getByRole('button', { name: /^Back to |^Close$/ });
  for (let i = 0; i < 6 && (await close.count()); i++) await close.first().click(); // mutate-skip: a bound on closes
}
/** Closes a page just made: its compile waited for that. */
async function leave() {
  const loaded = p.waitForEvent('load');
  await shut();
  await loaded;
}
/** The Project panel, `fold` in it open (a kind of thing with its count, or the foot's), `entry` pressed. */
async function project(entry: string, fold: string | RegExp = '＋ Add something') {
  await shut();
  await button('Project').click();
  const open = sheet(p).getByRole('button', { name: fold, exact: true });
  const rest = sheet(p).getByRole('button', { name: /more kinds \d+$/ }); // the kinds seldom opened, under one row
  await open.or(rest).first().waitFor();
  if (!(await open.count())) await rest.click();
  if ((await open.getAttribute('aria-expanded')) !== 'true') await open.click();
  const named = { name: entry, exact: true };
  const row = sheet(p).getByRole('button', named).or(sheet(p).getByRole('link', named)); // a new thing's row, or a name
  await row.first().click();
}
/** `key`'s page, found by its key; searched again while /story does not name it yet. */
async function find(key: string) {
  const row = p.getByTestId('loka-found').getByRole('button').first();
  await shut();
  await p.keyboard.press('Meta+k');
  await p.getByRole('textbox', { name: 'Search names, words and commands' }).fill(key);
  await row.waitFor();
  await row.click();
  const title = /^npc_/.test(key) ? 'New person' : /^item_/.test(key) ? 'New item' : key; // neither has a name yet
  await sheet(p).getByRole('heading', { name: title, exact: true }).waitFor();
}
/** The player's numbers on the Character page, then back to the room. */
async function character() {
  await button(/opens Contents$/).click();
  await button('Character, open').click();
  const text = (await p.getByText(/^gold\s+\d+$/).innerText()).replace(/\s+/g, ' ');
  await button(LABEL.backToContents).click();
  await button(LABEL.backToWorld).click();
  return text;
}

// Breaks: Project's New world not making a world, not calling it as typed, or not switching the Book to it.
test('a blank world is made and opened from Build', LONG, async () => {
  p = await book(1280); // mutate-skip: a viewport width
  p.setDefaultTimeout(15_000); // a missed control fails in seconds
  await button('Project').click();
  await sheet(p).getByRole('button', { name: '＋ Add something' }).click();
  await sheet(p).getByRole('button', { name: 'New world' }).click(); // it asks
  await p.getByRole('textbox', { name: 'the new world’s name' }).fill('Yard!');
  await wrote(
    () => sheet(p).getByRole('button', { name: 'New world' }).click(),
    () => has('rooms/start.json') && yard('cartridge.json').title === 'Yard!',
    'the world',
  );
  await button('Unwritten name, edit').waitFor({ timeout: 60_000 }); // its one room, Build still on
});

// Breaks: New room or the map's Join… not writing the room or its exit.
test('a room is added and joined to the start by an exit', CASE, async () => {
  await wrote(
    () => project('New room'),
    () => has('rooms/room_1.json'),
    'the room',
  );
  await leave();
  await onMap('start');
  await wrote(
    async () => {
      await inPane('Join…').click();
      await inPane(/^room_1, /).click();
    },
    () => yard('rooms/start.json').exits?.east?.to === 'room_1',
    'the exit',
  );
  await inPane(/^start, .*exits: east to room_1/).waitFor();
  await shut();
});

// Breaks: Lock's own first compile reloading the page and cutting the rest (a barrier on one face, or
// on none; the showcase compiles too slowly to show it), a lock refused for want of a key, or Undo
// leaving part of it.
test('a lock lands whole with its key, compiles, and Undo takes all of it back', CASE, async () => {
  await onMap('start');
  await sheet(p).getByRole('button', { name: 'Edit', exact: true }).click();
  await button('East leads to room 1.').click(); // the player is there: its page is the Book's
  const faces = () => [
    yard('rooms/start.json').exits.east.barrier,
    yard('rooms/room_1.json').exits.west.barrier,
  ];
  await chipped(p, () =>
    wrote(
      () => p.getByRole('button', { name: 'Lock', exact: true }).first().click(),
      () => faces().join() === 'barrier_1,barrier_1',
      'the lock, on both sides',
    ),
  );
  await button('East leads to room 1, a door.').waitFor();
  assert.equal(yard('barriers/barrier_1.json').key_item, 'barrier_1_key');
  assert.equal(await p.getByText('Playing the last good build').count(), 0, 'compiled'); // strip.tsx
  await wrote(
    () => undo(p).click(),
    () => !has('barriers/barrier_1.json') && !has('items/barrier_1_key.json') && !faces().join(''),
    'Undo took the lock back',
  );
  // the page too: its key is gone from the room, though this build came while the page loaded the last
  await quiet();
  await button('Unwritten name, edit').waitFor();
  await button('Unwritten name, open').waitFor({ state: 'hidden' });
  await shut();
});

// Breaks: the page's in-place field not writing the room's words, or Enter saving where it starts a paragraph.
test("the room's words are written in place", CASE, async () => {
  await button('Unwritten description, edit').click();
  const box = p.getByRole('textbox', { name: 'description' });
  await box.fill('A bare yard.');
  for (const k of ['Enter', 'Enter']) await box.press(k);
  await p.keyboard.type('It smells of rain.');
  await wrote(
    () => box.blur(),
    () => yard('rooms/start.json').description.prose === 'A bare yard.\n\nIt smells of rain.',
    'the words, in two paragraphs',
  );
  await p.getByRole('button', { name: 'A bare yard., edit' }).waitFor();
  await p
    .getByText('It smells of rain.', { exact: true })
    .waitFor()
    .catch(async () => assert.fail(`not drawn: ${await p.evaluate('document.body.innerHTML')}`));
});

const talk = 'dialogues/dialogue_1.json';
/** Presses `press`, and waits for its write and the compile it brings. */
const lands = async (press: () => Promise<void>, there: () => boolean, what: string) => {
  await wrote(press, there, what);
  await quiet();
};
const act = (name: string) => sheet(p).getByRole('button', { name, exact: true }).first();
const line = (n: number) => yard(`dialogues/dialogue_${n}.json`);
/** Gives the first answer of the line that stands open `part`: its own Add is the last. */
const adds = async (part: string) => {
  await act('Edit what it does').click();
  await sheet(p).getByRole('button', { name: '＋ Add to it' }).last().click();
  await act(part).click();
};
// Breaks: the page's Add not making the person, or not leaving it open in place over the reload its
// compile brings; its Conversation not opening its own page; that or Add answer not writing.
// Slice 6's gate, with the quest start below: any of a talk's lines or conditions needing another page, a new line not
// standing open after its write, or a world without the modules they need refusing them.
test('a person with a talk of three lines and two conditions is added', CASE, async () => {
  await shut();
  await adding();
  await lands(
    () => button('Person').click(),
    () => has('npcs/npc_1.json'),
    'the person',
  );
  for (const name of ['Edit who they are', '＋ Add to it'])
    await p.getByTestId('loka-open').getByRole('button', { name, exact: true }).click();
  await lands(
    () => button('Conversation').click(),
    () => has(talk) && yard(talk).npc === 'npc_1', // the second of its two writes
    'the conversation, spoken by the person',
  );
  await lands(
    () => act('Add answer').click(),
    () => !!line(1).choices.answer_1,
    'the answer',
  );
  for (const n of [2, 3]) {
    await act(n === 2 ? 'back to the answers' : 'the talk ends').click(); // line 1 has two answers
    await lands(
      () => act('A new line').click(),
      () =>
        has(`dialogues/dialogue_${n}.json`) &&
        JSON.stringify(line(n - 1)).includes(`"dialogue_${n}"`),
      `line ${n}`,
    );
    await adds('Only if').then(() => act('Add condition').click()); // of the line now open
    await lands(
      () => act('the player holds no lit light').click(),
      () => JSON.stringify(line(n)).includes('light_off'),
      `its condition`,
    );
  }
  assert.deepEqual([line(1).entry, line(2).entry, line(3).entry], [undefined, false, false]);
  await sheet(p).getByRole('heading', { name: 'Talking to npc 1' }).waitFor(); // still that page
  assert.equal(await p.getByText('Playing the last good build').count(), 0, 'compiled'); // strip.tsx
});

/** Talk to the person; opened again when a late compile's reload drew the room again (loka-4ndk5). */
async function talking() {
  const offered = () => button(/^Talk/).waitFor(SHORT);
  for (let i = 0; ; i++) {
    if (await button('Unwritten name, open').count()) await button('Unwritten name, open').click();
    if (await offered().then(() => true, () => false)) return button(/^Talk/).click(); // prettier-ignore
    assert.ok(i < 3, `no Talk: ${await p.evaluate('document.body.innerText')}`); // mutate-skip: a retry bound
  }
}

// Breaks: the conversation's in-place words; a written choice not offered in play.
test('the choice is worded in place and offered in play', CASE, async () => {
  await shut();
  await talking();
  const choices = Object.keys(yard(talk).choices).length; // each drawn choice has its own `when`
  await p
    .getByRole('button', { name: 'when', exact: true })
    .nth(choices - 1)
    .waitFor();
  await p.getByRole('button', { name: 'words' }).first().click(); // the new answer: `answer_1` draws before `one`
  await p.getByRole('textbox', { name: 'label' }).fill('Ask the way');
  await wrote(
    () => p.keyboard.press('Enter'),
    () => JSON.stringify(yard(talk).choices.answer_1).includes('Ask the way'),
    'the label',
  );
  await button('Ask the way').waitFor();
  await button(LABEL.leaveConversation).click();
  await build(); // play
  await button(/^Talk/).click();
  await button('Ask the way').waitFor();
  await button(LABEL.leaveConversation).click();
  await button(LABEL.leave).click();
  await build();
});

// Breaks: New pool not writing a resource under the name typed (final use F40), or its numbers not taking an edit.
test('a resource is made and its numbers set', CASE, async () => {
  await project('New pool'); // it asks
  await sheet(p).getByRole('textbox', { name: 'pool name' }).fill('Gold');
  await wrote(
    () => act('New pool').click(),
    () => has('resources.json'),
    'the resource',
  );
  await project('gold', /^Pools \d+$/); // kept in the pools' one file
  await sheet(p).getByRole('heading', { name: 'Pools', exact: true }).waitFor(); // a World file, its list open
  await sheet(p).getByRole('button', { name: 'gold', exact: true }).click();
  const start = sheet(p).getByRole('textbox', { name: 'Starts at' });
  await start.fill('5');
  await wrote(
    () => start.press('Enter'),
    () => yard('resources.json').resources.gold.start === 5,
    'the start',
  );
});

// Breaks: the page's Add not making the item in this room, or its own page's Person pick (loka-hcnlh.128) not moving it.
test('an item is added to the room, then put on the person', CASE, async () => {
  await shut();
  await adding();
  const item = 'items/item_1.json';
  await wrote(
    () => button('Item').click(),
    () => has(item) && yard(item).location?.room === 'start',
    'the item, in the room',
  );
  await find('item_1');
  await sheet(p).getByRole('button', { name: 'Edit what it is' }).click();
  await sheet(p).getByRole('button', { name: 'start', exact: true }).click(); // where it starts, in its sentence
  await sheet(p).getByRole('button', { name: 'Person', exact: true }).click(); // the kind: no write
  await wrote(
    () => sheet(p).getByRole('button', { name: 'npc 1', exact: true }).click(), // a pick moves it at once
    () => yard(item).location.npc === 'npc_1',
    'the item reaches the person',
  );
  // Breaks (F6.2, loka-hcnlh.138): the move or its compile's reload sending the sheet back to the room
  await sheet(p).getByRole('heading', { name: 'New item', exact: true }).waitFor();
});

// Breaks: an answer that cannot start a quest from the person's own page.
test('an answer starts a quest', CASE, async () => {
  await lands(
    () => project('New quest'), // it asks for an item, so not before there is one
    () => has('quests/quest_1.json'),
    'the quest',
  );
  // Breaks: a part added to a quest not standing open under its stop once its compile has reloaded the Book
  const quest = () => yard('quests/quest_1.json');
  await act('＋ Add to it').click();
  await lands(
    () => act('Time limit').click(),
    () => !!quest().deadline,
    'the time limit',
  );
  const after = sheet(p).getByRole('textbox', { name: 'Runs out after' });
  await after.fill('7200');
  await lands(
    () => after.blur(),
    () => quest().deadline.after === 7200,
    'two hours',
  );
  await sheet(p).getByText('Time runs out 2h of game time after it starts.').waitFor();
  await find('npc_1');
  await sheet(p).getByRole('link', { name: '1 conversation', exact: true }).click(); // the line stands open, as it was left
  await adds('Starts a quest'); // its field, with the quests to pick
  await lands(
    () => act('quest 1').click(),
    () => [1, 2, 3].some((n) => JSON.stringify(line(n)).includes('"accept":"quest_1"')),
    'the quest start',
  );
  assert.equal(await p.getByText('Playing the last good build').count(), 0, 'compiled'); // strip.tsx
});

// Breaks: Add…'s Mechanics shop not seeding an offer of what the person holds, priced in the resource;
// Trade not selling it for that price.
test('a shop is made with an offer and bought from in play', CASE, async () => {
  await find('npc_1');
  for (const name of ['Edit who they are', '＋ Add to it']) await act(name).click();
  await wrote(
    () => act('Shop').click(),
    () => !!yard('npcs/npc_1.json').shop,
    'the shop',
  );
  const shop = yard('npcs/npc_1.json').shop;
  assert.deepEqual([shop.resource, shop.offers], ['gold', [{ item: 'item_1', buy: 1, sell: 1 }]]);
  await shut();
  await build(); // play
  assert.equal(await character(), 'gold 5');
  await button(/, open$/).click(); // the person: the room's own heading reads ", look"
  await button('Trade').click();
  await button(/Buy for 1 /).click();
  await p.getByText(/^You buy/).waitFor();
  await button(LABEL.leave).click();
  await button(LABEL.leave).click();
  assert.equal(await character(), 'gold 4');
  await build();
});

// Breaks: New cutscene writing no .cut (loka-hcnlh.50) or New rule writing no rule.
test('a cutscene and a reaction are made', CASE, async () => {
  await wrote(
    () => project('New cutscene'),
    () => has('scenes/cutscene_1.cut'),
    'the .cut',
  );
  // Breaks (loka-hcnlh.136): New cutscene not playing on entering a room (on.entered)
  assert.ok(
    yard('scenes/cutscene_1.json').on.entered,
    JSON.stringify(yard('scenes/cutscene_1.json')),
  );
  await leave();
  const rule = 'reactions/reaction_1.json';
  await wrote(
    () => project('New rule'),
    () => has(rule),
    'the reaction',
  );
  assert.ok(yard(rule).on.event);
  // Breaks: a sentence's step or condition picked in a browser and not written, or one that does not compile
  const steps = yard(rule).steps.length;
  await sheet(p).getByRole('button', { name: 'Add step' }).click();
  await sheet(p).getByRole('textbox', { name: 'Search' }).fill('show');
  await wrote(
    () => sheet(p).getByRole('button', { name: 'show text' }).last().click(),
    () => yard(rule).steps.length === steps + 1,
    'the step',
  );
  assert.equal(yard(rule).steps.at(-1).op, 'narrate');
  assert.equal(await p.getByText('Playing the last good build').count(), 0, 'compiled'); // strip.tsx
});

// Breaks: the Undo chip not taking back the last Build write.
test('Undo takes back a room made on the map', CASE, async () => {
  await shut();
  await onMap('start');
  const grown = 'rooms/room_2.json';
  await chipped(p, () =>
    wrote(
      () => inPane('New room south').click(),
      () => has(grown),
      'grown',
    ),
  );
  await button(LABEL.back).click(); // ＋ opens the new room's sheet on its name (F3.4)
  await inPane(/^room_2, /).waitFor();
  await wrote(
    () => undo(p).click(),
    () => !has(grown) && !yard('rooms/start.json').exits?.south,
    'Undo took the room back',
  );
  await inPane(/^room_2, /).waitFor({ state: 'detached' });
});

// Breaks: any of it living only in the page: the reload starts from what Build wrote and play saved.
test('after a reload, in play, everything is still there', CASE, async () => {
  await shut();
  await build(); // play
  await p.reload({ timeout: 60_000 });
  await p.getByText('A bare yard.').waitFor({ timeout: 60_000 });
  assert.equal(await character(), 'gold 4');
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
  await inPane(/^start, .*exits: east to room_1/).waitFor();
  assert.equal(await p.getByText('Playing the last good build').count(), 0, 'compiled'); // strip.tsx
});

test.after(() => p?.close());
