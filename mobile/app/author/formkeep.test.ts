// Web reloads the page on each compiled write (App.tsx): the generic form's open blocks, drafts and
// focused field come back (formwrite.ts, loka-hcnlh.102 F19, loka-hcnlh.106).
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import '../book/__tests__/combat-book.test.ts'; // registers the .tsx loader

type Form = typeof import('./build/formwrite.ts');
/** A page load of world `id`: its own copy of the module, which reads sessionStorage afresh. */
async function loaded(query: string, id = 'farm') {
  const form = (await import(`./build/formwrite.ts?${query}`)) as Form;
  form.plays(id);
  return form;
}

test('the open blocks, drafts and focused field outlive a page reload', async () => {
  const stored = new Map<string, string>();
  const hides: (() => void)[] = [];
  Object.assign(globalThis, {
    sessionStorage: {
      getItem: (k: string) => stored.get(k) ?? null,
      setItem: (k: string, v: string) => stored.set(k, v),
    },
    addEventListener: (type: string, f: () => void) => type === 'pagehide' && hides.push(f),
  });
  const page = (n: number) => loaded(`page=${n}`);
  const before = await page(1);
  const hide = hides.at(-1)!; // page 1's
  before.opened.add('npcs/warden.json:["daily_schedule"]');
  before.still('npcs/warden.json:["name"]', 'Warden');
  before.still('npcs/warden.json:["title"]', 'the warden');
  before.typeIn('npcs/warden.json:["name"]', 'npcs/warden.json:["name"]', 'Ward');
  before.focusing('npcs/warden.json:["name"]', () => {}).onFocus();
  hides.forEach((f) => f());
  const after = await page(2);
  assert.deepEqual([...after.opened], ['npcs/warden.json:["daily_schedule"]']);
  assert.deepEqual([...after.drafts], [['npcs/warden.json:["name"]', 'Ward']]);
  // Breaks: a draft forgets the words it was typed over, and is written over others unasked (theirs.tsx)
  assert.deepEqual([...after.over], [['npcs/warden.json:["name"]', 'Warden']]);
  assert.equal(after.focusing('npcs/warden.json:["name"]', () => {}).autoFocus, true);
  assert.equal(after.focusing('npcs/warden.json:["title"]', () => {}).autoFocus, false);
  let wrote = 0;
  after.focusing('npcs/warden.json:["name"]', () => wrote++).onBlur(); // left: written, not refocused
  hides.forEach((f) => f());
  assert.equal(wrote, 1);
  assert.equal((await page(3)).focusing('npcs/warden.json:["name"]', () => {}).autoFocus, false);
  // Breaks: a new shop's sheet not scrolled to the shop, whose write reloads the page before it is drawn;
  // or a field already scrolled to pulling the sheet back on every later reload.
  before.aimAt('npcs/warden.json', ['shop']);
  hide();
  const fresh = await page(4);
  assert.deepEqual(fresh.aim, { key: 'npcs/warden.json:["shop"]', due: true });
  before.aim.due = false; // scrolled to
  hide();
  assert.equal((await page(5)).aim.key, '');
});

// Breaks (audit F4.5): the reload a write causes wiping its Saved, so on web the author never sees it;
// or a Saved past its 2 s brought back, or one still shown after them (no redraw scheduled on the reload).
test("a write's Saved outlives the reload it causes, for the rest of its 2 s", async (t) => {
  const page = (n: number) => loaded(`saved=${n}`);
  const hides: (() => void)[] = [];
  const stored = new Map<string, string>();
  Object.assign(globalThis, {
    sessionStorage: {
      getItem: (k: string) => stored.get(k) ?? null,
      setItem: (k: string, v: string) => stored.set(k, v),
    },
    addEventListener: (type: string, f: () => void) => type === 'pagehide' && hides.push(f),
  });
  (await page(1)).wrote('rooms/hut.json:["name"]');
  hides.splice(0).forEach((f) => f());
  const { known } = await import('./build/known.ts');
  let redraws = 0;
  known.redraw = () => void redraws++;
  mock.timers.enable({ apis: ['setTimeout', 'Date'], now: Date.now() });
  t.after(() => mock.timers.reset());
  const after = await page(2);
  assert.equal(after.isSaved('rooms/hut.json:["name"]'), true);
  assert.equal(after.isSaved('rooms/hut.json:["description"]'), false);
  mock.timers.tick(1000);
  assert.equal([redraws, after.isSaved('rooms/hut.json:["name"]')].join(), '0,true');
  mock.timers.tick(1000);
  assert.equal(
    [redraws, after.isSaved('rooms/hut.json:["name"]')].join(),
    '1,false',
    'redrawn at 2 s',
  );
});

// Breaks: a switch of world, or a reload while the page still shows the world left (its server already
// the next one's), dropping typed words or showing or storing them in a world with the same files.
test('typed words come back in the world they were typed in, and in no other', async () => {
  const hides: (() => void)[] = [];
  const stored = new Map<string, string>();
  Object.assign(globalThis, {
    sessionStorage: {
      getItem: (k: string) => stored.get(k) ?? null,
      setItem: (k: string, v: string) => stored.set(k, v),
    },
    addEventListener: (type: string, f: () => void) => type === 'pagehide' && hides.push(f),
  });
  const hide = () => hides.splice(0).forEach((f) => f());
  const [NAME, HALL] = ['text.json:["name"]', 'room.hall.description'];
  const holds = (f: Form) => [f.drafts.get(NAME), f.lines.get(HALL), f.opened.has(NAME)];
  const typed = ['Farm', 'farm words', true];
  const none = [undefined, undefined, false];
  const farm = await loaded('world=1');
  farm.serves('farm');
  farm.drafts.set(NAME, 'Farm');
  farm.lines.set(HALL, 'farm words');
  farm.opened.add(NAME);
  farm.plays('mill'); // a hot update with the next world's build: the page still shows the farm
  farm.serves('mill'); // a late answer of the next world's server
  assert.deepEqual(holds(farm), typed);
  hide();
  // the reload comes before the mill compiles: the farm's Book, its server the mill's
  const between = await loaded('world=2');
  assert.deepEqual(holds(between), typed);
  between.serves('mill');
  assert.deepEqual(holds(between), [undefined, 'farm words', false]); // the sheets are the mill's
  between.drafts.set(NAME, 'Mill');
  hide();
  const mill = await loaded('world=3', 'mill');
  assert.deepEqual(holds(mill), ['Mill', undefined, false]);
  hide();
  assert.deepEqual(holds(await loaded('world=4')), typed);
  assert.deepEqual(holds(await loaded('world=5', 'well')), none);
});

// Break (loka-kl6f7): two saves of one field wait as the page goes, the first lands: the author's own words are asked about as
// another's. Or another's are not. Or the first was refused, and its words are kept as typed over the second's.
test('of two saves cut off, neither is taken for another program’s words', async () => {
  const hides: (() => void)[] = [];
  const stored = new Map<string, string>();
  Object.assign(globalThis, {
    sessionStorage: {
      getItem: (k: string) => stored.get(k) ?? null,
      setItem: (k: string, v: string) => stored.set(k, v),
    },
    addEventListener: (type: string, f: () => void) => type === 'pagehide' && hides.push(f),
  });
  const KEY = 'npcs/warden.json:["name"]';
  const cut = () => new Promise<boolean>(() => {});
  for (const [n, asked] of [
    ['left', [false, false, true]],
    ['typed on', [false, false, true]],
    ['the first refused', [false, true, true]], // which never was the file's
  ] as const) {
    const page = await loaded(`cut=${n}`);
    page.still(KEY, 'Warden');
    if (asked[1]) page.keep(KEY, 'Ward', KEY, 'Warden');
    else void page.sends(cut(), { key: KEY, v: 'Ward', was: 'Warden' });
    if (n !== 'typed on') void page.sends(cut(), { key: KEY, v: 'Wardress', was: 'Warden' });
    else page.typeIn(KEY, KEY, 'Wardress');
    hides.splice(0).forEach((f) => f());
    const asks = [];
    for (const now of ['Warden', 'Ward', 'Theirs']) {
      const after = await loaded(`cut=${n} ${now}`);
      after.still(KEY, now);
      assert.equal(after.drafts.get(KEY), 'Wardress');
      asks.push(after.elsewhere(KEY, now));
    }
    assert.deepEqual(asks, asked, n);
    stored.clear();
  }
});

// Break (loka-kl6f7, `keep`): two saves of a field are refused, and the box goes back to the first one's words.
test('of two saves refused, the later words are kept', async () => {
  const page = await loaded('refused');
  const KEY = 'a.json:["name"]';
  page.still(KEY, 'a');
  for (const v of ['b', 'c']) page.keep(KEY, v, KEY, 'a');
  assert.equal(page.drafts.get(KEY), 'c');
});

// Break (loka-kl6f7): the first of two saves went through as the page read it, and the second, waiting, is still one over the words before.
test('a save that waits is over the words of the one before it', async () => {
  const page = await loaded('waits');
  const [KEY, s] = ['a.json:["name"]', { key: 'a.json:["name"]', v: 'c', was: 'a' }];
  page.still(KEY, 'a');
  void page.sends(new Promise<boolean>(() => {}), s);
  page.mine(KEY, 'a', 'b');
  assert.equal(s.was, 'b');
});

// Break (loka-kl6f7, `still`): a field's words typed back in one of its two boxes, the other keeps the letters taken out.
test('words typed back in one box are back in the field’s other', async () => {
  const page = await loaded('two boxes');
  const [KEY, OTHER] = ['a.json:["name"]', 'a.json:["name"] sheet'];
  const both = () => [KEY, OTHER].map((b) => page.still(b, 'abc', KEY));
  both();
  page.typeIn(KEY, KEY, 'abcd');
  const [, other] = both();
  page.typeIn(KEY, KEY, 'abc');
  assert.notEqual(both()[1], other, 'made anew');
});
