// The fight's dock in a world with moves (book-ui.md, The fight's dock): its places, its queue row, and its presses, on
// the mounted Book over controlled, schema-valid fight views.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { view } from './__tests__/combat-book.test.ts';
import { act, all, fight, glyphsOf, isGlyph, sends, slots } from './__tests__/hotbar.ts';
import { mounted } from './__tests__/mounted.ts';
import { LABEL } from './labels.ts';

const { AccessibilityInfo } = (await import('react-native')) as any;

// A fight in a world with moves: `keys` offered, `queue` lined up, `off` refused or cooling.
const moving = (
  keys: string[],
  queue: string[] = [],
  off: Record<string, object> = {},
  extra = {},
) =>
  fight(
    [...keys.map((k) => act(k, off[k])), ...(queue.length ? [act('clear_queue')] : [])],
    undefined,
    {
      combat: { ...(view() as any).combat, moves: { may_wait: 3 }, ...(queue.length && { queue }) },
      ...extra,
    },
  );

// Breaks: in a world with moves, the move after a vanished one slides into its place, a new move pushes another along,
// or a move that comes back takes another's place.
test('a move keeps its place for the fight; one that goes leaves a ring', () => {
  const h = mounted(moving(['guard', 'break', 'bash']));
  const row = () => {
    const names = slots(h).map(([name]) => name);
    return glyphsOf(h).map(([, state]) => (state === 'empty' ? null : names.shift()));
  };
  const [guard, brk, bash, kick, trip] = 'guard break bash kick trip'
    .split(' ')
    .map((k) => `action.${k}`);
  const [none, opener] = [null, LABEL.hotbarOpener];
  assert.deepEqual(row(), [guard, brk, bash, none, none, opener]);
  h.publish(moving(['guard', 'bash']));
  assert.deepEqual(row(), [guard, none, bash, none, none, opener]);
  h.publish(moving(['guard', 'break', 'bash']));
  assert.deepEqual(row(), [guard, brk, bash, none, none, opener]);
  h.publish(moving(['guard', 'bash']));
  h.publish(moving(['kick', 'guard', 'bash']));
  assert.deepEqual(row(), [guard, kick, bash, none, none, opener]);
  h.publish(moving(['kick', 'guard', 'break', 'bash', 'trip', 'shove']));
  assert.deepEqual(row(), [guard, kick, bash, brk, trip, opener], 'the sixth is in the list alone');
  h.publish(moving(['kick', 'guard', 'break', 'bash', 'shove']));
  assert.deepEqual(row(), [guard, kick, bash, brk, none, opener], 'the next does not slide in');
});

// Breaks: a cooling move that the engine still lines up has no wedge, or its press sends nothing.
test('a cooling move on offer draws its wedge and can be pressed', () => {
  const h = mounted(moving(['guard'], [], { guard: { ends_at: 20, duration: 40 } }));
  const guard = all(h).find((n) => isGlyph(n) && n.props.state === 'cooling');
  assert.equal(guard?.props.share, 0.75);
  const sent = sends(h);
  h.tap('action.guard');
  assert.deepEqual(
    sent.map((s) => s.action_key),
    ['guard'],
  );
});

// Breaks: the queue row does not name what waits, its press clears nothing, or it takes a press while nothing waits; or a
// full list's move says "You can't do that—" before its sentence; or that sentence stays beside the disc when there is
// room again; or a move that waits and is offered no more shows its key.
test('the queue row names the moves that wait and clears them; empty, it takes no press', () => {
  const full = { available: false, reason: { code: 'invalid_state', cause: 'queue_full' } };
  const h = mounted(
    moving(['guard', 'bash'], ['bash', 'guard', 'guard'], { guard: full, bash: full }),
  );
  const row = () => all(h).find((n) => /Clear$/.test(n.props?.accessibilityLabel ?? ''));
  const names = 'action.bash, action.guard, action.guard';
  assert.equal(row().props.accessibilityLabel, `${names} Clear`);
  const sent = sends(h);
  h.control(`${names} Clear`).props.onPress();
  assert.deepEqual(
    sent.map((s) => s.action_key),
    ['clear_queue'],
  );
  const read: string[] = [];
  AccessibilityInfo.announceForAccessibility = (s: string) => read.push(s);
  all(h)
    .find((n) => /^action.guard, /.test(n.props?.accessibilityLabel ?? ''))
    .props.onPress();
  assert.deepEqual(read, ['You have planned as far as you can.']);
  const hidden = () => JSON.stringify(h.texts()).includes('planned as far');
  assert.ok(hidden());
  h.publish(moving(['guard', 'bash'], ['guard']));
  h.texts(); // a draw that sets its own state draws again at once in React
  assert.ok(!hidden(), 'the sentence goes with the refusal');
  h.publish(moving(['bash'], ['guard']));
  assert.equal(row().props.accessibilityLabel, 'action.guard Clear');
  h.publish(moving(['guard', 'bash']));
  assert.equal(row(), undefined);
});

// Breaks: a move lined up is not read, a round that takes the first one reads the row again, or the hidden words still
// name moves that wait no more.
test('a press reads the queue row once; a round does not', () => {
  const read: string[] = [];
  AccessibilityInfo.announceForAccessibility = (s: string) => read.push(s);
  const h = mounted(moving(['guard', 'bash'], ['bash']));
  const draw = () => (h.texts(), h.texts()); // the harness runs a part's effects on the next draw
  draw();
  assert.deepEqual(read, [], 'a fight reopened');
  h.publish(moving(['guard', 'bash'], ['bash', 'guard']));
  draw();
  assert.deepEqual(read, ['action.bash, action.guard']);
  const hidden = () => h.texts().filter((s) => /^action.bash, action.guard$/.test(s)).length;
  assert.equal(hidden(), 1);
  h.publish(moving(['guard', 'bash'], ['guard']));
  draw();
  assert.equal(hidden(), 0);
  h.publish(moving(['guard', 'bash']));
  draw();
  assert.equal(read.length, 1);
  h.publish(moving(['guard', 'bash'], ['guard']));
  draw();
  assert.deepEqual(read.slice(1), ['action.guard']);
});

// Breaks: the move pressed looks unpressed until its answer comes, or is still marked while another press waits.
test('the move whose answer has not come is busy', () => {
  const h = mounted(moving(['guard', 'bash']));
  const busy = () =>
    all(h)
      .filter((n) => n.props?.['aria-busy'])
      .map((n) => n.props.accessibilityLabel);
  h.answer({ kind: 'pending' });
  h.tap('action.guard');
  assert.deepEqual(busy(), ['action.guard']);
  const other = mounted(moving(['guard', 'bash']));
  other.answer({ kind: 'pending' });
  other.tap(/stand/i);
  assert.ok(!all(other).some((n) => n.props?.['aria-busy']));
});

// Breaks: the second of two quick taps presses the button that has just taken the first one's place: Flee after Stand,
// the turn back after a turn, a move in the ring another left, at once or a draw later. Or that button never takes a press.
test('a button that has just replaced another takes no press for a moment', (t) => {
  let now = 1000;
  t.mock.method(performance, 'now', () => now);
  const [a, b] = ['rat', 'room'];
  const attack = (id: string) => ({
    id,
    kind: 'npc',
    name: `npc.${id}`,
    actions: [act('attack', { target: { kind: 'entity', scopes: ['room_occupants'] } })],
  });
  const foe = (id: string) => ({ id, name: `npc.${id}`, band: 'ready' });
  const facing = (id: string) => ({
    entities: [attack(a), attack(b)],
    combat: {
      ...(view() as any).combat,
      moves: { may_wait: 3 },
      opponent_id: id,
      active_opponents: [foe(a), foe(b)],
    },
  });
  const only = (key: string) => ({ actions: [act(key)] });
  const swaps: [any, string | RegExp, any, string | RegExp][] = [
    [moving([], [], {}, facing(a)), /^Attack/, moving([], [], {}, facing(b)), /^Attack/],
    [moving(['guard']), 'action.guard', moving(['bash']), 'action.bash'],
    [moving([], [], {}, only('stand')), /stand/i, moving([], [], {}, only('flee')), /flee/i],
  ];
  for (const [first, tapped, then, under] of swaps) {
    const h = mounted(first);
    h.tap(tapped);
    if (under === 'action.bash') (h.publish(moving([])), h.texts()); // its ring, for a draw
    h.publish(then);
    h.control(under);
    const sent = sends(h);
    now += 399;
    h.tap(under);
    assert.equal(sent.length, 0, `${under}: too soon`);
    now += 1;
    h.tap(under);
    assert.equal(sent.length, 1, `${under}: settled`);
  }
});

// Breaks: a second quick tap on a refused button that has just replaced another reads its reason.
test('a refused button that has just replaced another says nothing for a moment', (t) => {
  let now = 1000;
  t.mock.method(performance, 'now', () => now);
  const read: string[] = [];
  AccessibilityInfo.announceForAccessibility = (s: string) => read.push(s);
  const off = { available: false, reason: { code: 'invalid_state' } };
  const h = mounted(moving(['guard'], [], {}, { actions: [act('guard'), act('stand')] }));
  h.texts(); // drawn
  h.publish(moving([], [], {}, { actions: [act('bash', off), act('flee', off)] }));
  const press = (name: RegExp) =>
    all(h)
      .find((n) => n.type === 'Pressable' && name.test(n.props.accessibilityLabel))
      .props.onPress();
  for (const name of [/bash/, /flee/i]) press(name);
  assert.deepEqual(read, []);
  now += 400;
  for (const name of [/bash/, /flee/i]) press(name);
  assert.equal(read.length, 2);
});

// Breaks: a press in the fight turns the page, which mounts the dock afresh: a ring closes up, and a second quick tap
// presses what has just come; or a world without moves, which has no dock, loses its page turn.
test('a press in the fight turns no page where the world has moves', () => {
  const turnAfter = (...views: ReturnType<typeof fight>[]) => {
    const h = mounted(views[0]);
    const done = { kind: 'saved', decision: { kind: 'accepted', events: [], narration: [] } };
    h.answer(done, views[1]);
    h.tap('action.guard');
    return h.node((n) => n.type?.name === 'PageTurn')!.props.turn;
  };
  assert.equal(turnAfter(moving(['guard', 'bash']), moving(['bash'], ['guard'])), 0);
  assert.equal(turnAfter(fight([act('guard'), act('bash')]), fight([act('bash')])), 1);
});
