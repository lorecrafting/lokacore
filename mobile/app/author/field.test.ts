// size: allow 700, a cut page’s caption, the phone field tests, the Checks refusal (shown, cleared) and the name-or-title pencil cases join the field seam’s harness
// Build's in-place field (docs/system/book-ui.md#author-mode; slice 1.3): a room description's
// line opens its field through the Book seam. The server's /line and /edit: kernel/ts/test/author.test.ts.
import assert from 'node:assert/strict';
import { mock, test } from 'node:test';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins
import { BUILD } from './build/build.ts';
import { bind, tagged } from './prose_rules.ts';

const KEY = 'room.loft.description';
const LINKED = 'A low loft. A [hearth](hearth) smokes.';
const seen = new Map<string, string>();
const said = new Map<string, string>();
const sent: [string, any][] = []; // every request the page makes, hold included
let answers: [number, unknown][] = []; // the next /line and /edit answers, in order
let map: object[] = []; // /story's rooms
const hearth = () => {};
const tick = () => new Promise((r) => setTimeout(r));
const edits = () => sent.filter(([path]) => path === '/__author/edit').map(([, b]) => b);

Object.assign(globalThis, {
  localStorage: { getItem: (k: string) => (k === BUILD ? '{"on":true}' : null), setItem() {} },
  addEventListener() {},
  fetch: async (path: string, init?: { body: string }) => {
    if (path === '/__author/story') return { status: 200, json: async () => ({ map }) };
    if (path === '/__author/todo') return { status: 200, json: async () => [] }; // Checks' files
    sent.push([path.split('?')[0], init && JSON.parse(init.body)]);
    const [status, body] = /^\/__author\/(hold|templates)/.test(path)
      ? [200, null]
      : answers.shift()!;
    return { status, json: async () => body };
  },
});
const build = await import('./build/Build.tsx');
const { RoomPage } = await import('../book/Body.tsx');
const { line: seamLine, shut } = await import('./build/field.tsx');
const { keptLine } = await import('./build/linedraft.ts');
const api = async (path: string, body?: object): Promise<[number, any]> => {
  const r = await fetch(`/__author${path}`, body && { method: 'POST', body: JSON.stringify(body) });
  return [r.status, await r.json()];
}; // page.ts's, which panel.tsx hands in
build.install({ seen, said, redraw() {}, api });

/** The room page as the author preview draws it: panel.tsx's played().text binds each line. */
function page(description: string, title = 'Loft') {
  const text = (key: string) => {
    const words = key === KEY ? description : title;
    const shown = tagged(key, words);
    bind(seen, shown, key);
    said.set(key, words);
    said.set('room.cellar.description', undefined as any); // a key the cartridge has no words for
    return shown;
  };
  const view = {
    place: { title: { key: 'room.loft.title' }, description: { key: KEY } },
    exits: [],
    entities: [],
    inventory: [],
    actions: [],
    notices: [],
  };
  return nodes(
    RoomPage({
      view,
      text,
      log: [],
      g: { place: [], door: () => [] },
      press() {},
      open() {},
      links: new Map([['hearth', hearth]]),
    } as any),
  );
}
const line = (drawn: any[]) => drawn.find((n) => n.props?.accessibilityLabel?.endsWith(', edit'));
const field = (drawn: any[]) => drawn.find((n) => n.type === 'TextInput');
const at = (words: string) => ({ file: 'world/loft.md', line: 4, was: words, words });
/** How often the line took the focus as it was drawn again, where nothing had it. */
async function redrawn(description: string) {
  let times = 0;
  const { ref } = line(page(description)).props;
  ref({ focus: () => times++ });
  for (let i = 0; i < 3; i++) await tick();
  ref(null);
  return times;
}
async function opened(description: string, answer: object) {
  answers = [[200, answer]];
  line(page(description)).props.onPress();
  await tick();
  return field(page(description));
}

// Breaks: the field seeded with the drawn words (links stripped), so any save deletes the
// `[hearth](hearth)` link; Enter not sending /edit with the line's file, line and old words; a link tap
// opening the field instead of playing.
test('a tap opens the source words in place, Enter sends them, links still play', async () => {
  const drawn = page(LINKED);
  const link = drawn.find((n) => n.props?.accessibilityLabel === 'hearth, open');
  assert.equal(link.props.onPress, hearth, 'the link no longer plays in Build');
  const whole = page('[hearth](hearth)'); // a link that is the whole description: its words name the key
  const only = whole.find((n) => n.props?.accessibilityLabel === 'hearth, open');
  assert.equal(
    only.props.onPress,
    hearth,
    'a link that is its whole line edits instead of playing',
  );
  assert.equal(line(drawn).props.accessibilityLabel, 'A low loft. A hearth smokes., edit');
  const key = (target: object) => ({
    key: 'Enter',
    target,
    currentTarget: {},
    preventDefault() {},
  });
  line(drawn).props.onKeyDown(key({})); // Enter on the link inside bubbles to its line
  assert.equal(sent.length, 0, "a link's Enter opens the field too");
  const input = await opened(LINKED, at(LINKED));
  assert.equal(input.props.defaultValue, LINKED);
  input.props.onFocus();
  input.props.onChangeText('A high loft. A [hearth](hearth) smokes.');
  answers = [[200, { id: 1 }]];
  input.props.onSubmitEditing();
  await tick();
  assert.deepEqual(edits(), [
    { ...at(LINKED), words: 'A high loft. A [hearth](hearth) smokes.', key: KEY },
  ]);
  assert.equal(field(page(LINKED)), undefined, 'the field stays open after a save');
  sent.length = 0;
});

// Breaks: a field left open (a notice, then a page change) refusing every later tap; Build
// turned off leaving the field open; an emptied field writing a blank line instead of its notice.
test('a field left open blocks nothing', async () => {
  const press = line(page(LINKED)).props.onPress;
  const input = await opened(LINKED, at(LINKED));
  input.props.onFocus();
  input.props.onChangeText('');
  input.props.onSubmitEditing(); // the "Empty." notice keeps it open
  assert.match(JSON.stringify(page(LINKED)), /Nothing is written here now\./, 'no notice');
  input.props.onBlur();
  await tick();
  assert.deepEqual(edits(), [], 'an emptied field wrote a blank line');
  sent.length = 0;
  answers = [[200, at('A cold loft.')]];
  press(); // the same line drawn again, as on a page that no longer shows the field
  await tick();
  assert.equal(
    field(page(LINKED)).props.defaultValue,
    'A cold loft.',
    'the stale field refused the tap',
  );
  shut();
  assert.equal(field(page(LINKED)), undefined, 'Build off left the field open');
  sent.length = 0;
});

// Breaks: Enter or Space on the line itself, or a line with an empty child, opening nothing; a
// refusal's own words or an unwritten line's first words lost; Esc leaving a field that a blur saves; a field shut by a key
// leaving the focus on nothing, or one left by a press taking it from the page.
test('keys, refusals and Esc on the field', async () => {
  const drawn = page('A low loft.');
  assert.ok(!JSON.stringify(line(drawn).props.style).includes('border'), 'a written line is ruled');
  const self = {};
  for (const key of ['Enter', ' ']) {
    answers = [[200, at('A low loft.')]];
    line(drawn).props.onKeyDown({ key, target: self, currentTarget: self, preventDefault() {} });
    await tick();
    assert.ok(field(page('A low loft.')), `${JSON.stringify(key)} on the line opened nothing`);
    shut();
  }
  assert.ok(
    seamLine({ children: [null, 'A low loft.'] } as any).onPress,
    'an empty child broke the line',
  );
  answers = [[404, 'a choice label has no line']];
  line(drawn).props.onPress();
  await tick();
  assert.match(JSON.stringify(page('A low loft.')), /scene card/, "the refusal's reason was lost");
  const input = await opened('A low loft.', at('A low loft.'));
  input.props.onChangeText('A bare loft.');
  answers = [[500, 'no such file']];
  input.props.onSubmitEditing();
  await tick();
  assert.match(JSON.stringify(page('A low loft.')), /no such file/, "the server's words were lost");
  const pressed: string[] = [];
  const keyPress = (key: string, shiftKey = false) =>
    input.props.onKeyPress({
      nativeEvent: { key, shiftKey },
      preventDefault: () => pressed.push(key),
    });
  keyPress('Enter', true);
  keyPress('A', true);
  assert.ok(field(page('A low loft.')), 'Shift+Enter closed the field');
  keyPress('Escape');
  assert.deepEqual(pressed, ['Enter'], 'Shift+Enter broke the line, or another key was swallowed');
  input.props.onBlur();
  await tick();
  assert.equal(edits().length, 1, 'a blur after Esc saved');
  assert.equal(await redrawn('A low loft.'), 1, 'Esc left the focus on nothing');
  const blank = await opened('~', at('~'));
  blank.props.onChangeText('Rain falls.');
  answers = [[200, { id: 3 }]];
  blank.props.onSubmitEditing();
  await tick();
  assert.equal(
    edits().at(-1).words,
    'Rain falls.',
    "an unwritten line's first words were not sent",
  );
  assert.equal(await redrawn('Rain falls.'), 1, 'Enter left the focus on nothing');
  assert.equal(await redrawn('Rain falls.'), 0, 'a later draw took the focus');
  sent.length = 0;
});

// Breaks: a 409 overwriting the disk's line, Keep mine sending the stale old words (a second 409),
// or Take theirs writing anything.
test('a line changed on disk offers Keep mine and Take theirs', async () => {
  const theirs = at('A cold loft.');
  const conflicted = async () => {
    const input = await opened(LINKED, at(LINKED));
    input.props.onChangeText('Mine.');
    answers = [
      [409, null],
      [200, theirs],
    ];
    input.props.onSubmitEditing();
    await tick();
    const choices = page(LINKED).filter((n) => n.props?.accessibilityRole === 'button');
    return (label: string) => choices.find((n) => n.props.children === label).props.onPress();
  };
  (await conflicted())('Take theirs');
  assert.equal(field(page(LINKED)), undefined);
  assert.equal(edits().length, 1, 'Take theirs wrote');
  sent.length = 0;
  const choose = await conflicted();
  answers = [[200, { id: 2 }]];
  choose('Keep mine');
  await tick();
  assert.deepEqual(edits().at(-1), { ...theirs, words: 'Mine.', key: KEY });
  sent.length = 0;
});

// Breaks (ruling 9): an unwritten line showing the owner `~` or unruled, its field opening on `~`, or
// leaving it empty writing an empty line or refusing to close.
test('an unwritten line is a blank ruled line whose field opens empty', async () => {
  const on = line(page('~')).props;
  assert.ok(!/~/.test(JSON.stringify(on.children)) && /loka-line/.test(JSON.stringify(on.style)));
  assert.equal(on.accessibilityLabel, 'Unwritten description, edit');
  const input = await opened('~', at('~'));
  assert.equal(input.props.defaultValue, '');
  input.props.onSubmitEditing();
  await tick();
  assert.deepEqual(edits(), []);
  assert.equal(field(page('~')), undefined, 'an empty unwritten line stays open');
  sent.length = 0;
});

// Breaks: an unwritten link (a new person's name on the room page) showing `~` in Build or out of it
// (F5.1, ruling 9), losing its press or its rule.
test('an unwritten link is a blank captioned line that still plays, in Build and out of it', () => {
  const link = (drawn: any[]) => drawn.find((n) => n.props?.onPress === hearth);
  const on = link(page('A [~](hearth) smokes.'));
  assert.equal(on.props.children.props.children, 'name', 'the caption, no `~`');
  assert.equal(on.props.accessibilityLabel, 'Unwritten name, open');
  assert.ok(on.props.style.flat().some((s: any) => s?.borderBottomWidth)); // ruled
  button('✎').props.onPress(); // Build off
  const off = link(page('A [~](hearth) smokes.'));
  button('Build').props.onPress();
  assert.equal(off.props.children.props.children, 'name', 'out of Build too: the caption, no `~`');
  assert.equal(off.props.accessibilityLabel, 'Unwritten name, open'); // a Book link's name: it opens the thing
  assert.ok(off.props.style.flat().some((s: any) => s?.borderBottomWidth)); // ruled
});

// Breaks: a refused compile's line drawn like a confirmed one.
test('a line the compile refused carries the unconfirmed mark', () => {
  const marked = () => line(page('A low loft.')).props;
  assert.ok(!JSON.stringify(marked().style).includes('underline'));
  build.hear({ text: {}, said: [], unconfirmed: [{ key: KEY }] });
  assert.ok(JSON.stringify(marked().style).includes('underline'));
  assert.equal(marked().accessibilityLabel, 'A low loft., unconfirmed, edit');
  build.hear({ text: {}, said: [], unconfirmed: [] });
});

const strip = () => nodes(build.Strip({ children: 'book' }));
const button = (label: string) =>
  strip().find(
    (n) =>
      n.type === 'Pressable' &&
      [n.props.accessibilityLabel, n.props.children?.props?.children].includes(label),
  );
const shows = (words: string) => strip().some((n) => n.props?.children === words);
async function write(id: number, before = async () => {}) {
  const input = await opened(LINKED, at(LINKED));
  await before();
  input.props.onChangeText('A high loft.');
  answers = [[200, { id }]];
  input.props.onSubmitEditing();
  // Until the save closes the field, right after its Undo chip (an earlier chip may still show): a fixed
  // count of turns fell short under CI load (loka-2z6b0). Real setImmediate; a mocked-timer hop never ends.
  const end = performance.now() + 2000;
  while (field(page(LINKED)) && performance.now() < end) await new Promise((r) => setImmediate(r));
  assert.equal(field(page(LINKED)), undefined, 'the save never settled');
}

// Breaks: no Undo after a write, the chip going on a timer (it was five seconds) or not naming the
// write, Undo putting back the new words or another write's (its journal id), or a refused or unsent
// put-back passing silently.
test('a write offers Undo until the next; Undo puts the old words back or says why not', async () => {
  try {
    await write(7, async () => mock.timers.enable({ apis: ['setTimeout', 'Date'] }));
    mock.timers.tick(60_000);
    assert.ok(button('Undo edit'), 'the chip left on a timer');
  } finally {
    mock.timers.reset();
  }
  await write(8);
  sent.length = 0;
  answers = [[409, null]];
  button('Undo edit').props.onPress();
  await tick();
  const undos = sent.filter(([path]) => path === '/__author/undo').map(([, b]) => b);
  assert.deepEqual(undos, [{ id: 8, key: KEY, words: LINKED }]);
  assert.equal(button('Undo edit'), undefined, 'the chip stays after it was pressed');
  assert.ok(shows('loft changed since; not undone.'));
  answers = [[200, null]];
  button('Open source').props.onPress();
  await tick();
  assert.deepEqual(sent.at(-1), ['/__author/open', { key: KEY, words: LINKED }]);
  await write(9);
  answers = [[200, null]];
  button('Undo edit').props.onPress();
  await tick();
  assert.ok(!shows('loft changed since; not undone.'), 'a put-back said it failed');
  await write(10);
  const { fetch } = globalThis;
  globalThis.fetch = async () => Promise.reject(new TypeError('the server is down'));
  button('Undo edit').props.onPress();
  await tick();
  globalThis.fetch = fetch;
  assert.ok(shows('loft changed since; not undone.'), 'a put-back the server never got');
  sent.length = 0;
});

// Breaks: the badge or its sheet shown outside Build, a row going nowhere or to the wrong line (a key on
// this page not opening its field, one elsewhere or with no field not opening its source, a refusal
// opening the code editor), a file-less refusal posing as a link, the sheet left covering the field it opened,
// or an empty sheet drawn blank and transparent over the Book (it eats every tap).
test('Checks: the badge opens the list, each row goes to its line', async () => {
  build.hear({
    text: {},
    said: [],
    diagnostics: [{ rel: 'world/loft.md', words: 'bad' }],
    unconfirmed: [{ key: KEY, at: 'world/loft.md:4' }],
    placeholders: { 'room.cellar.description': 'world/cellar.md:4' },
  });
  const BADGE = 'Checks 3'; // the chip counts; the kinds are the sheet's title
  const rows = () => strip().filter((n) => /^(refused|odd|todo) /.test(n.key ?? ''));
  const names = () => rows().flatMap((r) => nodes(r).find((n) => n.props?.onPress) ?? []);
  const row = (at: string) =>
    nodes(rows().find((r) => r.key === at)).find((n) => n.props?.onPress) as any;
  page(LINKED); // binds KEY on this page
  assert.deepEqual(button(BADGE).props.accessibilityState, { selected: false });
  button(BADGE).props.onPress();
  assert.deepEqual(button(BADGE).props.accessibilityState, { selected: true });
  assert.ok(
    shows('Checks · 1 refused · 1 not confirmed · 1 unwritten'),
    'the sheet lost the kinds',
  );
  answers = [[200, at(LINKED)]];
  row(`odd ${KEY}`).props.onPress();
  await tick();
  assert.equal(field(page(LINKED))?.props.defaultValue, LINKED, 'the row did not open its field');
  assert.equal(rows().length, 0, 'the sheet covers the field');
  shut();
  build.hear({
    text: {},
    said: [],
    diagnostics: [{ rel: 'world/loft.md', words: 'bad' }, { words: 'no start room' }],
    unconfirmed: [{ key: 'room.loft.name', at: 'world/loft.md:2' }],
    placeholders: { 'room.cellar.description': 'world/cellar.md:4' },
  });
  seen.set('Loft', 'room.loft.name'); // on this page, but no field draws it
  sent.length = 0;
  button('Checks 4').props.onPress();
  answers = [
    [200, null],
    [200, null],
  ];
  row('todo cellar').props.onPress();
  row('odd room.loft.name').props.onPress();
  await tick();
  assert.deepEqual(
    sent.filter(([path]) => path === '/__author/open').map(([, b]) => b),
    [
      { key: 'room.cellar.description', words: '' },
      { key: 'room.loft.name', words: '' },
    ],
  );
  assert.deepEqual(
    [rows().length, names().length],
    [4, 3],
    'a row elsewhere closed the sheet, or a row with nowhere to go can be pressed',
  );
  seen.delete('Loft');
  row('refused 0').props.onPress();
  assert.equal(rows().length, 0, "a refusal's name did not leave Checks for its page");
  button('✎').props.onPress(); // Build off
  assert.equal(button(BADGE), undefined, 'the badge shows outside Build');
  button('Build').props.onPress();
  build.hear({ text: {}, said: [] });
  button('Checks').props.onPress();
  const sheet = strip().find((n) => n.props?.onScroll);
  assert.ok(shows('Nothing to check.'), 'an empty sheet says nothing');
  assert.ok('backgroundColor' in sheet.props.style, 'an invisible sheet eats taps');
  button('Checks').props.onPress();
  sent.length = 0;
});

// Breaks: a Checks row whose /open is refused (a page behind the cartridge) going nowhere silently,
// or Build's message handler not passing a compile's changed files to the open field (no notice).
// Also: the refusal left standing when Checks reopens or a message comes, so it shows under another row.
test('Checks says why a row cannot open; a changed file under the open field says so', async () => {
  const cellar = {
    text: {},
    said: [],
    placeholders: { 'room.cellar.description': 'world/cellar.md:4' },
  };
  const row = () => nodes(strip().find((n) => n.key === 'todo cellar'));
  const link = () =>
    row()
      .find((n) => n.props?.onPress)
      .props.onPress();
  build.hear(cellar);
  button('Checks 1').props.onPress();
  answers = [[404, null]];
  link();
  await tick();
  const WHY = 'Out of date: this line changed since the last compile.';
  assert.ok(
    row().some((n) => n.props?.children === WHY),
    'the refusal is not under its row',
  );
  const noted = () => shows(WHY);
  button('Checks 1').props.onPress(); // closes
  button('Checks 1').props.onPress(); // reopens
  assert.ok(!noted(), 'a reopened Checks still shows the old refusal');
  answers = [[404, null]];
  link();
  await tick();
  assert.ok(noted());
  build.hear(cellar);
  assert.ok(!noted(), 'a message (a compile may reorder rows) keeps the old refusal');
  button('Checks 1').props.onPress();
  await opened(LINKED, at(LINKED));
  answers = [[200, at('A cold loft.')]];
  build.hear({ text: {}, said: [], changed: [{ file: 'world/loft.md' }] });
  await tick();
  assert.match(JSON.stringify(page(LINKED)), /Changed on disk since you opened it\. A cold loft\./);
  shut();
  sent.length = 0;
});

// Breaks: the notice shown with no refusal or missing on one; Back offered with no checkpoint to go to;
// Start in this room offered with no room, or sent another room, or the room lost by the reload a later
// structural compile causes; an action wired to another's handler.
test('the keep-my-place notice offers its three ways back', async () => {
  const kept = new Map([[BUILD, '{"on":true}']]);
  const stored = globalThis.localStorage;
  Object.assign(globalThis, {
    localStorage: {
      getItem: (k: string) => kept.get(k) ?? null,
      setItem: (k: string, v: string) => void kept.set(k, v),
    },
  });
  const calls: string[] = [];
  const go = { intent: { action_key: 'go', target_ids: [], input: { direction: 'north' } } } as any;
  let state: { steps: any[]; refused?: number; checkpoint?: any[] } = { steps: [go] };
  build.place({
    place: () => state,
    here: () => 'loft',
    drop: () => calls.push('drop'),
    back: () => calls.push('back'),
    startIn: (room) => calls.push(`room ${room}`),
  });
  try {
    build.install({ seen, said, redraw() {}, api });
    const NOTICE = "Couldn't keep your place: step 1, go north, was refused.";
    assert.ok(!shows(NOTICE), 'a notice with nothing refused');
    state = { steps: [go], refused: 0 };
    assert.ok(shows(NOTICE));
    assert.deepEqual(
      ['Discard the rest', 'Back to checkpoint', 'Start in this room'].map((l) => !!button(l)),
      [true, false, false],
    );
    await write(10); // the write records the room it was made in
    build.install({ seen, said, redraw() {}, api }); // the reload a structural compile causes
    state = { steps: [go], refused: 0, checkpoint: [] };
    ['Discard the rest', 'Back to checkpoint', 'Start in this room'].forEach((l) =>
      button(l).props.onPress(),
    );
    assert.deepEqual(calls, ['drop', 'back', 'room loft']);
  } finally {
    state = { steps: [] };
    Object.assign(globalThis, { localStorage: stored });
    build.install({ seen, said, redraw() {}, api });
    sent.length = 0;
  }
});

// Breaks: the room's own title not written in place, another room's or a non-title line taken for it, its heading lost,
// an unwritten one drawn as `~` (ruling 9) or taken for a new person's `~` name, a person's name pencil keyed by the
// words drawn (two names in the same words: one gets the other's page), or no redraw when the map comes.
test("the room's title is written in place; a person's name has a pencil", async () => {
  const LOFT = 's@1:room/loft';
  const loft = { ref: LOFT, key: 'loft', area: 'mill', title: 'Loft', file: 'L', exits: [] };
  map = [loft, { ref: 's@1:room/cellar', key: 'cellar', area: null, title: '~', exits: [] }];
  const rooms = {
    [LOFT]: { name: 'room.loft.title' },
    's@1:room/cellar': { name: 'room.cellar.title' },
  };
  let here = 'loft';
  const place = { place: () => ({ steps: [] }), here: () => here, canon: () => ({ rooms }) };
  build.place({ ...place, drop() {}, back() {}, startIn() {} } as never);
  let redrawn = 0;
  build.install({ seen, said, redraw: () => redrawn++, api });
  await tick();
  assert.equal(redrawn, 1, 'the map came: the Book draws its title');
  const all = (shown: any) =>
    nodes(
      [seamLine({ accessibilityRole: 'header', children: shown } as any)].map((p) => ({
        type: 'Text',
        props: p,
      })),
    );
  const press = (shown: any) =>
    all(shown).find((n) => n.props?.accessibilityLabel?.endsWith(', edit'));
  assert.equal(press('Loft').props.accessibilityLabel, 'Loft, edit');
  assert.equal(all('Loft')[0].props.accessibilityRole, 'header', 'still a heading');
  assert.equal(press('Cellar'), undefined, "another room's title");
  here = 'cellar';
  assert.equal(press('~').props.accessibilityLabel, 'Unwritten title, edit');
  const pencil = (shown: any) =>
    all(shown).find((n) => n.props?.accessibilityLabel?.startsWith('Edit '));
  const hen = (k: string) => (said.set(k, 'Hen'), pencil('Hen')); // words no key was bound to
  assert.equal(hen('npc.hen.name').props.accessibilityLabel, 'Edit hen');
  assert.equal(hen('item.hen.name'), undefined, 'two names in the same words: no pencil');
  said.set('npc.wren.name', '~'); // a new person's unwritten name under an unwritten room title
  const wren = tagged('npc.wren.name', '~');
  bind(seen, wren, 'npc.wren.name');
  assert.equal(pencil(wren).props.accessibilityLabel, 'Edit wren', "the person's, not the room's");
  said.delete('npc.wren.name');
  here = '';
  build.install({ seen, said, redraw() {}, api }); // the stored state: no sheet open
});

// Breaks (owner, 2026-12-22: paragraphs are kept): a paragraph of a description that no press opens, its field holding
// that paragraph alone or drawn once in each one's place, its breaks lost by a save, or Enter saving where it starts a
// new line; a break written where the file's line cannot hold one.
test('a description of two paragraphs is written in place, breaks and all', async () => {
  const two = 'A low loft.\n\nA [hearth](hearth) smokes.';
  const json = { ...at(two), file: 'rooms/loft.json' };
  const lines = page(two).filter((n) => n.props?.accessibilityLabel?.endsWith(', edit'));
  assert.deepEqual(
    lines.map((n) => n.props.accessibilityLabel),
    ['A low loft., edit', 'A hearth smokes., edit'],
  );
  answers = [[200, json]];
  lines[1].props.onPress();
  await tick();
  const fields = page(two).filter((n) => n.type === 'TextInput');
  assert.deepEqual(
    fields.map((n) => n.props.defaultValue),
    [two],
  );
  const link = page(two).find((n) => n.props?.accessibilityLabel === 'hearth, open');
  assert.equal(link, undefined, 'its second paragraph drawn beside its field');
  const [box] = fields;
  box.props.onChangeText('Mine.\n\n\nStill.');
  assert.equal(keptLine(KEY, two)?.typed, 'Mine.\n\nStill.', 'kept as it would be saved');
  assert.ok(!box.props.blurOnSubmit && !box.props.onSubmitEditing, 'Enter saves');
  assert.match(JSON.stringify(page(two)), /Click away to save/);
  answers = [[200, { id: 9 }]];
  box.props.onChangeText('One.\n\n\n\nTwo.\nThree.\n');
  box.props.onBlur();
  await tick();
  assert.equal(edits().at(-1)?.words, 'One.\n\nTwo.\nThree.');
  const other = await opened('A low loft.', at('A low loft.')); // no JSON line: a break has no place in it
  answers = [[200, { id: 10 }]];
  other.props.onChangeText('One.\n\nTwo.');
  other.props.onSubmitEditing();
  await tick();
  assert.equal(edits().at(-1)?.words, 'One. Two.');
  sent.length = 0;
});

// Breaks: a `.cut` page's line drawn without its caption, or captioned with its step index.
test('a cut page’s line is captioned with its page number', () => {
  said.set('scene.dawn.steps.1.text', 'Mist rises.');
  const p = seamLine({ children: 'Mist rises.' } as any);
  said.delete('scene.dawn.steps.1.text');
  assert.match(JSON.stringify(p.children), /page 2\\n/);
});

// Breaks: the field drawn at its own two rows, so a five-line description shrinks and the page
// below jumps up while it is open (19.4), or its height taken from onLayout, which RN-web fires on
// first layout only: Build turned on after the Book loaded never hears it; a phone shown "Enter saves · Esc cancels" or "Esc cancels." with no keys to
// press, or its Cancel writing the draft (owner ruling 2026-11-25).
test("the field takes its line's height; a coarse pointer shows Save and Cancel acts", async () => {
  // Build turned on after load: the drawn line mounts its box, no layout event follows
  line(page(LINKED)).props.ref({ getBoundingClientRect: () => ({ height: 168 }) });
  const input = await opened(LINKED, at(LINKED));
  const drawn = Object.assign({}, ...input.props.style.flat());
  assert.equal(drawn.height, 168);
  // Breaks: a touch target's minHeight (sheet fields', audit F13.3) on it, so a one-line field grows
  assert.equal(drawn.minHeight, undefined, 'a line shorter than a touch target reflows the page');
  assert.match(JSON.stringify(page(LINKED)), /Enter saves/, 'a fine pointer lost its caption');
  shut();
  const coarse = (q: string) => ({ matches: q === '(pointer: coarse)' });
  Object.assign(globalThis, { matchMedia: coarse });
  try {
    const typed = await opened(LINKED, at(LINKED));
    typed.props.onChangeText('A cold loft.');
    const buttons = () => page(LINKED).filter((n) => n.props?.accessibilityRole === 'button');
    let acts = buttons();
    const act = (name: string) => acts.find((n) => n.props.children === name);
    assert.doesNotMatch(JSON.stringify(page(LINKED)), /Enter saves/, 'the phone kept the caption');
    typed.props.onChangeText('');
    typed.props.onSubmitEditing();
    assert.doesNotMatch(JSON.stringify(page(LINKED)), /Esc/, 'the phone told of Esc');
    acts = buttons();
    act('Put the words back').props.onPress();
    typed.props.onBlur(); // a tap away blurs the field after Cancel closed it
    await tick();
    assert.equal(field(page(LINKED)), undefined, 'Cancel left the field open');
    assert.deepEqual(edits(), [], 'Cancel wrote the draft');
    const again = await opened(LINKED, at(LINKED));
    again.props.onChangeText('A cold loft.');
    answers = [[200, { id: 4 }]];
    page(LINKED)
      .find((n) => n.props?.children === 'Save')
      .props.onPress();
    await tick();
    assert.equal(edits().at(-1)?.words, 'A cold loft.', 'Save sent nothing');
  } finally {
    delete (globalThis as { matchMedia?: unknown }).matchMedia;
    sent.length = 0;
  }
});

// Breaks (final review F21, F36): words typed when the author server had stopped refused with a number and no way on; or
// words typed after an emptied field's notice never saved.
test('a stopped server keeps the words and tries again; an emptied field typed in again saves', async () => {
  const input = await opened(LINKED, at(LINKED));
  input.props.onChangeText('');
  input.props.onSubmitEditing();
  input.props.onChangeText('A dry loft.');
  answers = [[502, null]];
  input.props.onSubmitEditing();
  await tick();
  assert.match(JSON.stringify(page(LINKED)), /Not saved, and kept here\./);
  answers = [[200, { id: 21 }]];
  page(LINKED).find((n) => n.props?.children === 'Try again').props.onPress(); // prettier-ignore
  await tick();
  assert.deepEqual(edits().map((e) => e.words), ['A dry loft.', 'A dry loft.']); // prettier-ignore
  sent.length = 0;
});

// Breaks (final review F24): Undo ending with the last write, so the one before it cannot be taken back.
test('Undo goes on to the write before', async () => {
  await write(31);
  await write(32);
  const row = (id: number, of?: number) => ({ id, by: 'editor', of });
  answers = [[200, null], [200, [row(33, 32), row(32), row(31)]]]; // prettier-ignore
  button('Undo edit').props.onPress();
  for (let i = 0; i < 4; i++) await tick();
  sent.length = 0;
  answers = [[200, null], [200, [row(34, 31), row(33, 32), row(32), row(31)]]]; // prettier-ignore
  button('Undo edit').props.onPress();
  for (let i = 0; i < 4; i++) await tick();
  assert.equal(sent.find(([path]) => path === '/__author/undo')![1].id, 31);
  assert.equal(button('Undo edit'), undefined, 'nothing is left to take back');
  sent.length = 0;
});

// Breaks (final review F23): a refusal following the author onto every page opened after it, or a Delete's own that
// comes once its page is left shown nowhere.
test('a refusal is left behind with its page', async () => {
  const { dropIn, refusal, refused, tell } = await import('./build/roomedit.tsx');
  build.open('contents');
  tell('Still used by The Mill. Change that first.');
  await tick();
  assert.notEqual(refused(), '');
  build.open('checks');
  assert.equal(refused(), '');
  void dropIn('mill', undefined, 'checks');
  build.open('contents');
  await tick();
  assert.ok(refusal('news')); // the strip's line, there with no page open
});
