// What a fight's page, its room's log and the live region tell of its rounds (book-ui.md, Live
// combat response; docs/design/fight-page-2027-01-01.md, sections 1, 6 and 9).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { game, view } from './__tests__/combat-book.test.ts';
import { den, fight, goblins } from './__tests__/fights.ts';
import { words } from './__tests__/polish-book.test.ts';
import { color } from './tokens.ts';
import { LABEL } from './labels.ts';
import { logMark, markDrawn } from './logs.ts';
import { presenter } from './presenter.ts';
import { lineText } from './words.ts';

// The showcase's lines by what a reader sees, never by the marks under test.
const COUNT = /quickly attack/;
const STATE = /^The goblin chief (has|is (in|covered|bleeding)) /;
const HARM = /^The goblin chief .*hits you/;
const MISS = /^The goblin chief misses you/;

const even = () => den(40, 50);

type Fight = ReturnType<typeof fight>;
const room = (f: Fight) => f.b.p.screen().log.map(lineText);
const page = (f: Fight) => f.b.p.screen().combatLog.map(lineText);
const red = (f: Fight) =>
  f.b
    .draw()
    .filter(
      (n) =>
        n.type === 'Text' && [n.props.style].flat(9).some((s) => s?.color === color.light.danger),
    )
    .map(words);
// Every round of a fight, each with the lines the room's log gained and what the live region read.
function rounds(f: Fight, most = 99) {
  const told: { lines: string[]; said: string }[] = [];
  for (let i = 0; i < most && f.combat(); i++) {
    const was = f.b.p.screen();
    const { key } = was.said;
    const at = was.log.length;
    f.round();
    const { log, said } = f.b.p.screen();
    told.push({ lines: log.slice(at).map(lineText), said: said.key === key ? '' : said.text });
  }
  return told;
}

// Breaks: a swing count is on the fight's page, a condition is told twice running there, or one that
// changed is missing.
test("a fight's page leaves out swing counts and a condition it has just told", (t) => {
  const f = fight(t, even);
  rounds(f, 20);
  const all = room(f);
  const states = all.filter((l) => STATE.test(l));
  assert.ok(all.some((l) => COUNT.test(l)) && new Set(states).size > 2 && states.length > 9);
  let last = '';
  const drawn = all.filter((l) => {
    if (COUNT.test(l) || l === last || /^A strong blow is/.test(l)) return false;
    if (STATE.test(l)) last = l;
    return true;
  });
  assert.deepEqual(page(f), drawn);
});

// Breaks: a line of harm to the player is drawn as any other, or a miss or the player's own hit is
// drawn in danger.
test("harm alone is drawn in danger on a fight's page", (t) => {
  const f = fight(t, even);
  rounds(f, 20);
  assert.ok(page(f).some((l) => MISS.test(l)));
  const harm = page(f).filter((l) => HARM.test(l));
  assert.ok(harm.length > 3);
  assert.deepEqual(red(f), harm);
});

// Breaks: a round is read for more than its harm, its harm is not read, or a quiet round is read.
test('the live region reads the harm of a round and nothing else', (t) => {
  const told = rounds(fight(t, even), 20);
  const harm = (lines: string[]) => lines.filter((l) => HARM.test(l)).join(' ');
  assert.ok(told.some((r) => r.lines.length && !harm(r.lines)) && told.some((r) => harm(r.lines)));
  for (const r of told) assert.equal(r.said, harm(r.lines));
});

// Breaks: after a win the room's page shows the rounds' lines, its opened entry misses one, the
// closing receipt is not read whole, or the entry is read again.
test('a won fight is one closed entry in its room, every line in it', (t) => {
  const f = fight(t, () => den(12, 50));
  let open: string[] = [];
  let close = { lines: [] as string[], said: '' };
  while (f.combat()) {
    open = room(f);
    [close] = rounds(f, 1) as [typeof close];
  }
  const said = f.b.p.screen().said;
  const closing = said.text;
  assert.match(closing, /quickly attack.*The goblin chief is dead/);
  f.b.tap('Back to World');
  const title = 'You attack the goblin chief!';
  const shown = f.b.text();
  const under = shown.slice(shown.indexOf(title) + 1);
  assert.match(under[0]!, /^The goblin chief is dead/);
  assert.ok(!shown.some((l) => COUNT.test(l) || STATE.test(l) || HARM.test(l)));
  f.b.tap(`${title}, show`);
  const opened = f.b.text();
  const entry = opened.slice(opened.indexOf(title) + 1, opened.indexOf(under[0]!));
  assert.deepEqual(entry.slice(0, open.length), open);
  assert.equal(
    [...entry.slice(open.length), under[0]].join(' '),
    closing.slice(0, closing.indexOf(under[0]!) + under[0]!.length),
  );
  assert.equal(f.b.p.screen().said.key, said.key);
});

// Breaks: a fight that ends while the player is away takes the recap into its entry, loses a round
// told before, or leaves the recap's heading unread.
test('a fight ended by an absence keeps its rounds, then the recap', (t) => {
  const f = fight(t, () => den(12, 50));
  const before = room(f);
  f.b.clock.wall += 3 * 3600 * 1000;
  f.b.clock.mono += 3 * 3600 * 1000;
  const pulse = () => (f.b.game as unknown as { pulse(): { kind: string } }).pulse().kind;
  for (let n = 0; n < 99 && pulse() === 'catching_up'; n++);
  const { log, said } = f.b.p.screen();
  assert.deepEqual(log.map(lineText), ['You attack the goblin chief!', LABEL.awayRecap]);
  assert.deepEqual(
    'fight' in Object(log[0]) && (log[0] as any).fight.map((l: any) => l.line),
    before,
  );
  assert.equal(said.text, LABEL.awayRecap);
});

const calm = view({ combat: undefined });
// A Book over made receipts: `tell` settles one round and returns the screen.
function made(first = calm) {
  let [current, token, last] = [first, 'view:0', undefined as unknown];
  const p = presenter({
    ...game(first),
    text: (key) => key,
    view: () => ({ view: current, token }),
    lastNarration: () => last as never,
  });
  return (keys: string[], more = {}, next = view(), kind = 'ready') => {
    const command_id = keys.join();
    last = {
      command_id,
      lines: keys.map((key) => ({ key })),
      combat_lines: [...keys.keys()],
      ...more,
    };
    [current, token] = [next, `view:${command_id}`];
    p.update({ kind: 'state', projection: { view: current, token }, status: { kind } } as never);
    return p.screen();
  };
}

// Breaks: a fight longer than the room log's 200 lines loses its first rounds from the entry, or
// the entry runs its rounds together; or the line drawn before the fight dries
// again, or the first line after the fight is not read.
test('a fight of more than 200 lines keeps them all, its rounds apart', () => {
  const tell = made();
  markDrawn(tell(['bell'], {}, calm).log);
  const keys = Array.from({ length: 230 }, (_, i) => `hit ${i}`);
  for (const key of keys) tell([key, 'miss']);
  const { log } = tell(['end'], {}, calm);
  const [bell, entry, ...rest] = log;
  assert.equal(bell, 'bell');
  assert.ok(typeof entry === 'object' && 'fight' in entry && !rest.length);
  const blocks = entry.fight.map((l, i) => (l.round || !i ? `| ${l.line}` : l.line)).join(' ');
  assert.equal(blocks, [...keys.map((key) => `| ${key} miss`), '| end'].join(' '));
  const { gone, drawn } = logMark(log);
  assert.equal(gone + log.length, 1 + 2 * keys.length + 1); // later lines keep their numbers
  assert.equal(drawn, gone + 1); // the bell is dry, the entry is new
  assert.equal(tell(['rain'], {}, calm).said.text, 'rain');
});

// Breaks: a fight that opened while the player was away loses the rounds told after the recap.
test('a fight opened in an absence keeps the rounds told after it', () => {
  const tell = made();
  const at = (time: number) => view({ time, recap_after: 30 });
  tell(['bell'], {}, { ...at(10), combat: undefined });
  tell(['door', 'crow'], { combat_lines: [] }, { ...at(20), combat: undefined }, 'catching_up');
  tell(['hit 1', 'hit 2'], {}, at(60), 'catching_up');
  tell([], {}, at(61));
  tell(['hit 3'], {}, at(62));
  const [, recap, entry, ...rest] = tell(['end'], {}, { ...at(63), combat: undefined })
    .log as any[];
  assert.deepEqual(recap.recap, ['door', 'crow', 'hit 1', 'hit 2']);
  assert.deepEqual(
    entry.fight.map((l: any) => l.line),
    ['hit 3', 'end'],
  );
  assert.equal(rest.length, 0);
});

// Breaks: a fight closed over a recap with nothing told drops what is on the mind, or heads it "While you were away".
test('a fight closed over a recap keeps what is on the mind', () => {
  const at = (time: number, more = {}) =>
    view({ time, recap_after: 30, topics: [{ label: 'mill', open: true }], ...more } as never);
  const silent = { lines: [], combat_lines: [] };
  const tell = made();
  tell(['hit 1'], {}, at(10));
  tell(['hour 1'], silent, at(20), 'catching_up');
  tell(['hour 2'], silent, at(61));
  const [entry] = tell(['end'], {}, at(62, { combat: undefined })).log as any[];
  assert.deepEqual(
    entry.fight.map((l: any) => l.line),
    ['hit 1', LABEL.onYourMind('Mill is'), 'end'],
  );
});

// Break: of two foes killed in an absence, all but the first are told as gone too; or whoever else left is not.
test('a foe killed in an absence has not left', () => {
  const at = (time: number, foe: string | undefined, here: string[]) =>
    view({
      time,
      recap_after: 30,
      entities: here.map((id) => ({ id, kind: 'npc', name: id, actions: [] })),
      combat: foe && { ...view().combat!, opponent_id: foe },
    } as never);
  const tell = made(at(0, undefined, ['wolf', 'bear', 'maud']));
  tell(['hit'], {}, at(10, 'wolf', ['wolf', 'bear', 'maud']));
  tell(['wolf dies'], {}, at(20, 'bear', ['bear', 'maud']), 'catching_up');
  const { log } = tell(['bear dies'], {}, at(61, undefined, []));
  assert.deepEqual((log.at(-1) as any).recap, ['wolf dies', 'bear dies', 'Maud leaves.']);
});

// Breaks: a fight that goes on after the recap has its rounds parted where the held ones began.
test('a fight that goes on after an absence keeps its own rounds', () => {
  const tell = made();
  const at = (time: number, more = {}) => view({ time, recap_after: 30, ...more });
  tell(['hit 1', 'miss'], {}, at(10));
  tell(['hit 2', 'miss'], {}, at(20), 'catching_up');
  tell(['hit 3', 'miss'], {}, at(60), 'catching_up');
  tell([], {}, at(61));
  tell(['hit 4', 'miss', 'cut', 'miss'], {}, at(62));
  const [entry] = tell(['end'], {}, at(63, { combat: undefined })).log as any[];
  const blocks = entry.fight.map((l: any) => (l.round ? `| ${l.line}` : l.line)).join(' ');
  assert.match(blocks, /^hit 1 miss \| .* hit 2 miss hit 3 miss \| hit 4 miss cut miss \| end$/);
});

// Breaks: a fight whose last receipt opens the next one, or one that ends and is followed by another
// while the player is away, leaves its lines loose in the room's log, or takes the other's.
test('each of two fights that run together is its own entry', () => {
  const second = { combat: { ...view().combat!, encounter_id: 'e2' } } as never;
  const shape = (log: readonly unknown[]) =>
    log.map((l: any) => l.fight?.map((f: any) => f.line) ?? lineText(l));
  const tell = made();
  tell(['hit 1']);
  tell(['hit 2', 'dies', 'wolf attacks'], { death_line: 1 }, view(second));
  tell(['hit 3'], {}, view(second));
  const met = tell(['end'], {}, calm).log;
  assert.deepEqual(shape(met), [['hit 1', 'hit 2'], 'dies', 'wolf attacks', ['hit 3', 'end']]);

  const away = made();
  const at = (time: number, more = {}) => view({ time, recap_after: 30, ...more });
  away(['hit 1'], {}, at(10));
  away(['hit 2', 'dies'], { death_line: 1 }, at(11, { combat: undefined }), 'catching_up');
  away(['wolf attacks'], {}, at(12, second), 'catching_up');
  away([], {}, at(13, second));
  const held = away(['end'], {}, at(14, { combat: undefined })).log;
  assert.deepEqual(shape(held), [['hit 1', 'hit 2'], 'dies', ['wolf attacks', 'end']]);
});

// Breaks: a fight already open when the Book opens leaves its first line loose in the room's log.
test('a fight the Book opens into is one entry from its first line', () => {
  const tell = made(view());
  tell(['hit 1']);
  const { log } = tell(['end'], {}, calm);
  assert.deepEqual(
    log.map((l: any) => l.fight?.map((f: any) => f.line)),
    [['hit 1', 'end']],
  );
});

// Breaks: the reason of a dropped move is not read with the round's harm, or a tip told in it is.
test('the live region reads why a move was dropped, then the harm', () => {
  const round = { 0: 'dropped', 1: 'count', 2: 'harm', 3: 'condition' };
  const tell = made();
  tell(['hit']);
  assert.equal(
    tell(['reason', 'count', 'harm', 'state', 'tip'], { round }).said.text,
    'reason harm',
  );
});

// Breaks: in a world without moves a line of a round is left out, drawn in danger, or not read.
test('a world without moves keeps its fight page', (t) => {
  const f = fight(t, goblins);
  const before = room(f).length - page(f).length;
  for (const r of rounds(f, 4)) assert.equal(r.said, r.lines.join(' '));
  assert.deepEqual(page(f), room(f).slice(before));
  assert.deepEqual(red(f), []);
});
