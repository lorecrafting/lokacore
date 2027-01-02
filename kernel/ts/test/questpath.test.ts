// play/questpath.ts on the showcase's three quests and the dream's: expected values read by hand from their source files.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { questPath } from '../play/questpath.ts';
import { fresh, prefix as D } from './dream_fixture.ts';
import { fragment } from './fragment.ts';

const { source, prefix, ref } = fragment('protocol/fixtures/toolbox_showcase_hash.json');
const at = (kind: string, key: string) => `${prefix}:${kind}/${key}`;
const path = (key: string, c = source) => questPath(c, at('quest', key));

// Breaks: another quest's answer or rule counted; an answer in the quest's own conversation not an ending; the time
// limit's outcome left out, or taken for an ending; what answers the quest taken for what ends it.
test('what starts, ends, fails and answers each quest', () => {
  const letter = at('dialogue', 'wat_letter');
  // Each greeting that still offers the letter.
  const offers = [
    'reeve_a_bill',
    'reeve_a_book',
    'reeve_a_night',
    'reeve_cheat',
    'reeve_met',
    'reeve_talk',
  ];
  assert.deepEqual(path('carry_letter'), {
    starts: offers.map((k) => ({ ref: at('dialogue', k), answer: 'accept' })),
    endings: [
      { outcome: 'burn', by: [{ ref: letter, answer: 'burn' }] },
      { outcome: 'deliver', by: [{ ref: letter, answer: 'deliver' }] },
    ],
    failures: [{ outcome: 'late', by: [], own: true }],
    after: [{ ref: at('reaction', 'letter_late') }],
  });
  assert.deepEqual(path('errand')!.endings, [
    {
      outcome: 'done',
      by: [{ ref: at('dialogue', 'wizard_awaiting_report'), answer: 'done' }],
    },
  ]);
  assert.equal(path('none'), undefined);
});

// Breaks: a rule or an action that starts, ends or fails the quest missed; one that does it twice listed twice; the
// quest's own offer missed, a person's or a room's.
test('rules, actions and its own offer', () => {
  const c = structuredClone(source);
  const quest = ref('quest', 'bounty');
  const step = (op: string, outcome?: string) => ({ op, quest, ...(outcome && { outcome }) });
  c.reactions[at('reaction', 'bounty_done')].steps.push(
    step('quest.activate'),
    step('quest.fail', 'fled'),
    step('quest.resolve', 'done'),
  );
  const act = Object.keys(c.scripted_actions)[0]!;
  c.scripted_actions[act].outcomes = { success: { steps: [step('quest.fail', 'fled')] } };
  const target = { kind: 'npc', npc: ref('npc', 'wat') };
  c.quests[at('quest', 'bounty')].offer = { label: 'x', target };
  const done = { ref: at('reaction', 'bounty_done') };
  const got = path('bounty', c)!;
  assert.equal(got.offer, at('npc', 'wat'));
  assert.deepEqual(got.starts, [{ ref: at('dialogue', 'aldous_talk'), answer: 'bounty' }, done]);
  assert.deepEqual(got.endings, [{ outcome: 'done', by: [done] }]);
  assert.deepEqual(got.failures, [{ outcome: 'fled', by: [done, { ref: act }] }]);
  const room = { kind: 'detail', room: ref('room', 'loft'), detail: 'x' };
  c.quests[at('quest', 'bounty')].offer = { label: 'x', target: room };
  assert.equal(path('bounty', c)!.offer, at('room', 'loft'));
});

// Breaks: the time limit lost behind a rule that fails it the same way, or a patrol said to have no end.
test('what the engine ends itself is said beside what else does', () => {
  const c = structuredClone(source);
  const quest = ref('quest', 'carry_letter');
  c.reactions[at('reaction', 'bounty_done')].steps.push({
    op: 'quest.fail',
    quest,
    outcome: 'late',
  });
  const late = { outcome: 'late', by: [{ ref: at('reaction', 'bounty_done') }], own: true };
  assert.deepEqual(path('carry_letter', c)!.failures, [late]);
  c.quests[at('quest', 'errand')] = { patrol: {} };
  assert.ok(path('errand', c)!.endings.some((e) => e.outcome === 'completed' && e.own));
});

// Breaks: a dream's quest, begun at the rest that brings it and ended by its last page, said to have neither.
test('a dream begins and ends its quest', () => {
  const by = { ref: `${D}:scene/fen_dream` };
  const dream = fresh().cartridge as unknown as Parameters<typeof questPath>[0];
  const got = questPath(dream, `${D}:quest/a_room`)!;
  assert.deepEqual(got.starts, [by]);
  assert.deepEqual(got.endings, [{ outcome: 'acknowledged', by: [by] }]);
});

// Breaks: an expedition said to have no start: the action its quest names begins it.
test("an expedition's own action starts it", () => {
  const { source: c, prefix: p } = fragment('protocol/fixtures/expedition_sampler_hash.json');
  const got = questPath(c, `${p}:quest/night_walk`)!;
  assert.deepEqual(got.starts, [{ ref: `${p}:action/begin_walk` }]);
});
