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
};
const { game } = elapsedHost(undefined, undefined, bundled(c));
const sent: unknown[] = [];
let actions: Record<string, object> = {};
give({
  game,
  canon: () => ({ scripted_actions: actions }),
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
    'yes: bram is here. Now: in ferry_landing.',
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
    'yes: bram is here. Now: in ferry_landing.',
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
// before it is asked; the file's own words judged, where a named condition or a pattern's stands for others.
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
  const bundle = { file: 'areas/quay.json', kind: 'actions', entry: 2 } as never;
  assert.ok(askNow(bundle, ['actions', 'dig', 'policy']), 'an area file’s own');
  assert.equal(askNow(bundle, ['actions', 'other', 'policy']), null);
});
