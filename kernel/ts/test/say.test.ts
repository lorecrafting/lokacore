// The sentence (kernel/ts/play/say.ts) against the source schema, which names every condition, event and step.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import {
  ALWAYS,
  GROUPS,
  joined,
  joinedAt,
  lines,
  ONE_OF,
  OPEN,
  ousted,
  say,
  told,
  turned,
  without,
  type Obj,
} from '../play/say.ts';

const defs = JSON.parse(
  readFileSync(new URL('../../../schemas/source/defs.schema.json', import.meta.url), 'utf8'),
).$defs;
type Branch = { properties: Record<string, any>; required: string[] };
const steps = defs['source.ReactionRule'].properties.steps.items.anyOf;
const BRANCHES = {
  if: defs.Policy.anyOf as Branch[],
  when: defs['source.ReactionRule'].properties.on.anyOf as Branch[],
  then: [...defs.Step.anyOf, ...steps.filter((b: Branch) => b.properties)] as Branch[],
};
const tag = (b: Branch) => (b.properties.op ?? b.properties.event).const as string;
const name = (_kind: string, key: string) => (key === 'x' ? 'Old Bram' : undefined);
const text = (v: Obj, not = false) => told(say(v, name, not));
const shows = (root: Obj | string) =>
  lines(root, name).map((l) => [l.depth, l.joint ?? '', l.group ?? told(l.pieces!)].join(' '));
const item = (key: string) => ({ op: 'has_item', item: key });

/** A value of `f` as the schema types it. */
function sample(p: any): unknown {
  if ('const' in p) return p.const;
  if (p.enum) return p.enum[0];
  if (p.$ref) return sample(defs[p.$ref.split('/').at(-1)]);
  if (p.type === 'integer') return p.minimum && p.minimum > 0 ? p.minimum : 5;
  if (p.type === 'boolean') return true;
  if (p.type === 'object') return { items: ['x'], quantity: 2, custody: 'x' };
  return 'x';
}

// Breaks: a new condition, event or step, or a new field of one, that Build cannot say or change.
test('every branch of the schema has a sentence that says each of its fields', () => {
  for (const [kind, branches] of Object.entries(BRANCHES))
    for (const b of branches) {
      const t = tag(b);
      if (['all', 'any', 'not'].includes(t)) continue; // the lines, not a sentence
      const own = Object.keys(b.properties).filter((f) => f !== 'op' && f !== 'event');
      const at = kind === 'when' ? { event: t } : { op: t };
      const need = Object.fromEntries(
        own.filter((f) => b.required.includes(f)).map((f) => [f, sample(b.properties[f])]),
      );
      const whole = (v: Obj) =>
        (['if'].includes(kind) ? [false, true] : [false]).map((n) => say(v, name, n));
      assert.notEqual(told(say(at, name)), t, `${t} has no pattern`);
      for (const f of own) {
        // `f` with the fields it needs beside it: its own set of a one-of, none of the others
        const v: Obj = { ...at, ...need, [f]: sample(b.properties[f]) };
        for (const o of ousted(v, f)) delete v[o];
        if (t === 'status.apply' && f === 'tag') v.co_present = true;
        for (const pieces of whole(v)) {
          const said = pieces.some((p) => p.field === f);
          assert.notEqual(
            said,
            !!OPEN[t]?.includes(f),
            `${t}.${f} is in neither the sentence nor OPEN, or both`,
          );
          for (const p of pieces)
            assert.ok(!p.field || own.includes(p.field), `${t} says ${p.field}, no field of it`);
        }
      }
      assert.ok(
        say(at, name).some((p) => p.verb),
        `${t} has no words to press for another`,
      );
    }
});

// Breaks: a branch no picker group offers, one offered twice, or a group naming one the schema dropped.
test('the picker groups hold each branch once', () => {
  for (const kind of ['if', 'when', 'then'] as const)
    assert.deepEqual(
      GROUPS[kind].flatMap(([, ops]) => ops.split(' ')).sort(),
      BRANCHES[kind]
        .map(tag)
        .filter((t) => !['all', 'any', 'not'].includes(t))
        .sort(),
    );
});

// Breaks: a key shown where a name is written; an open filter, a scope, a duration, a turned verb or a minus read wrong.
test('a sentence reads in names and words', () => {
  assert.equal(text(item('x')), 'the player has Old Bram');
  assert.equal(text(item('rusty_key'), true), 'the player does not have rusty key');
  assert.equal(text({ event: 'entity_entered_room' }), 'anyone enters any room');
  assert.equal(text({ event: 'entity_entered_room', player: true }), 'the player enters any room');
  assert.equal(
    text({ op: 'fact_compare', fact: 'met_her', npc: 'x', equals: true }),
    'met her for Old Bram is yes',
  );
  assert.equal(
    text({ op: 'time_since', fact: 'sown_at', at_least: 43200 }),
    'it has been 12 hours or more since sown at',
  );
  assert.equal(text({ op: 'wait', seconds: 90 }), 'later, after 90 seconds');
  assert.equal(text({ op: 'fact.adjust', fact: 'trust', amount: -1 }), 'subtract 1 from trust');
  assert.equal(text({ op: 'fact.assign', fact: 'debt', value: -1 }), 'set debt to -1');
  assert.equal(text({ op: 'sky', lunar: 'full' }), 'it is full moon');
  assert.equal(
    text({ op: 'damage', amount: 3, kind: 'x' }),
    'deal 3 x damage to the target',
    'a damage kind is no liquid’s name',
  );
  assert.equal(
    text({ op: 'resource_compare', resource: 'hp', at_least_percent: 50 }),
    'the player has 50% of full hp or more',
  );
});

// Breaks: a quest's state read by its key ("is active"), or an escort's by a quest's word.
test('a quest’s state reads in the words of its page', () => {
  const quest = { cartridge_id: 'c', key: 'x' };
  const both = (state: string, op = 'quest_state') =>
    [false, true].map((not) => text({ op, quest, state }, not));
  assert.deepEqual(both('active'), ['Old Bram is running', 'Old Bram is not running']);
  assert.deepEqual(both('abandoned'), ['Old Bram is given up', 'Old Bram is not given up']);
  assert.deepEqual(both('objectives_complete'), [
    'in Old Bram, the goal is met',
    'in Old Bram, it is not so that the goal is met',
  ]);
  assert.equal(both('active', 'escort_state')[0], 'the escort in Old Bram is active');
});

// Breaks: a tag read as if it were the thing's name ("something rug is on the floor here").
test('something known only by its tag is said to be tagged', () => {
  const worn = { op: 'wearing', tag: 'warm' };
  assert.equal(text(worn), 'the player wears something tagged warm');
  assert.equal(text(worn, true), 'the player wears nothing tagged warm');
  const lying = { op: 'item_present', tag: 'rug' };
  assert.equal(text(lying), 'something tagged rug is on the floor here');
  assert.equal(text(lying, true), 'nothing tagged rug is on the floor here');
});

// Breaks: a group without its head or its joint; a `not` lost, or left out of what Remove takes away.
test('a condition reads as lines, joined, a group set in under its head', () => {
  const root = {
    op: 'all',
    items: [item('a'), { op: 'not', item: { op: 'any', items: [item('b'), item('c')] } }],
  };
  assert.deepEqual(shows(root), [
    '0  the player has a',
    '0 and any',
    '1  the player has b',
    '1 or the player has c',
  ]);
  const [, group, b] = lines(root, name);
  assert.deepEqual(
    [group!.not, group!.path, group!.at],
    [true, ['items', 1], ['items', 1, 'item']],
  );
  assert.deepEqual(b!.path, ['items', 1, 'item', 'items', 0]);
  assert.deepEqual([shows(ALWAYS), shows({})], [[], []], 'no condition has no lines');
});

// Breaks: Remove leaving an empty `any` (the schema refuses it) or a group of one; a join that regroups
// the lines before it; a turn that stacks a second `not`.
test('a line is removed, joined and turned round', () => {
  const both = { op: 'any', items: [item('a'), item('b')] };
  assert.deepEqual(without(both, ['items', 0]), item('b'));
  assert.deepEqual(without(item('a'), []), ALWAYS);
  const nested = {
    op: 'all',
    items: [item('a'), { op: 'not', item: { op: 'any', items: [item('b')] } }],
  };
  assert.deepEqual(without(nested, ['items', 1, 'item', 'items', 0]), item('a'));
  assert.deepEqual(joined(undefined, 'all', item('a')), item('a'));
  assert.deepEqual(joined(ALWAYS, 'any', item('a')), item('a'));
  assert.deepEqual(joined(both, 'any', item('c')).items, [item('a'), item('b'), item('c')]);
  assert.deepEqual(joined(both, 'all', item('c')), { op: 'all', items: [both, item('c')] });
  // Breaks: the line added looked for where another stands, so its picker opens on the wrong one
  const c = item('c');
  for (const [root, op, path] of [
    [undefined, 'all', []],
    [item('a'), 'all', []],
    [both, 'any', []],
    [both, 'all', []],
    [nested, 'any', ['items', 1, 'item']],
  ] as [Obj | undefined, 'all' | 'any', (string | number)[]][]) {
    const found = joinedAt(root, op, path).reduce((v: any, k) => v[k], joined(root, op, c, path));
    assert.equal(found, c, `${op} ${path.join()}`);
  }
  const once = turned(both, ['items', 1]);
  assert.deepEqual(once.items, [item('a'), { op: 'not', item: item('b') }]);
  assert.deepEqual(turned(once, ['items', 1]), both);
  assert.deepEqual(both.items, [item('a'), item('b')], 'the condition read is not changed');
});

// Breaks: a time said in seconds or a wrong unit, an hour said as a bare number, a loss said as a gain, `1 times`, or
// a kind of damage taken for a person's name.
test('numbers, times and amounts read as an author says them', () => {
  const met = (at_least: number) => text({ op: 'time_since', fact: 'met', at_least });
  assert.equal(met(60), 'it has been 1 minute or more since met');
  assert.equal(met(7200), 'it has been 2 hours or more since met');
  assert.equal(met(61), 'it has been 61 seconds or more since met');
  assert.equal(met(0), 'it has been 0 seconds or more since met');
  const reads: [Obj, string][] = [
    [
      { op: 'visited_count', room: 'x', at_least: 1 },
      'the player has been in Old Bram once or more',
    ],
    [{ op: 'time_window', from: 6, to: 21 }, 'it is between 6:00 and 21:00'],
    [
      { op: 'resource_compare', resource: 'hp', at_least_percent: 50 },
      'the player has 50% of full hp or more',
    ],
    [{ event: 'level_reached', level: 3 }, 'the player reaches level 3'],
    [{ op: 'fact.adjust', fact: 'gold', amount: -2 }, 'subtract 2 from gold'],
    [{ op: 'fact.adjust', fact: 'gold', amount: 0 }, 'add 0 to gold'],
    [{ op: 'fact.adjust', fact: 'gold' }, 'add … to gold'],
    [{ op: 'fact.assign', fact: 'gold', value: -2 }, 'set gold to -2'],
    [{ op: 'fact_at_least', fact: 'mood', at_least: -3 }, 'mood is -3 or more'],
    [{ op: 'status_active', status: 'wet', subject: 'subject' }, 'the one it is about has wet'],
    [{ op: 'damage', kind: 'x', amount: 3, npc: 'x' }, 'deal 3 x damage to Old Bram'],
    [
      { op: 'entitlement', fact: 'deed', escrow: { quantity: 2, items: ['plank', 'x'] } },
      'a right to use, kept as deed, paid with 2 plank or Old Bram',
    ],
    [{ op: 'event.emit', event: 'bell_rung' }, 'trigger bell rung'],
    // Breaks: `put 5 into the vault of the vault`, for a vault called what it is
    [
      { op: 'deposit', amount: 5, vault: 'the_vault', account: 'savings' },
      'hand 5 to the vault, kept as savings',
    ],
    [
      { op: 'withdraw', amount: 5, vault: 'the_vault', account: 'savings' },
      'take 5 back from the vault, kept as savings',
    ],
  ];
  for (const [v, words] of reads) assert.equal(text(v), words);
  assert.equal(lines({ op: 'not' }, name).length, 1, 'a not with nothing in it is still drawn');
});

// Breaks: a second scope written beside the first, which the compiler refuses; a co_present's tag taken by itself.
test('writing one of a set takes the others away', () => {
  const v = { op: 'status.apply', status: 's', co_present: true, tag: 'lamp' };
  assert.deepEqual(ousted(v, 'npc'), ['co_present', 'tag']);
  assert.deepEqual(ousted(v, 'tag'), []);
  assert.deepEqual(ousted({ op: 'has_item', item: 'x' }, 'item'), []);
  // Breaks: a set the schema asks for one of, missing here, so a pick writes two and is refused
  for (const b of [...BRANCHES.if, ...BRANCHES.then] as (Branch & { allOf?: any[] })[])
    for (const sets of (b.allOf ?? []).flatMap((a) =>
      a.oneOf ? [a.oneOf.map((o: any) => o.required)] : [],
    ))
      assert.deepEqual([...(ONE_OF[tag(b)] ?? [])].sort(), sets.sort(), tag(b));
  for (const [t, sets] of Object.entries(ONE_OF)) {
    const b = [...BRANCHES.if, ...BRANCHES.then, ...BRANCHES.when].find((x) => tag(x) === t)!;
    for (const f of sets.flat()) assert.ok(f in b.properties, `${t}.${f}`);
  }
});

// Breaks: what a pattern or a behaviour asks for as a whole condition or step read as `undefined` or as no condition at all, or
// a join that writes over it.
test('what is asked for in the place of a whole part is said by its name', () => {
  const given = (param: string) => ({ param });
  assert.equal(text(given('the_deed')), 'the given the deed');
  assert.equal(told(say(given('holder'), name)), 'the holder');
  assert.deepEqual(shows(given('cond')), ['0  the given cond']);
  assert.deepEqual(shows('the given cond'), ['0  the given cond'], 'said already');
  assert.deepEqual(shows({ op: 'not', item: given('cond') }), ['0  not the given cond']);
  assert.deepEqual(shows({ op: 'any', items: [item('x'), given('cond')] }), [
    '0  any',
    '1  the player has Old Bram',
    '1 or the given cond',
  ]);
  const more = { op: 'all', items: [given('cond'), item('x')] };
  assert.deepEqual(joined(given('cond'), 'all', item('x')), more);
});
// Breaks: a group whose list is asked for read as no condition at all (`Always.`), and a line joined to it written in its
// place or its list's, so what each holder gives is lost.
test('a group whose list is asked for is one line, kept by every change', () => {
  const of = (op: string) => ({ op, items: { param: 'conds' } });
  assert.deepEqual(shows(of('all')), ['0  all of the given conds']);
  assert.deepEqual(shows({ op: 'not', item: of('any') }), ['0  not one of the given conds']);
  for (const [group, op] of [
    ['all', 'all'],
    ['all', 'any'],
    ['any', 'any'],
  ] as const) {
    // prettier-ignore
    const both = { op, items: [of(group), item('x')] };
    assert.deepEqual(joined(of(group), op, item('x')), both);
    assert.deepEqual(joinedAt(of(group), op), ['items', 1]);
    assert.deepEqual(without(both, ['items', 1]), of(group));
  }
  assert.deepEqual(turned(of('all'), []), { op: 'not', item: of('all') });
});
