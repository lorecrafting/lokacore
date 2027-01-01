// What the real linter prints, said in Build's words (build/lintsaid.ts): checks.test.ts's sentences are copied by hand.
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { test } from 'node:test';
import { lintLines } from '../../../kernel/ts/play/live.ts';

const root = join(import.meta.dirname, '../../..');
const tide = { op: 'sky', tide: 'high' };
const always = { op: 'all', items: [] };
const seeks = (item: string) => ({ objective: { evidence: 'current_state', policy: { op: 'has_item', item } } }); // prettier-ignore
const held = (item: string) => ({ [item]: { role: 'item', item } });
const loose = { location: { in: 'room', room: 'hall' }, give_allowed: false };
const full = { bands: [{ at_percent: 100, tone: 'normal' }] };
const sets = (fact: string) => [{ op: 'fact.assign', fact, value: true }];
const on = (fact: string) => ({ event: 'fact_changed', fact });
/** A world with every kind of finding Build has words for; the first four are of the quests no one can finish. */
const world = {
  'items/rope.json': { location: loose.location },
  'reactions/done.json': {
    on: { event: 'choice_resolved', choice: 'pass' },
    steps: [{ op: 'quest.resolve', quest: 'chime' }],
  },
  'dialogues/offer.json': {
    keyword: 'k',
    roles: held('bead'),
    choices: { take: { accept: 'bell' } },
  },
  'dialogues/hand_in.json': {
    keyword: 'k',
    quest: 'bell',
    roles: { ...held('rope'), ysa: { role: 'npc', npc: 'ysa' } },
    choices: { give: { hand_over: { item: 'rope', to: 'ysa' } } },
  },
  'npcs/ysa.json': { capacity: 1, room: 'hall' },
  'dialogues/pass.json': {
    keyword: 'k',
    roles: held('clapper'),
    choices: { pass: { hand_over: { item: 'clapper' } } },
  },
  'quests/bell.json': seeks('rope'),
  'quests/chime.json': seeks('clapper'),
  'quests/lost.json': { objective: {} },
  'items/bead.json': loose,
  'items/clapper.json': loose,
  'scenes/a.json': {
    on: { story_point: 'p', outcome: 'b' },
    on_end: { story_point: 'p', outcome: 'a' },
    steps: [],
  },
  'scenes/b.json': {
    on: { story_point: 'p', outcome: 'a' },
    on_end: { story_point: 'p', outcome: 'b' },
    steps: [],
  },
  'facts.json': {
    facts: {
      lit: { value_type: { type: 'bool', default: false } },
      dug: { value_type: { type: 'int', default: 0, maximum: 3 }, meaning: 'm' },
      tolls: { value_type: { type: 'int', default: 0 }, meaning: 'm' },
    },
  },
  'rooms/tests.json': {
    variants: [
      { when: { op: 'fact_compare', fact: 'lit', equals: true } },
      { when: { op: 'fact_at_least', fact: 'dug', at_least: 9 } },
      { when: { op: 'fact_at_least', fact: 'tolls', at_least: 2 } },
    ],
  },
  'reactions/dawn.json': {
    on: { event: 'clock_hour' },
    steps: [{ op: 'quest.resolve', quest: 'chime' }, ...sets('rung')],
  },
  'reactions/bell.json': { on: on('rung'), steps: [{ op: 'population.suppress' }] },
  'reactions/ding.json': { on: on('ding'), steps: sets('dong') },
  'reactions/dong.json': { on: on('dong'), steps: sets('ding') },
  'dialogues/gated.json': { name: 'gated', choices: { a: { policy: tide }, b: { policy: tide } } },
  'dialogues/nameless.json': {
    choices: { go: { label: 'go', story_point: 'fate/told' }, leave: { label: 'leave' } },
  },
  'rooms/hall.json': {
    description: 'hall',
    ambient: [{ when: tide }, { when: tide }],
    variants: [{ description: 'd' }, { when: tide }],
    exits: { north: { to: 'ford' } },
    details: {
      slate: { readable: { label: 'read' } },
      bench: { bed: {} },
      hearth: { aliases: ['hearth'] },
    },
  },
  'areas/fen/rooms/ford.json': {},
  'areas/moor/rooms/tor.json': { exits: { east: { to: 'ford' }, west: { to: 'ford' } } },
  'actions/rake.json': {
    target: { kind: 'detail', room: 'hall', detail: 'hearth' },
    policy: always,
  },
  'actions/pull.json': { policy: tide },
  'actions/pour.json': { target: { tool: { liquid: 'oil' } } },
  'items/lamp.json': { ...loose, fuel: { kind: 'source', supply: 'wick' } },
  'items/wick.json': { location: { in: 'template' }, fuel: { kind: 'supply', initial: 0 } },
  'items/cup_1.json': { ...loose, name: 'cup' },
  'items/cup_2.json': { ...loose, name: 'cup', give_allowed: true },
  'statuses/wet.json': { name: 'wet' },
  'resources.json': { resources: { mv: full } },
  'text.json': {
    cup: 'a cup',
    go: 'Go on.',
    leave: 'Leave her be',
    wet: 'Wet',
    hall: 'A [slate](slate).',
    board: 'Cooking: learned.',
  },
  'cartridge.json': { entry: 'hall', world: full },
};

// Break: a finding reworded in lib/loka/content/lint*.ex, so its row here is the linter's own words, and a quest no one
// can finish comes last; or an hourly rule's quest shown to the author without its name.
test('Build has its own words for what the linter prints, the quests no one can finish first', async () => {
  await import('../book/__tests__/combat-book.test.ts');
  const { tidy } = await import('./build/checksaid.ts');
  const { known } = await import('./build/known.ts');
  const { findings, findingSaid } = await import('./build/lintsaid.ts');
  const dir = mkdtempSync(join(tmpdir(), 'loka-lintsaid-'));
  try {
    for (const [file, doc] of Object.entries(world)) {
      mkdirSync(dirname(join(dir, file)), { recursive: true });
      writeFileSync(join(dir, file), JSON.stringify(doc));
    }
    const { status, stderr } = spawnSync('mix', ['loka.lint', dir, '--faults'], {
      cwd: root,
      encoding: 'utf8',
    });
    const all = findings({ lint: lintLines(status, stderr) }); // mix says more there, as that it waits for a lock
    assert.deepEqual(
      all.slice(0, 4).map((f) => f.file),
      Object.keys(world).slice(0, 4),
    );
    const said = (f: (typeof all)[number]) =>
      findingSaid(f, () => () => {})
        .map((p) => (typeof p === 'string' ? p : p.text))
        .join('');
    assert.deepEqual(
      all.filter((f) => said(f).endsWith(`${tidy(f.words)}.`)),
      [],
    );
    const ref = 'w@1:quest/chime';
    Object.assign(known, {
      nodes: [{ kind: 'quest', ref }],
      story: { names: { [ref]: 'The Lost Chime' } },
    });
    const dawn = all.map(said).find((x) => x.includes('finishes the quest'));
    Object.assign(known, { nodes: [], story: undefined });
    assert.match(dawn!, /quest “The Lost Chime” .* “the goal of The Lost Chime is met”\.$/);
    assert.equal(all.length, 37, stderr); // no kind planted above went unfound
  } finally {
    rmSync(dir, { recursive: true });
  }
});
