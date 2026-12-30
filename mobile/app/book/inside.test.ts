// An open container's contents on their own page (book-ui.md Item details and Take/Drop; loka-mo0p).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { book, bundle } from './__tests__/polish-book.test.ts';
import { routes } from '../stories/routes.ts';
import { LABEL } from './labels.ts';
import { pagesAfter } from './model.ts';
import { restoredItemPages } from './item-pages.ts';

// after the harness registers its .tsx loader
const { firstPages, openTurn, resultPages } = await import('./updates.ts');
const { authorSeam } = await import('./Text.tsx');
const showcase = bundle('toolbox_showcase_hash');
// The Farm Yard's seed sack, opened: one turnip seed inside.
const openSack = () => {
  const h = book(showcase);
  for (const step of [...routes['item-too-heavy']!, 'Open a seed sack'])
    typeof step === 'function' ? step(h as never) : h.tap(step as string);
  return h;
};

// Breaks: an accepted Open stays on the item page, the item page lists the contents itself
// again, a row opens no item page, the item's Leave skips the list, or the Inside foot is a local
// Close that leaves the lid open instead of the sack's own Close (loka-2qk5).
test('an accepted Open turns to the contents page; its foot closes the lid', () => {
  const h = openSack();
  const sack = h.stack.at(-2)!;
  const id = (sack as { id: string }).id;
  assert.deepEqual(h.stack.at(-1), { kind: 'inside', id });
  assert.ok(h.text().includes(LABEL.inside));
  assert.ok(!h.labels().includes(LABEL.close), 'no local Close beside the lid');
  h.tap('A turnip seed, open');
  assert.equal(h.stack.at(-1)!.kind, 'thing');
  h.tap(LABEL.leave);
  assert.equal(h.stack.at(-1)!.kind, 'inside');
  h.tap('Close a seed sack');
  assert.deepEqual(h.stack, [sack]);
  const [opened, closed] = h.p.screen().detail(id);
  assert.ok(opened && closed && h.text().includes(opened) && h.text().includes(closed));
  assert.ok(!h.text().includes(LABEL.inside), 'the item page draws no Inside list');
  assert.deepEqual(h.labels(), ['Open a seed sack', LABEL.leave]);
  h.unmount();
  h.sql.close();
});

// Breaks: the Inside page offers no Put card for a held item, offers one for the item already
// inside, or a Put pressed there leaves the page (loka-2qk5).
test("the Inside page puts a held item in with the item page's own Put", () => {
  const h = book(showcase);
  const steps = routes['item-inside']!;
  for (const step of steps.slice(0, -1))
    typeof step === 'function' ? step(h as never) : h.tap(step as string);
  const inside = h.stack.at(-1)!;
  assert.equal(inside.kind, 'inside');
  h.tap('Put a loaf in a seed sack');
  assert.deepEqual(h.stack.at(-1), inside);
  assert.ok(h.labels().includes('A loaf, open'));
  assert.ok(h.labels().includes('Put a waterskin in a seed sack'));
  assert.ok(!h.labels().some((l) => l.startsWith('Put a loaf')));
  h.unmount();
  h.sql.close();
});

// Breaks: an accepted press on an already-open container's page (its first target the container)
// stacks a second Inside page; only an Open that opens it turns there.
test('a press on an already-open container stacks no Inside page', () => {
  const h = openSack();
  const id = (h.stack.at(-2) as { id: string }).id;
  const view = h.p.screen().view;
  const next = [{ kind: 'thing' as const, id }];
  assert.deepEqual(openTurn(next, id, view, view), next);
  h.unmount();
  h.sql.close();
});

// Breaks: an emptied open container hides Look inside, or its page draws a bare title.
test('an empty open container still looks inside, and says there is nothing', () => {
  const h = openSack();
  h.tap('A turnip seed, open');
  h.tap('Take a turnip seed');
  h.tap('seed sack, open');
  h.tap(LABEL.lookInside);
  assert.ok(h.text().includes(LABEL.nothingInside));
  h.unmount();
  h.sql.close();
});

// Breaks: the contents page outlives its closed lid or the room, as other details do not.
test('a closed lid or a room change clears the contents page', () => {
  const h = openSack();
  const stack = h.stack;
  const view = h.p.screen().view;
  const id = (stack.at(-1) as { id: string }).id;
  const closed = structuredClone(view);
  const sack = closed.entities.find((e) => e.id === id)!;
  Object.assign(sack, { state: 'closed', contents: [] });
  assert.deepEqual(pagesAfter(stack, view, closed), stack.slice(0, -1));
  assert.deepEqual(pagesAfter(stack, view, view), stack);
  const moved = structuredClone(view);
  moved.place = { ...moved.place, id: 'elsewhere' };
  assert.deepEqual(pagesAfter(stack, view, moved), []);
  h.unmount();
  h.sql.close();
});

// Breaks: a corpse Take that leaves items behind drops the Inside page the player took from.
test('a corpse Take with items left returns to its Inside page', () => {
  const corpse = { id: 'c', name: 'corpse', contents: [] };
  const view = {
    place: { id: 'p' },
    entities: [corpse, { id: 'tooth', name: 'tooth', container_id: 'c' }],
    inventory: [{ id: 'ear', name: 'ear' }],
  };
  const stack = [
    { kind: 'thing', id: 'c' },
    { kind: 'inside', id: 'c' },
    { kind: 'thing', id: 'ear' },
  ] as const;
  const screen = { returnWorld: false, returnDetail: 'c', view } as never;
  assert.deepEqual(resultPages([...stack], screen), stack.slice(0, 2));
});

// Breaks: a Drop from Contents › Inventory › item clears to World instead of the section, which
// Back would reach (loka-8lpm); a World-opened Drop stays put; or another item result (Give, a
// pick) stops on the section instead of World.
test('a Drop returns to its Contents section, else World', () => {
  const view = { place: { id: 'p' }, entities: [], inventory: [] };
  const screen = (returnWorld: unknown) => ({ returnWorld, view }) as never;
  const section = [{ kind: 'contents' }, { kind: 'carrying' }] as const;
  const item = [...section, { kind: 'thing', id: 'ear' }] as const;
  assert.deepEqual(resultPages([...item], screen('section')), section);
  assert.deepEqual(resultPages([{ kind: 'thing', id: 'ear' }], screen('section')), []);
  assert.deepEqual(resultPages([...item], screen(true)), []);
});

// Breaks: a cold reopen of a Read skips the holder's Inside or Look page, or opens Inventory with no
// Contents beneath it, so Back lands on World (loka-aqnc).
test("a restored Read sits under Contents, Inventory and its holder's Inside or Look page", () => {
  const read = [{ action_key: 'read' }];
  const view = (kind: string) => ({
    entities: [
      { id: 'h', kind, contents: [] },
      { id: 'b', container_id: 'h', actions: read },
    ],
    inventory: [],
  });
  const pages = (kind: string) =>
    restoredItemPages(view(kind) as never, (id) => (id === 'b' ? ['text'] : []));
  for (const kind of ['npc', 'item'])
    assert.deepEqual(pages(kind), [
      { kind: 'contents' },
      { kind: 'carrying' },
      { kind: 'thing', id: 'h' },
      { kind: 'inside', id: 'h' },
      { kind: 'thing', id: 'b' },
    ]);
});

// Breaks: a person's Look page (loka-aqnc) closes on any turn while they carry nothing, as an
// emptied container's Inside page does, or stays after the person goes.
test("a person's Look page stays with them, carrying or not", () => {
  const view = (...entities: object[]) => ({ place: { id: 'p' }, entities, inventory: [] });
  const look = [
    { kind: 'thing', id: 'n' },
    { kind: 'inside', id: 'n' },
  ] as const;
  const nell = { id: 'n', kind: 'npc' };
  const before = view(nell) as never;
  assert.deepEqual(pagesAfter([...look], before, view(nell) as never), look);
  assert.deepEqual(pagesAfter([...look], before, view() as never), []);
});

// Breaks: Build's reload opening on the room, not the item it was on; on an item no longer here; or over a page the
// game itself restores.
test('the first page is the item Build was on, while it can be read and nothing else is open', () => {
  const h = book(showcase);
  for (const step of routes['item-too-heavy']!)
    typeof step === 'function' ? step(h as never) : h.tap(step as string);
  const s = h.p.screen();
  const sack = s.view.entities.find((e) => e.kind === 'item')!.id;
  try {
    assert.deepEqual(firstPages(s), []);
    authorSeam.reopen = () => sack;
    assert.deepEqual(firstPages(s), [{ kind: 'thing', id: sack }]);
    const title = { ...s, view: { ...s.view, chapter: {} as never } };
    assert.deepEqual(firstPages(title), [{ kind: 'chapter' }], "the game's own comes first");
    // Breaks: a closed save opens on its last chapter's title, not its Chronicle.
    const closed = { ...s, view: { ...title.view, closed: { afterword: [] } } };
    assert.deepEqual(firstPages(closed), []);
    authorSeam.reopen = () => 'gone';
    assert.deepEqual(firstPages(s), []);
  } finally {
    delete authorSeam.reopen;
  }
});
