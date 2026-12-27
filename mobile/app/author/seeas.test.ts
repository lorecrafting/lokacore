// size: allow 580, every case plays the one sampler game this file sets up
// Build's ghost lines and See as (docs/rnd/in-game-builder-mode-2026-11-19.md §4.5, slice 2.5) on a real
// game: the ghosts under the room's title, and See as leaving the save as it was. The ghosts' rules
// themselves: kernel/ts/test/ghosts.test.ts.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import {
  bundled,
  elapsedBundle,
  elapsedHost,
} from '../../authority/local-story/__tests__/elapsed-host.test.ts';
import { nodes } from '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins
import { BUILD } from './build/build.ts';
import { flat } from './build/linekey.ts';
import { overlay } from './live.ts';
import { bind, tagged } from './prose_rules.ts';

const kept = new Map([[BUILD, '{"on":true}']]);
const sent: string[] = []; // every path the page asks for but /story
const seen = new Map<string, string>();
const said = new Map<string, string>();
const tick = () => new Promise((r) => setTimeout(r));
const FILES = { 'ferry_sampler@0.0.1:action/dig': 'actions/dig.json' };
const BRAM_AT = { file: 'text.json', line: 8, was: '', words: '[Bram] the ferryman is here.' };
const LANDING = {
  ref: 'ferry_sampler@0.0.1:room/ferry_landing',
  key: 'ferry_landing',
  area: null,
  title: 'Ferry Landing',
  exits: [],
};
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
  },
  addEventListener() {},
  fetch: async (path: string) => {
    if (path === '/__author/story')
      return { status: 200, json: async () => ({ map: [LANDING], files: FILES }) };
    sent.push(path.split('?')[0]);
    const ask = new URLSearchParams(path.split('?')[1]); // Bram's line's source, found by its key and the words drawn
    const drawn = [BRAM_AT.words, '~'].find((w) => w === ask.get('words'));
    const at = ask.get('key') === 'npc.bram.room' && drawn && { ...BRAM_AT, words: drawn };
    return { status: 200, json: async () => at || null };
  },
});
const build = await import('./build/Build.tsx');
const { RoomPage } = await import('../book/Body.tsx');
const { go, opens } = await import('./build/field.tsx');
const { known } = await import('./build/known.ts');
const { opened } = await import('./build/one.ts');
const { opened: folds } = await import('./build/formwrite.ts');
const api = async (path: string): Promise<[number, any]> => {
  const r = await fetch(`/__author${path}`);
  return [r.status, await r.json()];
};

// The sampler with Mira beside Bram, so one sentence names two people: 18:00 at the ferry landing,
// Bram, Mira and the lantern are drawn.
const c = JSON.parse(elapsedBundle().canonical);
const bram = c.npcs['ferry_sampler@0.0.1:npc/bram'];
const mira = {
  ...bram,
  key: 'mira',
  keywords: ['mira'],
  name: 'npc.mira.short',
  room_line: 'npc.mira.doing',
};
delete mira.daily_schedule;
c.npcs['ferry_sampler@0.0.1:npc/mira'] = mira;
Object.assign(c.text, { 'npc.mira.short': 'Mira', 'npc.mira.doing': '[Mira] mends a net.' });
c.facts['ferry_sampler@0.0.1:fact/saw_shade'] = {
  key: 'saw_shade',
  meaning: 'Whether the shade was found.',
  scopes: ['player'],
  value_type: { default: false, type: 'bool' },
  version: 1,
};
const host = elapsedHost(undefined, undefined, bundled(c)); // the kernel's canonical text
const { game } = host;
const ref = (kind: string, key: string) => ({
  cartridge_id: 'ferry_sampler',
  cartridge_version: '0.0.1',
  kind,
  key,
});
const LANDING_AT = ref('room', 'ferry_landing');
const NIGHT = { op: 'time_window', from: 20, to: 6 } as const;
// The compiled cartridge as the dev artifact gives it, with a hidden person and a night variant here;
// Bram's talk and the lantern's detail action are offered (on him, on the notice), so not ghosts; dig is not.
const CANON = {
  npcs: {
    'ferry_sampler@0.0.1:npc/bram': {
      key: 'bram',
      name: 'npc.bram.short',
      room_line: 'npc.bram.room',
      room: LANDING_AT,
    },
    'ferry_sampler@0.0.1:npc/mira': {
      key: 'mira',
      name: 'npc.mira.short',
      room_line: 'npc.mira.doing',
      room: LANDING_AT,
    },
    'ferry_sampler@0.0.1:npc/shade': {
      key: 'shade',
      name: 'npc.shade.short',
      room: LANDING_AT,
      perception: { discovered: ref('fact', 'saw_shade') },
    },
  },
  items: {
    'ferry_sampler@0.0.1:item/lantern': {
      key: 'lantern',
      name: 'item.lantern.short',
      room_line: 'item.lantern.room',
      location: { in: 'room', room: LANDING_AT },
    },
  },
  dialogues: {
    'ferry_sampler@0.0.1:dialogue/bram': { key: 'bram', npc: ref('npc', 'bram'), choices: {} },
  },
  scripted_actions: {
    'ferry_sampler@0.0.1:action/lantern': {
      key: 'lantern',
      target: { kind: 'detail', room: LANDING_AT },
    },
    'ferry_sampler@0.0.1:action/dig': { key: 'dig', target: { kind: 'detail', room: LANDING_AT } },
  },
  rooms: {
    'ferry_sampler@0.0.1:room/ferry_landing': {
      key: 'ferry_landing',
      name: 'room.ferry_landing.title',
      variants: [{ when: NIGHT, description: 'room.village_green.description' }],
    },
  },
};
const hooks = {
  place: () => ({ steps: [] }),
  state: () => ({ hash: 'h', steps: [], facts: [], shown: { quests: [] } }), // the Step reader's fold
  here: () => 'ferry_landing',
  drop() {},
  back() {},
  startIn() {},
  game,
  canon: () => CANON,
};
build.place(hooks);
build.install({ seen, said, redraw() {}, api });
await tick(); // the map

/** The room page as panel.tsx draws it: See as's words, else the game's, each line bound. */
function page() {
  const text = (asked: string) => {
    const key = build.drawn(asked);
    const words = overlay[key] ?? game.text(key) ?? key;
    const shown = tagged(key, words);
    bind(seen, shown, key);
    said.set(key, words);
    return shown;
  };
  const view = game.view().view;
  const g = { place: [], door: () => [] };
  return nodes(
    RoomPage({ view, text, log: [], g, press() {}, open() {}, links: new Map() } as any),
  );
}
const strip = () => nodes(build.Strip({ children: 'book' }));
const button = (label: string) =>
  strip().find((n) => n.type === 'Pressable' && n.props.children?.props?.children === label);
const back = () =>
  strip()
    .find((n) => n.props?.accessibilityLabel?.startsWith('Back to '))
    .props.onPress();
const GHOST = /, (hidden|not here|not offered)/;
const ghosts = () =>
  page().filter((n) => n.props?.accessibilityLabel?.match(GHOST) && n.props.numberOfLines); // each cut to one line
const top = () => JSON.parse(kept.get(BUILD)!).sheets?.at(-1);
const tables = () =>
  (host.sql.prepare("SELECT name FROM sqlite_master WHERE type='table'").all() as any[]).map(
    ({ name }) => host.sql.prepare(`SELECT * FROM "${name}"`).all(),
  );
/** The save: every table, the view it draws and the other stored keys (the place a reload replays). */
const hash = () =>
  createHash('sha256')
    .update(
      JSON.stringify([tables(), game.view(), [...kept].filter(([k]) => !k.startsWith(BUILD))]),
    )
    .digest('hex');

// Breaks (loka-mgcff.4): the page showing, unasked, what its player does not see; its one line not counting it; or that
// line's press not opening it.
test('what the page does not say is one line that counts it', () => {
  const line = () =>
    page().find((n) => n.props?.accessibilityLabel?.startsWith('Behind this page'));
  assert.equal(
    line().props.accessibilityLabel,
    'Behind this page: 1 other description, 2 not shown now',
  );
  assert.deepEqual([ghosts().length, !!inUnder('About this room')], [0, false]);
  line().props.onPress();
  assert.deepEqual([ghosts().length, !!inUnder('About this room')], [2, true]);
});

// Breaks: no ghost for a person the room holds but its perception gate hides, the gate's reason not
// said, a ghost drawn twice (as its own title line too) or out of Build, a talk or detail action the
// real view offers still ghosted, an action's ghost opening no file, a live edit of the words not shown,
// a tap opening no sheet or another's, a ghost collapsed or a line not cut to one, or a ghost with
// no sheet still pressable or saying edit.
test('behind the page each hidden thing has one line, with its reason', () => {
  overlay['npc.shade.short'] = 'Shade, as edited';
  const shown = ghosts().map((n) => [n.props.accessibilityLabel, n.props.numberOfLines]);
  delete overlay['npc.shade.short'];
  assert.deepEqual(shown, [
    ['Shade, as edited, hidden until saw shade is yes, edit', 1],
    ['dig, not offered now, edit', 1],
  ]);
  ghosts()[0].props.onPress({ stopPropagation() {} });
  assert.equal(top(), 'npc:shade');
  back();
  // Breaks (ruling 9): an unwritten ghost drawn and read aloud as `~`.
  overlay['npc.shade.short'] = '~';
  const blank = ghosts()[0].props;
  delete overlay['npc.shade.short'];
  assert.equal(blank.accessibilityLabel, 'shade short, hidden until saw shade is yes, edit');
  assert.equal(blank.children, 'shade short');
  const files = known.files; // a ghost with no sheet is no button and says no edit
  known.files = Object.fromEntries(
    Object.entries(files).filter(([, f]) => f !== 'actions/dig.json'),
  );
  const dig = ghosts()[1];
  known.files = files;
  assert.deepEqual(
    [dig.props.accessibilityLabel, dig.props.accessibilityRole, dig.props.onPress],
    ['dig, not offered now', undefined, undefined],
  );
  ghosts()[1].props.onPress({ stopPropagation() {} }); // an action's sheet is its file's
  assert.equal(top(), 'def:actions/dig.json');
  back();
  button('✎').props.onPress(); // Build off
  assert.deepEqual(ghosts(), [], 'a ghost out of Build');
  button('Build').props.onPress();
});

/** What is open under the room's title, as words: each line, then each press in it. */
const under = () => {
  const open = page().filter((n) => String(n.key ?? '').startsWith('open:why'));
  return open.flatMap((o) =>
    nodes(o).flatMap((n) => {
      const words = [n.props?.children].flat(); // a refusal's come in pieces
      return n.type === 'Text' && words.every((w) => typeof w === 'string') ? [words.join('')] : [];
    }),
  );
};
const pressOn = (label: string | RegExp) => {
  const it = page().find((n) => n.props?.onPress && n.props.accessibilityLabel?.match(label));
  assert.ok(it, `no press ${label}`);
  it.props.onPress({ stopPropagation() {} });
};
const inUnder = (label: string) =>
  page()
    .filter((n) => n.type === 'Pressable')
    .find((n) => flat(n.props.children) === label || n.props.children?.props?.children === label);

// Breaks (slice 8, Why not): the reason's press opening the sheet, or the words' opening why; a no not first, or without
// what is so now; Set now sending another cheat than the line asks, or offered beside a yes; a hidden person's own
// condition not judged, or where they are not said.
test('a reason opens why: yes or no with what is so now, and Set now makes a no so', async () => {
  const asked: unknown[] = [];
  const advanced: number[] = [];
  const cheats = {
    cheat: (c: unknown) => (asked.push(c), ''),
    advance: (n: number) => (advanced.push(n), ''),
  };
  build.place({ ...hooks, ...cheats } as never);
  const was = top();
  pressOn(/^only when: it is between 20:00 and 6:00: why/);
  assert.equal(top(), was, 'the reason opened a sheet');
  assert.deepEqual(under(), ['no: it is between 20:00 and 6:00. Now: 18:00.', 'Advance to 20:00']);
  inUnder('Advance to 20:00')!.props.onPress();
  assert.deepEqual(advanced, [120]); // 18:00 on the sampler's clock
  await tick(); // its answer, none, is in
  pressOn(/^only when: it is between 20:00 and 6:00: why/); // shut again
  assert.deepEqual(under(), []);
  // Break (self-review): a refusal said only in a sheet, so the page's own press does nothing and says nothing
  build.place({
    ...hooks,
    ...cheats,
    advance: () => 'Not sent, the game is still catching up.',
  } as never);
  pressOn(/^only when: it is between 20:00 and 6:00: why/);
  inUnder('Advance to 20:00')!.props.onPress();
  await tick();
  assert.ok(under().includes('Not sent, the game is still catching up.'), String(under()));
  pressOn(/^only when: it is between 20:00 and 6:00: why/);
  pressOn(/^not offered now: why, dig/); // an action's own words, not a talk's, with nothing to set
  assert.deepEqual(under(), [
    'It has no condition. A cost, a wait or something it needs may keep it back.',
  ]);
  pressOn(/^not offered now: why, dig/);
  // Break: in the dark, a person said to be here with no word of why they are not seen
  const dark = structuredClone(c);
  dark.rooms[LANDING.ref].dark = true;
  build.place({ ...hooks, game: elapsedHost(undefined, undefined, bundled(dark)).game });
  pressOn(/^too dark to see: why, Mira/);
  assert.deepEqual(under(), [
    'Now: in Ferry Landing.',
    'It is dark, or the player is blinded. A lit light shows what is only in the dark.',
  ]);
  pressOn(/^too dark to see: why, Mira/);
  build.place(hooks);
});

// Breaks: two absent people each keeping a line; one alone folded; someone hidden by a condition counted as absent; the
// fold not opening to each, or opening with the people still behind it.
test('two or more people not here are one line, which opens to each', () => {
  const npcs = CANON.npcs as Record<string, object>;
  const away = (key: string) => {
    npcs[`ferry_sampler@0.0.1:npc/${key}`] = { key, name: `npc.${key}.short`, room: LANDING_AT };
    overlay[`npc.${key}.short`] = key;
  };
  const labels = () =>
    page()
      .map((n) => n.props?.accessibilityLabel)
      .filter((l) => /people not here|^(ann|bo), /.test(l ?? ''));
  away('ann');
  const one = labels();
  away('bo');
  const two = labels();
  pressOn(/^2 people not here now/);
  const open = labels();
  pressOn(/^2 people not here now/);
  for (const key of ['ann', 'bo']) {
    delete npcs[`ferry_sampler@0.0.1:npc/${key}`];
    delete overlay[`npc.${key}.short`];
  }
  assert.deepEqual(one, ['ann, not here now, edit']);
  assert.deepEqual(two, ['2 people not here now: ann, bo']);
  assert.deepEqual(open, [
    '2 people not here now: ann, bo',
    'ann, not here now, edit',
    'bo, not here now, edit',
  ]);
});

// Breaks (loka-a3juf, the owner's words: each long line its own line, its name the link): a line of one's own not on the
// page, or not to be written there with a pencil of its own; its bracket drawn; its name no link; or the sentence that
// gathers the rest still naming them.
test('whoever has a line of their own stands on it, written where it stands', async () => {
  const labels = () =>
    page()
      .map((n) => n.props?.accessibilityLabel)
      .filter(Boolean);
  const all = labels();
  assert.ok(
    all.includes('Bram the ferryman is here., edit') && all.includes('Mira mends a net., edit'),
    String(all),
  );
  assert.ok(all.includes('Mira, open') && !all.includes('Edit who is here'), String(all));
  pressOn(/^Bram the ferryman is here., edit/);
  await tick();
  const input = page().find((n) => n.type === 'TextInput');
  assert.equal(input.props.defaultValue, BRAM_AT.words);
  input.props.onKeyPress({ nativeEvent: { key: 'Escape' } });
  button('✎').props.onPress(); // Build off: the player's Book has the same lines
  const out = page().map((n) => flat(n.props?.children));
  button('Build').props.onPress();
  assert.ok(out.includes('Mira mends a net.'), String(out));
  sent.length = 0;
});

// Breaks (review of #959): a line losing its pencil once another line in the same words was drawn, in another room or here, or, off Build,
// its double-click saying two lines read alike; a key of another shape (`npc.mira.doing`) with no pencil; or a Checks row of
// a line the page shows opening the sentence of the shut ones, or one of a shut line opening nothing.
test('a line is told by its key, not its words', async () => {
  const twins = ['npc.bram_2.room', 'npc.mira_2.room'];
  said.set(twins[0]!, BRAM_AT.words).set(twins[1]!, '[Mira] mends a net.'); // in a room seen before
  const editable = page().map((n) => n.props?.accessibilityLabel);
  assert.ok(editable.includes('Bram the ferryman is here., edit'), String(editable));
  assert.ok(editable.includes('Mira mends a net., edit'), String(editable));
  overlay['item.lantern.room'] = '[Mira] mends a net.'; // a thing here that reads as she does
  const both = page().filter((n) => n.props?.accessibilityLabel === 'Mira mends a net., edit');
  delete overlay['item.lantern.room'];
  assert.equal(both.length, 2);
  const typing = () => page().filter((n) => n.type === 'TextInput');
  const shut = () => typing()[0].props.onKeyPress({ nativeEvent: { key: 'Escape' } });
  const shows = () => {
    const refs = page().flatMap((n) =>
      [n.props?.ref ?? n.ref].filter((r) => typeof r === 'function'),
    );
    for (const r of refs) r({}); // the page is on screen
    return () => refs.forEach((r) => r(null));
  };
  const gone = shows();
  Object.assign(globalThis, { sessionStorage: localStorage }); // where what stands open is kept
  assert.equal(go('npc.bram.room'), true);
  await tick();
  assert.equal(typing().length, 1);
  const also = opened();
  shut();
  gone();
  Object.assign(overlay, { 'npc.bram.room': '~', 'npc.mira.doing': '~' }); // blank: gathered, their lines shut
  const hidden = shows();
  go('npc.bram.room');
  await tick();
  assert.equal(typing().length, 1, 'their sentence opens for it');
  shut();
  hidden();
  kept.delete('loka-build-way');
  for (const key of ['npc.bram.room', 'npc.mira.doing']) delete overlay[key];
  delete (globalThis as { sessionStorage?: unknown }).sessionStorage;
  assert.equal(also, '', 'nothing else opened for it');
  button('✎').props.onPress(); // Build off
  page();
  assert.equal(opens('Bram the ferryman is here.'), true);
  await tick();
  assert.equal(typing().length, 1);
  shut();
  button('Build').props.onPress();
  for (const key of twins) said.delete(key);
  sent.length = 0;
});

// Breaks (F5.3): what a room says of its people and items drawn before their sentence's pencil is pressed, or never; one
// of them left out or out of the sentence's order; drawn out of Build (the player's Book never draws one); an unwritten
// one, or one partly written, drawing its `~`; or a press on one not opening its field there, under its own words.
test("a sentence's pencil opens what the room says of each thing in it, written in place", async () => {
  // Bram and Mira with no line of their own, so the sentence gathers them; each is still written there
  const own = { 'npc.bram.room': '~', 'npc.mira.doing': '~' };
  Object.assign(overlay, own);
  const labels = () =>
    page()
      .map((n) => n.props?.accessibilityLabel)
      .filter(Boolean);
  const lines = () => labels().filter((l) => /^\[|^Unwritten line/.test(l));
  const words = (w: string) => page().some((n) => flat(n.props?.children).includes(w));
  assert.deepEqual(lines(), []);
  pressOn(/^Edit who is here/);
  assert.deepEqual(
    [lines(), words('~')],
    [['Unwritten line, edit', 'Unwritten line, edit'], false],
  );
  const from = labels().indexOf('Edit who is here');
  assert.ok(
    labels().indexOf('Mira, open') > from && labels().indexOf('Unwritten line, edit') > from,
  );

  button('✎').props.onPress(); // Build off: the player's Book
  const out = labels().some((l) => /Unwritten/.test(l));
  button('Build').props.onPress();
  assert.equal(out, false, 'drawn out of Build');

  pressOn(/^Unwritten line, edit/);
  await tick();
  const input = page().find((n) => n.type === 'TextInput');
  assert.equal(input.props.defaultValue, '');
  input.props.onKeyPress({ nativeEvent: { key: 'Escape' } }); // closed for the tests after
  assert.ok(!page().some((n) => n.type === 'TextInput'));
  pressOn(/^Edit who is here/);
  assert.deepEqual(lines(), []);
  for (const key of Object.keys(own)) delete overlay[key];
  sent.length = 0; // See as's test asserts no /line was asked
});

// Breaks (loka-mgcff.4, the owner's words: not every field has the pencil): a line of the page that can be written with
// no pencil beside it, two for one, or one read out as its words; or a pencil out of Build.
test('every line of the page that can be changed has one pencil', () => {
  const drawn = () => page().filter((n) => n.props?.children === '✎' && n.props['aria-hidden']);
  const can = () =>
    page().filter(
      (n) =>
        n.type === 'Text' &&
        /, edit$|^Edit |^Behind this page/.test(n.props.accessibilityLabel ?? '') &&
        !/hidden|not offered|not here|only when/.test(n.props.accessibilityLabel),
    );
  const title = game.text(game.view().view.place.title?.key ?? '') ?? 'Ferry Landing';
  const all = can().map((n) => n.props.accessibilityLabel);
  assert.ok(all.includes(`${title}, edit`) && all.includes('Mira mends a net., edit'), String(all));
  assert.equal(drawn().length, all.length, String(all));
  button('✎').props.onPress();
  const out = drawn().length;
  button('Build').props.onPress();
  assert.equal(out, 0);
});

// Breaks (loka-hcnlh.184.34): several other descriptions not folded into one line, or that line opening none or one of
// them; a reason cut off, or not on a line of its own; the words opening another page than the room's.
test('other descriptions stand in the foot: one as it is, two or more under one line that opens', () => {
  const NIGHT_IS = 'only when: it is between 20:00 and 6:00';
  const reasons = () =>
    page().filter(
      (n) => n.props?.accessibilityLabel?.startsWith('only when:') && n.type === 'Text',
    );
  assert.deepEqual(
    reasons().map((n) => [n.props.children, n.props.numberOfLines]),
    [[NIGHT_IS, 0]],
  );
  pressOn(/^An old elm shades a patch of trodden grass., only when/);
  assert.equal(top(), 'room:ferry_landing');
  back();
  const two = structuredClone(CANON);
  two.rooms['ferry_sampler@0.0.1:room/ferry_landing'].variants.push({
    when: { ...NIGHT, from: 6, to: 8 } as never,
    description: 'npc.bram.short',
  });
  build.place({ ...hooks, canon: () => two } as never);
  const see = () => page().filter((n) => n.type === 'Pressable' && flat(n.props.children) === 'Preview as').length; // prettier-ignore
  assert.deepEqual([reasons().length, see()], [0, 0]);
  inUnder('2 other descriptions')!.props.onPress();
  assert.deepEqual([reasons().length, see()], [2, 2]);
  inUnder('2 other descriptions')!.props.onPress();
  assert.equal(see(), 0);
  build.place(hooks as never);
});

// Breaks: See as writing to the save, ticking the clock or invoking (the hash moves); See as not
// redrawing the room's words as the night variant draws them; Back not ending it; a tap on the
// line while seeing opening the field (a /line request) instead of ending See as.
test('See as at night redraws the words and leaves the save hash unchanged', async () => {
  const description = game.view().view.place.description.key;
  const day = game.text(description);
  const night = game.text('room.village_green.description');
  const before = hash();
  const drawn = (words?: string) =>
    page().some((n) => n.props?.accessibilityLabel === `${words}, edit`);
  const seeAs = () => {
    inUnder('Preview as')!.props.onPress();
    assert.ok(
      drawn(night) && build.drawn('room.x') === 'room.x',
      "the night's words not drawn, or not only there",
    );
  };
  seeAs();
  assert.ok(!drawn(day), "the day's words still drawn");
  button('Previewing: only when: it is between 20:00 and 6:00 · Exit').props.onPress();
  assert.equal(build.drawn(description), description);
  assert.equal(hash(), before, 'See as changed the save');

  seeAs();
  const line = page().find((n) => n.props?.accessibilityLabel === `${night}, edit`);
  line.props.onPress();
  await tick();
  assert.deepEqual(
    [build.drawn(description), sent.includes('/__author/line')],
    [description, false],
  );
  assert.equal(hash(), before);
});

// Breaks: the clock's pulse (every 250 ms in the app) ending See as; a new room (a page change), new
// words in force here (the clock crossing a variant's hour) or a new game (a jump, a start over) not ending it.
test("See as lasts through the clock's pulses and ends on a new room or a new game", () => {
  const description = game.view().view.place.description.key;
  const seeAs = () => {
    inUnder('Preview as')!.props.onPress();
  };
  seeAs();
  build.place(hooks);
  assert.equal(build.drawn(description), description, 'a new game kept See as');
  seeAs();
  const unsubscribe = game.subscribe(build.updated); // as panel.tsx subscribes
  game.pulse('active');
  assert.notEqual(build.drawn(description), description, 'a pulse ended See as');
  const { place } = game.view().view; // the hour turns: the night's words come into force here
  build.updated({
    kind: 'state',
    projection: { view: { place: { ...place, description: { key: 'room.night' } } } },
  } as never);
  assert.equal(build.drawn(description), description, 'new words in force kept See as');
  seeAs();
  game.invoke({ action_key: 'move', target_ids: [], input: { direction: 'north' } } as never);
  game.pulse('active');
  unsubscribe();
  assert.equal(build.drawn(description), description, 'a new room kept See as');
});
