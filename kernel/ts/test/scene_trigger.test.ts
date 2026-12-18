// A modal scene's trigger offers (kernel/ts/play/scene_trigger.ts): only what the compile takes
// (lib/loka/content/scenes.ex), and the starter's quest a switch leaves.
import assert from 'node:assert/strict';
import test from 'node:test';
import {
  areasOf,
  kindOf,
  leftover,
  offers,
  outcomeRefused,
  outcomesOf,
  triggers,
} from '../play/scene_trigger.ts';

const ref = (kind: string, key: string) => ({ kind, key });
// a compiled cartridge's shape (loadCartridge): definitions by ref, `on` naming refs
const c = {
  // `far` is outside the scene's area (not in nodes, area_rules.ex)
  story_points: {
    p: { key: 'fate', outcomes: { burn: {}, keep: {} } },
    g: { key: 'other', outcomes: { ring: {} } },
    f: { key: 'far', outcomes: { x: {} } },
  },
  quests: { q: { key: 'ash_quest' }, r: { key: 'bell_quest' } },
  rooms: { r: { key: 'dock', details: { post: {} } } },
  scripted_actions: {
    a: { key: 'coil', target: { kind: 'detail', room: ref('room', 'dock'), detail: 'post' } },
    b: { key: 'stray', target: { kind: 'detail', room: ref('room', 'dock'), detail: 'gone' } },
  },
  scenes: {
    s: { key: 'ash', on: { story_point: ref('story_point', 'fate'), outcome: 'burn' } },
    o: { key: 'dawn', on: { start: true } },
    d: { key: 'dream', on: { rest: { room: ref('room', 'dock') } } },
    b: { key: 'bell', on: { quest: ref('quest', 'bell_quest'), outcome: 'completed' } },
  },
};
const nodes = [
  ...['fate', 'other'].map((k) => ({ ref: `x@0:story_point/${k}`, kind: 'story_point' })),
  ...['ash_quest', 'bell_quest'].map((k) => ({ ref: `x@0:quest/${k}`, kind: 'quest' })),
  ...['coil', 'stray'].map((k) => ({ ref: `x@0:action/${k}`, kind: 'action' })),
];
const edges = (...from: string[]) =>
  from.map((f) => ({ from: `x@0:${f}`, to: 'x@0:quest/ash_quest' }));
const t = triggers(c, edges('scene/ash'));

// Break: the scene's other fields or a leftover outcome ride along into Opening (valid_source?,
// scenes.ex:151-160), or a second opening is offered though every start collides (scenes.ex:280-299).
test('Opening is exactly {start: true}, and only for the one opening scene', () => {
  assert.deepEqual(offers(t, 'dawn', nodes).start, [{ start: true }]);
  assert.deepEqual(offers(t, 'ash', nodes).start, []);
});

// Break: a story point's pair another scene starts on is offered (DUPLICATE_DEFINITION,
// scenes.ex:280-299), an outcome the point lacks (scenes.ex:250-264), another area's point, or the
// scene's own pair refused.
test('a story point offers its outcomes no other scene starts on', () => {
  assert.deepEqual(offers(t, 'dawn', nodes).story_point, [
    { story_point: 'fate', outcome: 'keep' },
    { story_point: 'other', outcome: 'ring' },
  ]);
  const ash = offers(t, 'ash', nodes).story_point;
  assert.deepEqual(ash, [
    { story_point: 'fate', outcome: 'burn' },
    { story_point: 'fate', outcome: 'keep' },
    { story_point: 'other', outcome: 'ring' },
  ]);
  // Break: the outcome picker lists another point's outcome, and fate + ring is refused (scenes.ex:250-264).
  assert.deepEqual(outcomesOf(ash, { story_point: 'fate', outcome: 'burn' }), ['burn', 'keep']);
});

// Break: every start is one on (scenes.ex:289): a start that carries an outcome still holds the opening.
test('a start with an outcome still takes the one opening', () => {
  const s = { ...c, scenes: { o: { key: 'dawn', on: { start: true, outcome: 'x' } } } };
  assert.deepEqual(offers(triggers(s, []), 'dusk', nodes).start, []);
});

// Break: a typed quest outcome another scene starts on with that quest (DUPLICATE_DEFINITION,
// scenes.ex:280-299), or one that is no Key, is written; or the scene's own pair or a free key refused.
test('a typed quest outcome is refused when taken by another scene or not a Key', () => {
  const on = { quest: 'bell_quest', outcome: 'rung' };
  assert.equal(outcomeRefused(t, 'ash', on, 'completed'), true);
  assert.equal(outcomeRefused(t, 'ash', on, 'Bad Key'), true);
  assert.equal(outcomeRefused(t, 'ash', on, 'tolled'), false);
  assert.equal(outcomeRefused(t, 'bell', on, 'completed'), false);
});

// Break: an action whose target's room lacks the detail is offered (OUTCOME_MISMATCH, scenes.ex:185-192),
// or the on lacks its room, detail or `success` (valid_source?, scenes.ex:151-160); a taken quest pair offered.
test('an action names its target room and detail and succeeds; a taken quest pair is not offered', () => {
  const all = offers(t, 'dawn', nodes);
  assert.deepEqual(all.action, [
    { action: 'coil', room: 'dock', detail: 'post', outcome: 'success' },
  ]);
  assert.deepEqual(all.quest, [{ quest: 'ash_quest', outcome: 'completed' }]);
});

// Break: the note shows while the scene still starts on its quest, while another node names it, or
// never once the quest is unnamed; a dream's quest (its `rest.quest`) counted as unused.
test('the starter quest is left over only when nothing else names it', () => {
  assert.equal(leftover(t, 'ash', { start: true }), 'ash_quest');
  assert.equal(leftover(triggers(c, []), 'ash', { start: true }), 'ash_quest');
  assert.equal(leftover(t, 'ash', { quest: 'ash_quest', outcome: 'completed' }), undefined);
  const dream = { rest: { room: 'inn', detail: 'cot', quest: 'ash_quest' } };
  assert.equal(leftover(t, 'ash', dream), undefined);
  assert.equal(
    leftover(triggers(c, edges('scene/ash', 'dialogue/bram')), 'ash', { start: true }),
    undefined,
  );
});

// Breaks (loka-hcnlh.136): `entered` not offered per room in the scene's area, a room another scene
// already starts on offered (DUPLICATE_DEFINITION, scenes.ex duplicates), or an entered on read as
// another kind (scenes.ex trigger_kind).
test('entered offers each room no other scene starts on', () => {
  const rooms = ['dock', 'hall'].map((k) => ({ ref: `x@0:room/${k}`, kind: 'room' }));
  const s = {
    ...c,
    scenes: { ...c.scenes, h: { key: 'hush', on: { entered: ref('room', 'hall') } } },
  };
  const u = triggers(s, []);
  assert.deepEqual(offers(u, 'ash', rooms).entered, [{ entered: 'dock' }]);
  assert.deepEqual(offers(u, 'hush', rooms).entered, [{ entered: 'dock' }, { entered: 'hall' }]);
  assert.equal(kindOf({ entered: 'dock' }), 'entered');
});

// Breaks (loka-hcnlh.165): `in` reads the prototype chain, so an action aimed at a detail its room
// lacks but named like an Object key (`toString`), or an action node named like one (`constructor`)
// with no detail target, is offered as a trigger the compile refuses (scenes.ex:185-192).
test('an action named like an Object key, or aimed at such a missing detail, is not offered', () => {
  const odd = {
    rooms: { r: { key: 'dock', details: { post: {} } } },
    scripted_actions: {
      a: { key: 'coil', target: { kind: 'detail', room: ref('room', 'dock'), detail: 'toString' } },
    },
  };
  const acts = ['coil', 'constructor'].map((k) => ({ ref: `x@0:action/${k}`, kind: 'action' }));
  assert.deepEqual(offers(triggers(odd, []), 'dawn', acts).action, []);
});

// Breaks (loka-hcnlh.153): an area offered whose room another scene already starts on, or beside
// another area scene (DUPLICATE_DEFINITION, Scenes.starts_on), an area read as another kind, or an
// entered room inside an area scene still offered, or a root room (area null) grouped as an area.
test('entered_area offers each area none of whose rooms another scene starts on', () => {
  const map = { dock: 'shore', hall: 'shore', top: 'hill', fen: 'moor', gate: null };
  const areas = areasOf(Object.entries(map).map(([key, area]) => ({ key, area })));
  const s = {
    ...c,
    scenes: {
      ...c.scenes,
      h: { key: 'hush', on: { entered: ref('room', 'hall') } },
      m: { key: 'mist', on: { entered_area: 'moor', rooms: [ref('room', 'fen')] } },
    },
  };
  const u = triggers(s, [], areas);
  assert.deepEqual(offers(u, 'ash', nodes).entered_area, [{ entered_area: 'hill' }]);
  assert.deepEqual(offers(u, 'hush', nodes).entered_area, [
    { entered_area: 'shore' },
    { entered_area: 'hill' },
  ]);
  const rooms = ['fen', 'top'].map((k) => ({ ref: `x@0:room/${k}`, kind: 'room' }));
  assert.deepEqual(offers(u, 'ash', rooms).entered, [{ entered: 'top' }]);
  assert.equal(kindOf({ entered_area: 'moor' }), 'entered_area');
});

// Breaks (loka-hcnlh.153): a dream offered a bed no service gives, one that is no false-default
// player flag (an int, a true default, a world scope), its own credit, the fact its on_end.assign
// remembers (loka-hcnlh.171) or another dream's bed (OUTCOME_MISMATCH or DUPLICATE_DEFINITION, dreams.ex binding), its other rest fields dropped, a
// modal kind offered to a dream, or a bed offered to a modal scene (a dream is presentation_only).
test('a dream offers only beds whose entitlement a service gives and is a player flag', () => {
  const flag = (k: string, v: object = { type: 'bool', default: false }, scopes = ['player']) => ({
    key: k,
    value_type: v,
    scopes,
  });
  const bed = (f: string) => ({ bed: { entitlement: ref('fact', f) } });
  const rest = (detail: string, f: string) => ({
    rest: {
      room: ref('room', 'inn'),
      detail,
      entitlement: ref('fact', f),
      credit: ref('fact', 'slept'),
      quest: ref('quest', 'q'),
    },
  });
  const s = {
    rooms: {
      i: {
        key: 'inn',
        details: {
          cot: bed('paid'),
          loft: bed('lent'),
          attic: bed('free'),
          cellar: bed('count'),
          barn: bed('slept'),
          shed: bed('town'),
          hut: bed('owed'),
          bunk: bed('kept'),
        },
      },
    },
    facts: {
      a: flag('paid'),
      b: flag('lent'),
      c: flag('free'),
      d: flag('count', { type: 'int', default: 0 }),
      e: flag('slept'),
      f: flag('town', { type: 'bool', default: false }, ['world']),
      g: flag('owed', { type: 'bool', default: true }),
      h: flag('kept'),
    },
    services: ['paid', 'lent', 'count', 'slept', 'town', 'owed', 'kept'].map((f) => ({
      benefit: { op: 'entitlement', fact: ref('fact', f) },
    })),
    scenes: {
      d: {
        key: 'dream',
        on: rest('cot', 'paid'),
        on_end: { assign: [{ fact: ref('fact', 'kept'), value: true }] },
      },
      o: { key: 'other', on: rest('loft', 'lent') },
    },
  };
  const u = triggers(s, []);
  const on = {
    rest: { room: 'inn', detail: 'cot', entitlement: 'paid', credit: 'slept', quest: 'q' },
  };
  const all = offers(u, 'dream', nodes, on);
  assert.deepEqual(all.rest, [
    { rest: { ...on.rest, room: 'inn', detail: 'cot', entitlement: 'paid' } },
  ]);
  assert.deepEqual(
    Object.entries(all)
      .filter(([, v]) => v.length)
      .map(([k]) => k),
    ['rest'],
  );
  assert.equal(kindOf(on), 'rest');
  assert.deepEqual(offers(u, 'ash', nodes, { start: true }).rest, []);
});
