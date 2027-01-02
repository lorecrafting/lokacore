// Toolbox row W27, the away recap through the real authority and Book (book-ui.md, Away recap).
import assert from 'node:assert/strict';
import { randomUUID } from 'node:crypto';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { compiled } from '../../authority/local-story/__tests__/compiled.ts';
import {
  elapsedBundle,
  elapsedHost,
  sqliteHost,
} from '../../authority/local-story/__tests__/elapsed-host.test.ts';
import { localSession } from '../../authority/local-story/session.ts';
import { book, words } from './__tests__/polish-book.test.ts';
import { LABEL } from './labels.ts';
import { resetLogs, type Logs } from './logs.ts';
import type { GameView } from '../../packages/game-view/session.ts';
import { settle } from './recap.ts';

const bundle = compiled('cartridges/recap_sampler');
const TICK = 'The poison burns in your veins.';
const ROOM = 'A bare hall of grey stone. A doorway opens east; a door leads north to the garden.';

const MOVES = ['Maud leaves.', 'Maud arrives.'];
const HOURS3 = 3 * 3600 * 1000; // 150 game hours at rate 50
type Book = ReturnType<typeof book>;
const pulse = (b: Book) => (b.game as unknown as { pulse(): { kind: string } }).pulse();
// `ms` of real time passes; pulses until time stops catching up.
function wait(b: Book, ms: number) {
  b.clock.wall += ms;
  b.clock.mono += ms;
  for (let n = 0; pulse(b).kind === 'catching_up'; n++) assert.ok(n < 100, 'never settled');
  return b;
}
// Poisoned in the dart room (duration 720 s, a tick every 60 s strictly before the end: eleven
// ticks, mechanics.md row 1) and chilled (120 s: one tick, sharing a receipt with the first poison
// tick; it passes with the second), back in the hall with Maud.
// Ticks of one instant run by their status's key: chill, then poison (protocol.md, Order of one instant).
const ids =
  (n = 0) =>
  () =>
    `00000000-0000-4000-8000-${String(n++).padStart(12, '0')}`;
function poisoned() {
  const b = book(bundle as never);
  for (const d of ['east', 'west']) b.go(d);
  return b;
}
const away = (ms: number) => wait(poisoned(), ms);
const count = (lines: string[], line: string) => lines.filter((l) => l === line).length;
const heard = (b: Book) => {
  const h = b.draw().find((n) => n.type?.name === 'Heard');
  return words(h.type(h.props));
};

// Breaks: the settlement's lines go to the log one by one (no grouping or threshold); the block is
// drawn below the room instead of opening the page; counts or first-seen order are wrong; a press
// keeps the recap; someone's comings and goings that came to nothing are told.
test('a three-hour absence logs one collapsed recap entry at the end, counts by line', () => {
  const b = away(HOURS3); // from 07:00: six evenings (she leaves) and six mornings (she arrives)
  let shown = b.text();
  assert.equal(count(shown, LABEL.awayRecap), 1);
  assert.equal(count(shown, TICK), 0); // collapsed, and not in the log either
  assert.ok(shown.indexOf(LABEL.awayRecap) > shown.indexOf(ROOM));
  assert.ok(!shown.some((l) => l.includes('poisoned'))); // the status line shows the present
  assert.equal(heard(b), LABEL.awayRecap); // the live region reads the heading, not the lines
  b.tap(`${LABEL.awayRecap}, show`);
  shown = b.text();
  const at = shown.indexOf(LABEL.awayRecap);
  assert.deepEqual(shown.slice(at, at + 5), [
    LABEL.awayRecap,
    'You shiver.',
    `${TICK} (11 times)`,
    'The chill passes.',
    'The poison fades from your blood.',
  ]);
  assert.ok(
    !shown.some((l) => MOVES.includes(l.replace(/ \(.*/, ''))),
    'back where she was: no news',
  );
  // The recap's lines are in ink, unlike its dim heading, and never a Chronicle story point.
  const line = (s: string) => b.draw().find((x) => x.type === 'Text' && x.props.children === s);
  assert.notEqual(line('You shiver.').props.style.color, line(LABEL.awayRecap).props.style.color);
  assert.equal(line('You shiver.').props.accessibilityLabel, undefined);
  // A press in place logs after the entry, which stays; a room change drops it.
  b.tap('pebble, open');
  b.tap('Take a pebble');
  b.tap(`${LABEL.awayRecap}, show`); // the detail page unmounted the room page: closed again
  shown = b.text();
  assert.equal(count(shown, LABEL.awayRecap), 1);
  assert.equal(shown[shown.indexOf(LABEL.awayRecap) + 5], 'You take a pebble.');
  b.go('north');
  assert.equal(count(b.text(), LABEL.awayRecap), 0);
});

// Breaks: the threshold check passes every settlement, so a short absence also collapses; the log
// stays one line per record, as without the field (book-ui.md, Live action freshness; pass-1 UO).
test('a two-minute absence shows no recap: its log is as without the field', () => {
  const shown = away(2 * 60 * 1000).text();
  assert.equal(count(shown, LABEL.awayRecap), 0);
  const log = shown.slice(
    shown.indexOf('pebble') + 1, // the log follows the last room line
    shown.indexOf('The poison fades from your blood.'),
  );
  assert.deepEqual(log, [
    'You arrive from the east.',
    'You shiver.',
    TICK,
    'The chill passes.',
    ...Array<string>(10).fill(TICK),
  ]);
});

// Breaks: the threshold compares with `>` instead of "at least", so an absence of exactly
// the threshold logs instead of collapsing; one second less must still log. The sampler's 30 real
// minutes lie above the one-day away cap, so the threshold is one day: 28 minutes 48 seconds at rate 50.
test('an absence of exactly the threshold shows the recap; one second less does not', () => {
  assert.equal(count(away(1_728_000).text(), LABEL.awayRecap), 1);
  assert.equal(count(away(1_728_000 - 1000).text(), LABEL.awayRecap), 0);
});

// Breaks: a second absence before any press replaces the first one's recap, losing its lines; or
// joins it silently, so the live region does not read the heading again.
test('a second long absence before a press adds its lines to the same recap', () => {
  const said = (b: Book) => b.draw().find((n) => n.type?.name === 'Heard').props.said;
  const b = away(HOURS3),
    first = said(b);
  wait(b, HOURS3); // to 19:00 on day 12: thirteen evenings, twelve mornings
  assert.deepEqual(said(b), { ...first, key: first.key + 1 });
  b.tap(`${LABEL.awayRecap}, show`);
  const shown = b.text();
  assert.equal(count(shown, LABEL.awayRecap), 1);
  // She came back by the first and is gone by the second: once, and no arrival.
  assert.deepEqual(
    shown.filter((l) => MOVES.includes(l.replace(/ \(.*/, ''))),
    ['Maud leaves.'],
  );
});

// Breaks: a press while time still catches up leaves the settlement held, so a recap appears after
// the press (which must remove it) in the room the press moved to.
test('a press during catch-up ends the recap', () => {
  const b = poisoned();
  b.clock.wall += HOURS3;
  b.clock.mono += HOURS3;
  assert.equal(pulse(b).kind, 'catching_up');
  b.go('north');
  wait(b, 0);
  assert.equal(count(b.text(), LABEL.awayRecap), 0);
  assert.equal(count(b.text(), 'Garden'), 1);
});

// Breaks: a press in place during catch-up drops the held lines (in neither the log nor a recap) or
// logs them out of order or after the press's own line.
test('a press in place during catch-up logs the held lines, in order, before its own', () => {
  const b = poisoned();
  b.clock.wall += HOURS3;
  b.clock.mono += HOURS3;
  assert.equal(pulse(b).kind, 'catching_up');
  b.tap(/pebble/);
  b.tap('Take a pebble');
  const shown = wait(b, 0).text();
  assert.equal(count(shown, LABEL.awayRecap), 0);
  const log = shown.slice(shown.indexOf('You shiver.'));
  assert.deepEqual(log.slice(0, 17), [
    'You shiver.',
    TICK,
    'The chill passes.',
    ...Array<string>(10).fill(TICK),
    'The poison fades from your blood.',
    'Maud leaves.',
    'Maud arrives.',
    'Maud leaves.',
  ]);
  assert.ok(log.lastIndexOf('Maud arrives.') < log.indexOf('You take a pebble.'));
});

// Breaks: the player moved without a press keeps the old room's held lines or recap entry.
test('a room change drops the held lines and the recap entry; staying keeps them', () => {
  const entry = { recap: ['b'], notes: [], text: LABEL.awayRecap };
  const logs = () =>
    ({
      log: [entry],
      projection: { view: { place: { id: 'hall', title: { key: 'hall' } } } },
      away: { from: 0, log: ['a'] },
    }) as unknown as Logs;
  const view = (id: string) => ({ place: { id } }) as GameView;
  const stay = logs();
  resetLogs(stay, view('hall'));
  assert.deepEqual([stay.away, stay.log], [{ from: 0, log: ['a'] }, [entry]]);
  const moved = logs();
  resetLogs(moved, view('garden'));
  assert.deepEqual([moved.away, moved.log], [undefined, []]);
});

// Breaks: the Book reports its subscription before it subscribes, so a cold reopen's catch-up (which
// App starts on that report; App itself is not importable here) is not seen from its first step.
test('a cold reopen catches up once the Book has subscribed: the full recap', () => {
  const a = poisoned();
  a.unmount();
  a.clock.wall += HOURS3;
  a.clock.mono += HOURS3;
  const b = book(bundle as never, a as never, undefined, (on) => on && wait(a, 0));
  b.tap(`${LABEL.awayRecap}, show`);
  const shown = b.text();
  assert.ok(shown.includes(`${TICK} (11 times)`) && shown.includes('You shiver.'));
});

// Break: a settlement that ends in a save fault drops its held lines instead of logging them.
test('a settlement that ends without settling keeps its lines in the log', () => {
  const s = {
    log: [],
    status: { kind: 'pending' },
    projection: { view: { time: 99999, recap_after: 1 } },
    away: { from: 0, log: ['a', 'a'] },
  } as unknown as Logs;
  settle(s, String);
  assert.deepEqual([s.log, s.away], [['a', 'a'], undefined]);
});

// Breaks: the recap is kept outside the log (so a later line draws above it), or a second long
// absence with no line in between makes a second entry instead of adding to the first.
test('a settled recap is a log entry in time order; a second one before any line joins it', () => {
  const s = {
    log: ['a'],
    status: { kind: 'ready' },
    projection: { view: { time: 100, recap_after: 50, journal: [], place: {}, entities: [] } },
  } as unknown as Logs;
  const after = (from: number, log: string[]) => (
    settle(Object.assign(s, { away: { from, was: s.projection.view, log, told: log } }), String),
    s.log
  );
  const entry = (recap: string[]) => ({ recap, notes: [], text: LABEL.awayRecap });
  assert.deepEqual(after(0, ['b', 'b']), ['a', entry(['b', 'b'])]);
  assert.deepEqual(after(0, ['d']), ['a', entry(['b', 'b', 'd'])]);
  assert.deepEqual(after(90, ['c']), ['a', entry(['b', 'b', 'd']), 'c']);
  assert.deepEqual(after(0, ['e']), ['a', entry(['b', 'b', 'd']), 'c', entry(['e'])]);
});

// The sampler with 3 HP, so the third poison tick kills the player in the dart room and they wake
// in the hall at once, with authored death narration (loka-3w3q, kernel_api 1.117).
function deadly(more: (edit: (file: string, f: (j: any) => void) => void) => void = () => {}) {
  const dir = mkdtempSync(join(tmpdir(), 'loka-recap-death-'));
  try {
    cpSync(fileURLToPath(new URL('../../../cartridges/recap_sampler', import.meta.url)), dir, {
      recursive: true,
    });
    const edit = (file: string, f: (j: any) => void) => {
      const j = JSON.parse(readFileSync(join(dir, file), 'utf8'));
      f(j);
      writeFileSync(join(dir, file), JSON.stringify(j));
    };
    edit('resources.json', (j) => (j.resources.hp.start = 3));
    edit('text.json', (j) =>
      Object.assign(j, { 'death.fell': 'You fall.', 'death.woke': 'You wake.' }),
    );
    edit('cartridge.json', (j) => {
      j.requires.kernel_api.at_least = '1.117';
      j.world.death.narration = { player_died: 'death.fell', woke: 'death.woke' };
    });
    edit('cartridge.json', (j) => delete j.world.death.wake_after);
    more(edit);
    return compiled(dir);
  } finally {
    rmSync(dir, { recursive: true });
  }
}

// Breaks (book-ui.md, World log; loka-x6t.26): a death in an elapsed settlement leaves the World
// page in the dart room, keeps the old room's lines, drops the death's lines with the room change,
// or holds them (or the rest of the settlement) into a recap.
test('a poison death while away: the dead page, then the hall page on the tick, fall and waking lines', () => {
  const b = book(deadly() as never, undefined, ids());
  b.go('east');
  const dead = wait(b, HOURS3).text();
  assert.equal(dead[0], 'Dart Corridor'); // the dead page first (book-ui.md, Dead page)
  assert.deepEqual(
    dead.slice(-4),
    [TICK, 'You fall.', 'You wake.', 'Let go'],
    JSON.stringify(dead),
  );
  b.tap('Let go');
  const shown = b.text();
  assert.equal(shown[0], 'Stone Hall', JSON.stringify(shown));
  assert.equal(count(shown, LABEL.awayRecap), 0);
  const at = shown.indexOf(TICK);
  assert.deepEqual(
    shown.slice(at, at + 3),
    [TICK, 'You fall.', 'You wake.'],
    JSON.stringify(shown),
  );
  assert.equal(count(shown, TICK), 1); // the two earlier ticks went with the dart room's log
  assert.ok(shown.includes('Maud arrives.'), JSON.stringify(shown)); // the rest logs, not recapped
});

// Breaks (book-ui.md, World log; loka-3tc7): a death in the recovery room itself, with no room
// change to end the holding, recaps its own fall and waking lines.
test('a poison death in the recovery room logs its lines, never a recap', () => {
  const b = book(deadly() as never, undefined, ids());
  for (const d of ['east', 'west']) b.go(d);
  const shown = wait(b, HOURS3).text();
  assert.equal(count(shown, TICK), 3, JSON.stringify(shown)); // the dead page: all it held till then
  const at = shown.indexOf('You fall.');
  assert.deepEqual(
    shown.slice(at - 1, at + 2),
    [TICK, 'You fall.', 'You wake.'],
    JSON.stringify(shown),
  );
  b.tap('Let go');
  assert.equal(count(b.text(), LABEL.awayRecap), 0, JSON.stringify(b.text()));
});

// Breaks (book-ui.md, Away recap; loka-czoln): the hours a dead player lies are recapped as an
// absence, or their lines are read on the dead page, before the rise, twice, out of order or never;
// for a death in an absence and in a press, Let go pressed after the waking and before it, and a
// save closed during the wait. Or what happens in the room meanwhile is told: who comes and goes, a
// smell.
const GREETING = 'Maud keeps the hall by day and her garden by evening.';
for (const revival of [undefined, { lines: ['death.dark'], seconds: 10 }])
  test(`the waking lines log plainly, on the waking hour's page, ${revival ? 'with' : 'without'} revival`, () => {
    const world = deadly((edit) => {
      edit('cartridge.json', (j) => {
        j.time_policy.recap_after_minutes = 1; // 50 game minutes, less than she lies
        Object.assign(j.world.death, { wake_after: 10800 }, revival && { revival });
      });
      edit('text.json', (j) => Object.assign(j, { 'death.dark': 'Dark.', 'hall.damp': 'Damp.' }));
      // What is not told while she lies there: Maud's going and coming, and the hall's smell.
      edit('npcs/maud.json', (j) => (j.daily_schedule = { 6: 'hall', 8: 'garden', 9: 'hall' }));
      edit('rooms/hall.json', (j) => (j.cues = [{ sense: 'smell', text: 'hall.damp', range: 0 }]));
      edit('cartridge.json', (j) => (j.requires.capabilities.sense_cue = 1));
      // A drain the death does not end: a step a minute, so the wait takes many turns.
      edit('statuses/chill.json', (j) => (j.duration = 'permanent'));
      edit('resources.json', (j) => Object.assign(j.resources.mv, { maximum: 1000, start: 1000 }));
    }) as never;
    const death = (press: boolean, path = ['east']) => {
      const b = book(world, undefined, ids());
      for (const d of path) b.go(d);
      b.clock.wall += 3600; // three game minutes: the third tick kills
      b.clock.mono += 3600;
      if (press) b.go('west');
      assert.equal(pulse(b).kind, 'catching_up');
      return b;
    };
    const said = (shown: string[]) =>
      shown.filter((l) =>
        /^(You wake|Maud (keeps|leaves|arrives)|Dark|.*Damp|While you were away)/.test(l),
      );
    const letGo = (b: Book, was: string[] = []) => {
      assert.deepEqual(said(b.text()), was);
      b.tap('Let go');
    };
    const rise = (b: Book, was: string[] = []) => {
      if (!revival) return;
      assert.deepEqual(said(b.text()), [...was, 'Dark.']);
      const real = Date.now;
      Date.now = () => real() + 10_000;
      try {
        b.tap('Rise');
      } finally {
        Date.now = real;
      }
    };
    const woken = (b: Book, was = revival ? ['Dark.'] : [], then = ['Damp.']) => {
      const shown = b.text();
      assert.equal(shown[0], 'Stone Hall');
      assert.equal(b.game.view().view.time, 7 * 3600 + 180 + 10800);
      assert.deepEqual(
        said(shown),
        [...was, 'You wake.', GREETING, ...then],
        JSON.stringify(shown),
      );
    };
    for (const press of [false, true]) {
      const late = wait(death(press), 0);
      letGo(late);
      rise(late);
      woken(late);
      const early = death(press);
      letGo(early);
      assert.equal(count(early.text(), 'You wake.'), 0);
      wait(early, 0);
      rise(early);
      woken(early);
      const closed = death(press);
      closed.unmount();
      const again = book(world, closed as never);
      woken(wait(again, 0), []); // nothing is stored: solid, no dead page or spirit state
    }
    // Dead in the recovery room itself: its three ticks, the fatal one too, are its log, never held.
    const home = wait(death(false, ['east', 'west']), 0);
    letGo(home, ['Damp.']);
    assert.equal(count(home.text(), TICK), 3);
    rise(home, ['Damp.']);
    woken(home, ['Damp.', ...(revival ? ['Dark.'] : [])], []);
  });

// Breaks: a waking that tells nothing of its own leaves the hours lain through to be recapped as an
// absence, with whoever comes in that hour in it, in a save opened during the wait.
test('a waking with no line of its own is no absence either', () => {
  const world = deadly((edit) => {
    edit('cartridge.json', (j) => {
      j.time_policy.recap_after_minutes = 1;
      j.world.death.wake_after = 10800 - 180; // dead at three past seven, awake at ten
      delete j.world.death.narration.woke;
    });
    edit('npcs/maud.json', (j) => (j.daily_schedule = { 6: 'hall', 8: 'garden', 10: 'hall' }));
    edit('reactions/tended.json', (j) => (j.on = { event: 'item_dropped' })); // no greeting
    edit('statuses/chill.json', (j) => (j.duration = 'permanent'));
    edit('resources.json', (j) => Object.assign(j.resources.mv, { maximum: 1000, start: 1000 }));
  }) as never;
  const dying = book(world, undefined, ids());
  dying.go('east');
  dying.clock.wall += 3600;
  dying.clock.mono += 3600;
  assert.equal(pulse(dying).kind, 'catching_up');
  dying.unmount();
  const b = wait(book(world, dying as never), 0);
  assert.equal(b.game.view().view.time, 10 * 3600);
  assert.equal(count(b.text(), 'Maud arrives.'), 1, JSON.stringify(b.text()));
  assert.equal(count(b.text(), LABEL.awayRecap), 0);
});

// Breaks: a recap save defers its catch-up past open, so a refused delivery arrives on a pulse as a
// plain error with no Start over, where opening would have said save_corrupt.
test('a catch-up refused on a pulse: fault beside Start over, bytes kept, Start over plays', () => {
  const dir = mkdtempSync(join(tmpdir(), 'loka-refused-'));
  const path = join(dir, 'save.db');
  try {
    const cartridge = elapsedBundle({ recap_after_minutes: 1 });
    const a = elapsedHost(path, { wall: 10000, mono: 0 }, cartridge);
    a.sql.exec(
      `UPDATE state_row SET value = json_set(value, '$.due_time', 64800, '$.job.kind', 'order') WHERE section = 'jobs'`,
    );
    a.sql.close();

    const clock = { wall: 10000 + 365 * 86400 * 1000, mono: 0 };
    const p = sqliteHost(path, clock);
    const session = localSession(
      () => p.db,
      () => assert.fail('a start over keeps the file'),
      cartridge,
      { ...p.host, newId: randomUUID },
    );
    const game = session.game()!;
    const b = book(cartridge as never, { ...p, clock, game } as never);
    assert.ok(!b.labels().includes(LABEL.startOver)); // the deferred open itself succeeded
    const kept = readFileSync(path);

    const refused = game.pulse('resume');
    assert.equal(refused.kind === 'error' && refused.reason, 'save_corrupt');
    assert.ok(b.labels().includes(LABEL.startOver));
    assert.deepEqual(readFileSync(path), kept);

    assert.equal(session.startOver(), undefined);
    assert.equal(session.game()!.view().view.time, 64800);
    assert.equal(session.game()!.pulse().kind, 'ready');
    p.sql.close();
  } finally {
    rmSync(dir, { recursive: true });
  }
});
