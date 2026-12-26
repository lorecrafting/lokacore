// The Build sheet stack's Close and jumps (docs/system/book-ui.md#author-mode, Sheets; loka-hcnlh.159):
// Close shuts every sheet, a jump replaces the top one. Back and the stack's order: build.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createElement } from 'react';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins Build.tsx draws with
import { BUILD, swapped } from './build/build.ts';

const store = () => {
  const m = new Map<string, string>();
  return {
    getItem: (k: string) => m.get(k) ?? null,
    setItem: (k: string, v: string) => void m.set(k, v),
  };
};

// Breaks: a jump (Find, Referred to by, a palette pick) pushing a child, so Back returns to the
// sheet jumped from rather than its parent, or jumping to a sheet already lower in the stack
// adding a second copy rather than popping back to it (loka-hcnlh.159).
test('a jump replaces the top sheet; to a sheet in the stack it pops back there', () => {
  const b = { on: true, sheets: ['contents', 'room:hall'], at: { contents: 50, 'room:hall': 300 } };
  assert.deepEqual(swapped(b, 'def:rooms/loft.json'), {
    on: true,
    sheets: ['contents', 'def:rooms/loft.json'],
    at: { contents: 50 },
  });
  assert.deepEqual(swapped({ on: true }, 'room:hall').sheets, ['room:hall']);
  assert.deepEqual(swapped(b, 'contents').sheets, ['contents']);
  assert.equal(swapped(b, 'room:hall'), b);
});

// Breaks: Close shutting only the top sheet (wired as Back), Close missing from a phone's sheet over another, standing
// beside a Back that already leads to the page or beside the page itself, a reload bringing the closed sheets back, or the focus left inside the gone sheet (loka-hcnlh.159).
test('Close shuts every sheet back to the page, and a reload keeps them shut', async () => {
  const { Strip, install, open, sheets } = await import('./build/Build.tsx');
  const { WIDE } = await import('./build/pane.tsx');
  for (const k of 'abc') sheets[k] = { title: () => k.toUpperCase(), body: () => k };
  let focused = 0;
  const s = store();
  s.setItem(BUILD, '{"on":true}');
  Object.defineProperty(globalThis, 'localStorage', { value: s, configurable: true });
  const opener = { focus: () => focused++ };
  Object.assign(globalThis, { document: { activeElement: opener }, addEventListener() {} });
  install({ seen: new Map(), said: new Map(), redraw() {}, api: async () => [200, { map: [] }] });
  try {
    const dialog = () => nodes(Strip({ children: 'book' })).find((n) => n.props?.role === 'dialog');
    for (const k of 'abc') (open(k), Object.assign(document, { activeElement: {} })); // focus inside a sheet
    assert.deepEqual(JSON.parse(s.getItem(BUILD)!).sheets, ['a', 'b', 'c']);
    const close = () => nodes(dialog()).find((n) => n.props?.children?.props?.children === 'Close');
    Object.assign(globalThis, { innerWidth: WIDE });
    assert.ok(close(), 'beside the page too, the pane is only there while asked for');
    Object.assign(globalThis, { innerWidth: 390 });
    close().props.onPress();
    assert.equal(dialog(), undefined);
    assert.equal(
      JSON.parse(s.getItem(BUILD)!).sheets,
      undefined,
      'no sheet comes back on a reload',
    );
    await new Promise((r) => setTimeout(r));
    assert.equal(focused, 1, 'the focus returns to what opened the first sheet');
    open('a');
    assert.equal(close(), undefined, 'one sheet: Back is the way to the page');
  } finally {
    Object.assign(globalThis, { document: undefined, innerWidth: undefined });
  }
});

// Breaks (audit 2026-12-25, findings 11 and 14): a page blank while its file is read, or saying so once it is drawn; a person with no
// name yet titled by their key; one just made said to be gone until the game has it.
test('a page being read says so; a new person is called one', async () => {
  const { sheets } = await import('./build/build.ts');
  const { Frame } = await import('./build/sheet.tsx');
  let body: unknown = [undefined, [null, false]];
  sheets.slow = { title: () => 'Slow', body: () => body as never };
  const frame = { under: undefined, page: 'Inn', scrolled() {}, back() {}, close() {} };
  const says = () =>
    nodes(Frame({ id: 'slow:x', ...frame })).some((n) => n.props?.children === 'Loading…');
  assert.ok(says());
  body = [createElement('head', { key: 'inspected' }), undefined];
  assert.ok(says(), 'its head alone is no page');
  // Breaks (loka-mgcff.11): the kind of thing a long page is, scrolled away from its title; the page without its words.
  body = [body, 'The words.'];
  const all = nodes(Frame({ id: 'slow:x', ...frame }));
  const scrolled = nodes(all.find((n) => n.type === 'ScrollView'));
  const heads = (of: { type: unknown }[]) => of.filter((n) => n.type === 'head').length;
  assert.deepEqual([heads(all), heads(scrolled)], [1, 0]);
  assert.ok(scrolled.some((n) => [n.props?.children].flat(9).includes('The words.')));
  for (body of [[undefined, 'The words.'], null, [null, false]])
    assert.ok(!says(), 'drawn, or nothing');
  await import('./build/thing.tsx');
  const { known } = await import('./build/known.ts');
  known.story = {} as never; // come, and neither is in it
  const titles = () => [sheets.npc!.title('npc_1'), sheets.item!.title('item_1')];
  assert.deepEqual(titles(), ['npc 1', 'item 1'], 'taken back');
  assert.ok(
    nodes(sheets.npc!.body('npc_1')).some((n) => /^Not in the game now/.test(n.props?.children)),
  );
  // just made: a message of the Hold's comes before the compile, and no /story lists it yet
  const { keptOpen } = await import('./build/roomedit.tsx');
  const { story } = await import('./build/room.tsx');
  const { unborn } = await import('./build/map.tsx');
  const made = () =>
    keptOpen(
      () => {},
      'npc:npc_1',
      async () => {},
    );
  const seen = () => ((body = sheets.npc!.body('npc_1')), [sheets.npc!.title('npc_1'), says()]);
  const told = async (nodes: object[]) => {
    story(
      async () => [200, { graph: { nodes } }],
      () => {},
      () => {},
    );
    await new Promise(setImmediate);
  };
  await made();
  await told([]);
  assert.deepEqual([seen(), titles()[1]], [['New person', true], 'item 1']);
  known.said = [{ severity: 'warning' }];
  assert.ok(says(), 'a warning compiles');
  known.said = [{ severity: 'error' }];
  assert.deepEqual(seen(), ['npc 1', false], 'refused: see Checks');
  known.said = [];
  unborn();
  assert.deepEqual(seen(), ['npc 1', false], 'its Undo');
  await made();
  await told([{ kind: 'npc', ref: 'w@1:npc/npc_1' }]);
  await told([]);
  assert.deepEqual(seen(), ['npc 1', false], 'listed once, then gone');
  known.files = { 'w@1:npc/npc_1': 'npcs/npc_1.json', 'w@1:item/item_1': 'items/item_1.json' };
  known.nodes = ['npc', 'item'].map((kind) => ({ kind, ref: `w@1:${kind}/${kind}_1` }));
  assert.deepEqual(titles(), ['New person', 'New item']);
  for (const [first, waits] of [
    [undefined, true],
    [[], false],
  ] as const) {
    known.first = () => first as never;
    body = sheets.npc!.body('npc_1');
    assert.equal(says(), waits, 'one that cannot be read does not load for ever');
  }
});
