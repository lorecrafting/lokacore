// npm run test:world (loka-hcnlh.129), the 6.7 gate: from a blank world, authored through Build only
// (no panel, no file write), played and reloaded. The cases share one page and run in order.
// size: allow 419, the gate's cases share one page, run in order and share its helpers
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import type { Page } from 'playwright';
import { LABEL } from '../book/labels.ts';
import { book, cart, chipped, LONG, quiet, sheet, undo, wrote } from './builder.ts';

const world = join(dirname(cart), 'yard'); // New blank world makes it beside the harness's copy
const yard = (rel: string) => JSON.parse(readFileSync(join(world, rel), 'utf8'));
const has = (rel: string) => existsSync(join(world, rel));
const [SHORT, CASE] = [{ timeout: 5000 }, { timeout: 60_000 }]; // a stuck case names itself. mutate-skip: waits

let p: Page;
const button = (name: string | RegExp) => p.getByRole('button', { name }).first();
/** In the pane: the Book beside it has a `Contents` and room names of its own. */
const inPane = (name: string | RegExp) => sheet(p).getByRole('button', { name }).first();
const build = () => p.getByRole('switch', { name: 'Build' }).click();
/** The Build map, `room` selected on it. */
async function onMap(room: string) {
  await button('Map').click();
  await inPane(new RegExp(`^${room}, `)).click();
}
/** Closes every open sheet, back to the page. */
async function shut() {
  const close = p.getByRole('button', { name: /^Back to / });
  for (let i = 0; i < 6 && (await close.count()); i++) await close.first().click(); // mutate-skip: a bound on closes
}
async function contents(entry?: string) {
  await shut();
  await button('Project').click();
  await inPane('Contents').click();
  if (!entry) return;
  // a kind this world has no file of is folded under More kinds (loka-hcnlh.137)
  const row = sheet(p).getByRole('button', { name: entry, exact: true }).first();
  if (!(await row.count())) await inPane(/^More kinds/).click();
  await row.click();
}
/** `key`'s sheet by its palette row (last word `kind`); reopened: an open palette keeps its /story. */
async function find(key: string, kind: string) {
  const row = p.getByRole('button', { name: new RegExp(`^${key} · .*${kind}$`) }).first();
  // prettier-ignore
  for (let i = 0; ; i++, await p.keyboard.press('Escape')) { // mutate-skip: a retry count
    await shut();
    await p.keyboard.press('Meta+k'); // builder.ts palette() without a row presses Enter
    await p.getByRole('textbox', { name: 'Type a command, a key or words' }).fill(key);
    if (
      await row.waitFor(SHORT).then(
        () => true,
        () => false,
      )
    )
      return row.click();
    assert.ok(i < 4, `${key} in the palette`); // mutate-skip: a retry bound
  }
}
/** The sheet of file `rel`, opened from Contents: both name it by its key while unnamed (loka-hcnlh.131). */
async function opened(rel: string) {
  const key = rel.slice(rel.lastIndexOf('/') + 1, -'.json'.length);
  await contents(key);
  await sheet(p).getByRole('heading', { name: key, exact: true }).waitFor();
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

// Breaks: World · Worlds' New blank world not making a world, or not switching the Book to it.
test('a blank world is made and opened from Build', LONG, async () => {
  p = await book(1280); // mutate-skip: a viewport width
  p.setDefaultTimeout(15_000); // a missed control fails in seconds
  await button('Project').click();
  await inPane('World').click();
  await inPane('Worlds').click();
  await p.getByRole('textbox', { name: 'new_world' }).fill('yard');
  await wrote(
    () => inPane('New blank world').click(),
    () => has('rooms/start.json'),
    'the world',
  );
  await button('Unwritten name, edit').waitFor({ timeout: 60_000 }); // its one room, Build still on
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
  await sheet(p).getByRole('button', { name: 'East leads to room_1.' }).click();
  const faces = () => [
    yard('rooms/start.json').exits.east.barrier,
    yard('rooms/room_1.json').exits.west.barrier,
  ];
  await chipped(p, () =>
    wrote(
      () => sheet(p).getByRole('button', { name: 'Lock', exact: true }).click(),
      () => faces().join() === 'barrier_1,barrier_1',
      'the lock, on both sides',
    ),
  );
  await sheet(p).getByRole('button', { name: 'East leads to room_1, a door.' }).waitFor();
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
// Breaks: the page's Add not making the person, or not leaving it open in place over the reload its
// compile brings; its Add… not opening its own page; ＋ Add conversation or Add answer not writing.
// Slice 6's gate, with the quest start below: any of a talk's lines or conditions needing another page, a new line not
// standing open after its write, or a world without the modules they need refusing them.
test('a person with a talk of three lines and two conditions is added', CASE, async () => {
  await shut();
  await button('Add a person or item').click();
  await lands(
    () => button('Person').click(),
    () => has('npcs/npc_1.json'),
    'the person',
  );
  await p.getByTestId('loka-open').getByRole('button', { name: 'Add…', exact: true }).click();
  await lands(
    () => button('＋ Add conversation').click(),
    () => has(talk) && yard(talk).npc === 'npc_1', // the second of its two writes
    'the conversation, spoken by the person',
  );
  await lands(
    () => act('Add answer').click(),
    () => !!line(1).choices.answer_1,
    'the answer',
  );
  for (const n of [2, 3]) {
    await lands(
      () => act('A new line').click(),
      () =>
        has(`dialogues/dialogue_${n}.json`) &&
        JSON.stringify(line(n - 1)).includes(`"dialogue_${n}"`),
      `line ${n}`,
    );
    await act('Add condition').click(); // of the line now open: its first answer's
    await lands(
      () => act('the player holds no lit light').click(),
      () => JSON.stringify(line(n)).includes('light_off'),
      `its condition`,
    );
  }
  assert.deepEqual([line(1).entry, line(2).entry, line(3).entry], [undefined, false, false]);
  await sheet(p).getByRole('button', { name: 'Conversations: 1' }).waitFor(); // still their page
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

// Breaks: Contents New resources not writing a resource, or its numbers not taking an edit.
test('a resource is made and its numbers set', CASE, async () => {
  await wrote(
    () => contents('New resources'),
    () => has('resources.json'),
    'the resource',
  );
  await contents(); // Contents lists no resources.json, the palette's row opens Contents: Find it
  await p.getByRole('textbox', { name: 'key or words' }).fill('resource_1');
  await inPane('Find').click();
  await inPane(/^resources\.json:\d+$/).click();
  await sheet(p).getByRole('heading', { name: 'resources', exact: true }).waitFor(); // a World file: its key
  await sheet(p).getByRole('button', { name: 'resources', exact: true }).click();
  await sheet(p).getByRole('button', { name: 'resource_1', exact: true }).click();
  const start = sheet(p).getByRole('textbox', { name: 'start' });
  await start.fill('5');
  await wrote(
    () => start.press('Enter'),
    () => yard('resources.json').resources.resource_1.start === 5,
    'the start',
  );
});

// Breaks: the page's Add not making the item in this room, or its own page's Person pick (loka-hcnlh.128) not moving it.
test('an item is added to the room, then put on the person', CASE, async () => {
  await shut();
  await button('Add a person or item').click();
  const item = 'items/item_1.json';
  await wrote(
    () => button('Item').click(),
    () => has(item) && yard(item).location?.room === 'start',
    'the item, in the room',
  );
  await find('item_1', 'item');
  await sheet(p).getByRole('button', { name: 'Person', exact: true }).click(); // the kind: no write
  await wrote(
    () => sheet(p).getByRole('button', { name: 'npc_1', exact: true }).click(), // a pick moves it at once
    () => yard(item).location.npc === 'npc_1',
    'the item reaches the person',
  );
  // Breaks (F6.2, loka-hcnlh.138): the move or its compile's reload sending the sheet back to the room
  await sheet(p).getByRole('heading', { name: 'item_1', exact: true }).waitFor();
});

// Breaks: an answer that cannot start a quest from the person's own page.
test('an answer starts a quest', CASE, async () => {
  await lands(
    () => contents('New quests'), // it asks for an item, so not before there is one
    () => has('quests/quest_1.json'),
    'the quest',
  );
  await find('npc_1', 'npc');
  await act('Placement: start').click(); // whichever part stood open
  await act('Conversations: 1').click();
  await act('More…').click();
  await act('Starts a quest').click(); // its field, with the quests to pick
  await lands(
    () => act('quest_1').click(),
    () => [1, 2, 3].some((n) => JSON.stringify(line(n)).includes('"accept":"quest_1"')),
    'the quest start',
  );
  assert.equal(await p.getByText('Playing the last good build').count(), 0, 'compiled'); // strip.tsx
});

// Breaks: Add…'s Mechanics shop not seeding an offer of what the person holds, priced in the resource;
// Trade not selling it for that price.
test('a shop is made with an offer and bought from in play', CASE, async () => {
  await opened('npcs/npc_1.json');
  await sheet(p).getByRole('button', { name: 'Add…', exact: true }).last().click(); // the root's, after any nested one
  await wrote(
    () => button(/^shop, needs/).click(),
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
  // Breaks (loka-hcnlh.136): New cutscene not playing on entering a room (on.entered)
  assert.ok(
    yard('scenes/cutscene_1.json').on.entered,
    JSON.stringify(yard('scenes/cutscene_1.json')),
  );
  const rule = 'reactions/reaction_1.json';
  await wrote(
    () => contents('New reactions'),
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
  await inPane(/^start, .*exits: east to room_1/).waitFor();
  assert.equal(await p.getByText('Playing the last good build').count(), 0, 'compiled'); // strip.tsx
});

test.after(() => p?.close());
