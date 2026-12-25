// Why not (author/build/whynot.tsx, open page 8) on the ferry sampler's own game: 18:00 at the ferry landing, the
// lantern on its coil of rope, Bram there. What a condition is judged as: kernel/ts/test/now.test.ts.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  bundled,
  elapsedBundle,
  elapsedHost,
} from '../../authority/local-story/__tests__/elapsed-host.test.ts';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // the React Native stand-ins

const { ink } = await import('./build/build.ts');
const { give } = await import('./build/given.ts');
const { known } = await import('./build/known.ts');
const { opened } = await import('./build/formwrite.ts');
const { whyRows, askNow } = await import('./build/whynot.tsx');
const { ability } = await import('./build/ability.tsx');
const S = 'ferry_sampler@0.0.1:';
const ref = (kind: string, key: string) => ({
  cartridge_id: 'ferry_sampler',
  cartridge_version: '0.0.1',
  kind,
  key,
});
const c = JSON.parse(elapsedBundle().canonical);
c.facts = {
  ...c.facts,
  [`${S}fact/lit`]: {
    key: 'lit',
    meaning: 'Whether the lantern is lit.',
    scopes: ['player'],
    value_type: { default: false, type: 'bool' },
    version: 1,
  },
  [`${S}fact/coins`]: {
    key: 'coins',
    meaning: 'How many coins were counted.',
    scopes: ['player'],
    value_type: { default: 5, type: 'int' },
    version: 1,
  },
};
c.facts[`${S}fact/glow_known`] = { ...c.facts[`${S}fact/lit`], key: 'glow_known', value_type: { default: true, type: 'bool' } }; // prettier-ignore
const { game } = elapsedHost(undefined, undefined, bundled(c));
const sent: unknown[] = [];
let actions: Record<string, object> = {};
let rules: Record<string, object> = {};
give({
  game,
  canon: () => ({ scripted_actions: actions, reactions: rules }),
  here: () => 'ferry_landing',
  cheat: (c: unknown) => (sent.push(c), ''),
  advance: (n: number) => (sent.push(n), ''),
} as never);
const has = { op: 'has_item', item: ref('item', 'lantern') };
const bram = { op: 'npc_present', npc: ref('npc', 'bram') };
const not = (item: object) => ({ op: 'not', item });
const lit = (equals: boolean) => ({ op: 'fact_compare', fact: ref('fact', 'lit'), equals });

const drawn = (p: object) => nodes(whyRows(p as never));
const said = (p: object) =>
  drawn(p)
    .filter((n) => n.type === 'Text' && /^(yes|no|depends)/.test(String(n.props.children)))
    .map((n) => n.props.children);
const buttons = (p: object) => drawn(p).filter((n) => n.props?.accessibilityRole === 'button');
const press = (p: object, label: string) =>
  buttons(p)
    .find((n) => words(n) === label)
    .props.onPress();

// Breaks: a yes standing over the first no; the now left out, or given where yes or no says it all; a yes drawn as wrong.
test('a condition reads yes or no, the first no first, with what is so now', () => {
  const p = { op: 'all', items: [bram, has] };
  assert.deepEqual(said(p), [
    'no: the player has lantern.',
    'yes: bram is here. Now: in ferry_landing, by their schedule from 6:00.',
  ]);
  const tone = (t: string) =>
    [drawn(p).find((n) => String(n.props?.children).startsWith(t))!.props.style].flat().at(-1)
      .color;
  assert.deepEqual([tone('no:'), tone('yes:')], [ink('danger'), ink('fg')]);
});

// Breaks: Set now beside a yes, or in a group that holds without it; under a `not` round a group, where a yes would be the
// wrong way; each cheat with another thing, or the value there is already.
test('Set now stands beside a no that keeps it from holding, and sends what the line asks', () => {
  const some = { op: 'any', items: [has, bram] };
  assert.deepEqual(buttons(some), [], 'the group holds: nothing to set');
  const none = not({ op: 'any', items: [bram, has] });
  assert.deepEqual(said(none).slice(1), [
    'yes: bram is here. Now: in ferry_landing, by their schedule from 6:00.',
    'no: the player has lantern.',
  ]);
  assert.deepEqual(buttons(none), [], 'a yes is the wrong way');
  assert.deepEqual(buttons(bram), []);
  sent.length = 0;
  press(has, 'Set now');
  press({ op: 'any', items: [has, not(bram)] }, 'Set now');
  press(lit(true), 'Set now');
  press(not(lit(false)), 'Set now');
  press({ op: 'time_window', from: 6, to: 18 }, 'Advance to 6:00');
  press(not({ op: 'time_window', from: 17, to: 19 }), 'Advance to 19:00');
  press({ op: 'status_active', status: ref('status', 'wet'), subject: 'self' }, 'Set now');
  const fact = { op: 'set_fact', fact: 'lit', value: true };
  assert.deepEqual(sent, [
    { op: 'hold_item', item: 'lantern' },
    { op: 'hold_item', item: 'lantern' },
    fact,
    fact,
    12 * 60,
    60,
    { op: 'apply_status', status: 'wet' },
  ]);
  // the lantern taken: a condition that he be without it is a no, which giving it again would not help
  const [target] = [game.entityIds()[`${S}item/lantern`]];
  game.invoke({
    action_key: 'take',
    target_ids: [target],
    input: {},
    view_freshness_token: game.view().token,
  } as never);
  assert.deepEqual(said(not(has)), ['no: the player does not have lantern.']);
  assert.deepEqual(buttons(not(has)), []);
  sent.length = 0;
  press(not({ op: 'fact_at_least', fact: ref('fact', 'coins'), at_least: 3 }), 'Set now'); // the most that is not enough
  assert.deepEqual(sent, [{ op: 'set_fact', fact: 'coins', value: 2 }]);
});

// Breaks (self-review): a no in a group that holds, inside one that does not, given a Set now that changes nothing; a
// rule's sound or smell judged by the room's own, where its event brings its own.
test('only the noes that decide it are red, however deep; a rule’s event is not known yet', () => {
  const late = { op: 'time_window', from: 6, to: 18 }; // a no: it is 18:00
  const red = (p: object) =>
    drawn(p)
      .filter((n) => n.type === 'Text' && n.props.style?.color === ink('danger'))
      .map((n) => String(n.props.children));
  const inner = { op: 'any', items: [lit(true), bram] }; // holds, by Bram
  const deep = red({ op: 'any', items: [{ op: 'all', items: [inner, late] }, not(bram)] });
  assert.ok(!deep.some((t) => t.includes('lit')), String(deep));
  assert.ok(
    deep.some((t) => t.includes('between 6:00 and 18:00')),
    String(deep),
  );
  assert.deepEqual(red({ op: 'any', items: [bram, { op: 'all', items: [lit(true), late] }] }), []);
  const hears = { op: 'cue_perceived', npc: ref('npc', 'bram'), sense: 'hearing' };
  const rule = nodes(whyRows(hears as never, undefined, true)).map((n) =>
    String(n.props?.children),
  );
  assert.ok(
    rule.some((t) => t.startsWith('depends on who it is about: ')),
    String(rule),
  );
});

// Breaks (self-review): the hour or number so now left out where it is the limit's own; a pool asked in percent answered
// with its points.
test('Now is said where the line ends in a limit, and in the line’s own measure', () => {
  const night = { op: 'time_window', from: 6, to: 18 }; // it is 18:00: past the window, not in it
  assert.deepEqual(said(night), ['no: it is between 6:00 and 18:00. Now: 18:00.']);
  const pool = Object.values(game.world().resourceSpecs)[0]!;
  const full = { op: 'resource_compare', resource: ref('resource', pool.key) };
  const of = (more: object) => String(said({ ...full, ...more })[0]);
  assert.match(of({ at_least_percent: 1 }), /Now: 100%\.$/);
  assert.match(of({ at_least: 1 }), new RegExp(`Now: ${pool.start}\\.$`));
});

// Breaks: a line no cheat can change with no way on, or with a Set now that would be refused.
test('a no the playtest cannot be given by hand leads to what decides it', (t) => {
  const [opens, open]: [string[], typeof known.open] = [[], known.open];
  known.open = (id: string) => void opens.push(id);
  t.after(() => (known.open = open));
  const mine = { ...lit(true), npc: ref('npc', 'bram') };
  assert.deepEqual(buttons(mine).map(words), ['What sets it']);
  press(mine, 'What sets it');
  assert.deepEqual(opens, [`trace:${S}fact/lit`]);
});

// Breaks: the question over a condition the playtest does not run (its answer another's, or a crash); the answer open
// before it is asked; a rule judged as an action is; the file's own words judged, where a named condition or a pattern's stands for others.
test('under a condition a form draws, the question and the compiled one’s answer', (t) => {
  known.files = { [`${S}action/dig`]: 'actions/dig.json' };
  t.after(() => ((known.files = {}), opened.clear()));
  const at = { file: 'actions/dig.json', kind: 'actions' } as never;
  assert.equal(askNow(at, ['policy']), null); // not compiled yet
  actions = { [`${S}action/dig`]: { key: 'dig', policy: lit(true) } };
  const rows = () => nodes(askNow(at, ['policy']));
  const lines = () => rows().filter((n) => String(n.props?.children).startsWith('no: '));
  assert.equal(lines().length, 0);
  rows()
    .find((n) => n.props?.accessibilityRole === 'button')
    .props.onPress();
  assert.equal(lines().length, 1);
  // a rule's sound or smell is its event's: not judged by the room the player stands in
  const hears = { op: 'cue_perceived', npc: ref('npc', 'bram'), sense: 'hearing' };
  known.files = { [`${S}reaction/bark`]: 'reactions/bark.json' };
  rules = { [`${S}reaction/bark`]: { key: 'bark', when: hears } };
  opened.add('why reactions/bark.json when');
  const bark = nodes(askNow({ file: 'reactions/bark.json', kind: 'reactions' } as never, ['when']));
  assert.ok(bark.some((n) => String(n.props?.children).startsWith('depends on ')));
  const bundle = { file: 'areas/quay.json', kind: 'actions', entry: 2 } as never;
  assert.ok(askNow(bundle, ['actions', 'dig', 'policy']), 'an area file’s own');
  assert.equal(askNow(bundle, ['actions', 'other', 'policy']), null);
});

// Breaks: a spell or status offered to one who has it, or the press giving another fact or status, or forgetting it.
test('a spell not yet learned, or a status, is given to the player with one press', () => {
  const spell = (fact: string) => ({ target: { kind: 'spell', learned: ref('fact', fact) } });
  actions = { [`${S}action/lit`]: spell('lit'), [`${S}action/glow`]: spell('glow_known') };
  const under = (kind: string, at: string) => nodes(ability(kind, `${S}${at}`).now as never);
  const press = (kind: string, at: string) =>
    under(kind, at)
      .find((n) => n.props?.accessibilityRole === 'button')
      ?.props.onPress();
  sent.length = 0;
  press('actions', 'action/lit');
  press('actions', 'action/glow');
  assert.match(under('actions', 'action/glow').map(words).join(), /has learned it in the playtest/);
  press('statuses', 'status/wet');
  assert.deepEqual(sent, [
    { op: 'set_fact', fact: 'lit', value: true },
    { op: 'apply_status', status: 'wet' },
  ]);
});
