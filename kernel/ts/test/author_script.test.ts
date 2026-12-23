// A person's conversations as Build reads them (kernel/ts/play/script.ts): openers, and the lines they lead to.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { firstWords, scripts, type Dialogues } from '../play/script.ts';

const ref = (kind: string, key: string) => ({
  cartridge_id: 'c',
  cartridge_version: '1.0.0',
  kind,
  key,
});
/** Dialogues by key: the speaker, `then` of each choice, and anything else. */
const talk = (said: Record<string, [string, Record<string, object>, object?]>) =>
  Object.fromEntries(
    Object.entries(said).map(([key, [npc, choices, more]]) => [
      `c@1.0.0:dialogue/${key}`,
      { key, npc: ref('npc', npc), choices, ...more },
    ]),
  ) as unknown as Dialogues;
const read = (all: Dialogues) =>
  scripts(all, 'c@1.0.0:npc/nell').map((s) =>
    s.map((l) => [l.ref.split('/')[1], l.from?.choice].filter(Boolean).join('<')),
  );

// Breaks: conversations out of the order the engine tries them, another person's among them, a line led to standing as
// a conversation, a loop never ending, a failed test's line lost, or a line nothing opens hidden from its author.
test('a conversation is its opener and the lines its answers lead to, in the order they are tried', () => {
  const all = talk({
    b_open: ['nell', { ask: { then: 'more' }, try: { then: 'end', then_failed: 'laughs' } }],
    a_open: ['nell', { bye: {}, pass: { then: 'hob_more' } }],
    more: ['nell', { back: { then: 'b_open' }, on: { then: 'last' } }, { entry: false }],
    last: ['nell', { again: { then: 'more' } }, { entry: false }],
    laughs: ['nell', { bye: {} }, { entry: false }],
    lost: ['nell', { bye: {} }, { entry: false }],
    hob_talk: ['hob', { ask: { then: 'hob_more' } }],
    hob_more: ['hob', { bye: {} }, { entry: false }],
  });
  assert.deepEqual(read(all), [
    ['a_open'],
    ['b_open', 'more<ask', 'laughs<try', 'last<on'],
    ['lost'],
  ]);
});

// Breaks: a conversation listed again as a line of one that leads to it.
test('one marked to open always stands alone: what it shuts out is listed after', () => {
  const all = talk({
    a: ['nell', { bye: {} }],
    b: ['nell', { bye: {} }, { entry: true }],
    c: ['nell', { on: { then: 'b' } }, { keyword: 'ale' }],
  });
  assert.deepEqual(read(all), [['b'], ['c'], ['a']]);
});

// Breaks: a fold as long as its line, cut inside a word, or showing a link's brackets.
test('a line folds to its first words', () => {
  assert.equal(firstWords('Ask [Hob](hob) then.'), 'Ask Hob then.');
  assert.equal(firstWords('one two three', 9), 'one two…');
});

// Breaks: a loop's head listed after a plain opener with a later key; the engine tries openers by key, however found.
test('conversations stand in key order, one that heads a loop among them', () => {
  const all = talk({
    z_open: ['nell', { bye: {} }],
    b_more: ['nell', { back: { then: 'a_hub' } }],
    a_hub: ['nell', { on: { then: 'b_more' }, bye: {} }],
  });
  assert.deepEqual(read(all), [['a_hub', 'b_more<on'], ['z_open']]);
});

// Breaks: one the engine never tries passed off as the next in the order (one marked `entry` shuts it out).
test('what nothing opens says so', () => {
  const all = talk({ b: ['nell', { bye: {} }, { entry: true }], c: ['nell', { bye: {} }] });
  const shut = scripts(all, 'c@1.0.0:npc/nell').map(([l]) => [l!.ref.split('/')[1], l!.shut]);
  assert.deepEqual(shut, [
    ['b', undefined],
    ['c', true],
  ]);
});
