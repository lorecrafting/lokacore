// Build mode's ghost lines (kernel/ts/play/ghosts.ts) on a hand-made cartridge and view.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DARK, ghosts, NOT_HERE, NOT_OFFERED, UNSEEN, type Cartridge } from '../play/ghosts.ts';
import { gameView } from '../src/index.ts';
import { fragment } from './fragment.ts';
import type { GameView } from '../src/contracts.gen.ts';

const ref = (kind: string, key: string) => ({
  cartridge_id: 'c',
  cartridge_version: '1',
  kind,
  key,
});
const at = (key: string) => ref('room', key);
const NIGHT = { op: 'time_window', from: 20, to: 6 } as const;
const CART = {
  npcs: {
    'c@1:npc/thief': {
      key: 'thief',
      name: 'npc.thief.short',
      room: at('yard'),
      perception: { discovered: ref('fact', 'saw_thief') },
    },
    'c@1:npc/smith': { key: 'smith', name: 'npc.smith.short', room: at('yard') },
    'c@1:npc/far': { key: 'far', name: 'npc.far.short', room: at('hall') },
  },
  items: {
    'c@1:item/coin': {
      key: 'coin',
      name: 'item.coin.short',
      location: { in: 'room', room: at('yard') },
    },
    'c@1:item/held': {
      key: 'held',
      name: 'item.held.short',
      location: { in: 'npc', room: at('yard') },
    },
  },
  rooms: {
    'c@1:room/yard': {
      key: 'yard',
      variants: [
        { when: NIGHT, description: 'room.yard.night' },
        { when: { op: 'sky', lunar: 'full' }, description: 'room.yard.moon' },
      ],
    },
  },
  scripted_actions: {
    'c@1:action/dig': {
      key: 'dig',
      name: 'actions.dig',
      policy: NIGHT,
      target: { kind: 'detail', room: at('yard') },
    },
    'c@1:action/pray': {
      key: 'pray',
      name: 'actions.pray',
      target: { kind: 'detail', room: at('hall') },
    },
    'c@1:action/sing': { key: 'sing', name: 'actions.sing', target: { kind: 'actor' } },
  },
  dialogues: {
    'c@1:dialogue/haggle': {
      key: 'haggle',
      prompt: 'dialogue.haggle.prompt',
      npc: ref('npc', 'smith'),
    },
    'c@1:dialogue/whisper': {
      key: 'whisper',
      prompt: 'dialogue.whisper.prompt',
      npc: ref('npc', 'thief'),
      choices: { pry: { then: 'pry' } },
    },
    'c@1:dialogue/pry': { key: 'pry', prompt: 'dialogue.pry.prompt', npc: ref('npc', 'thief') },
    'c@1:dialogue/aside': {
      key: 'aside',
      prompt: 'dialogue.aside.prompt',
      npc: ref('npc', 'thief'),
      entry: false,
    },
    'c@1:dialogue/gossip': {
      key: 'gossip',
      prompt: 'dialogue.gossip.prompt',
      npc: ref('npc', 'smith'),
    },
  },
} as Cartridge;
const IDS = {
  'c@1:npc/thief': 'e1',
  'c@1:npc/smith': 'e2',
  'c@1:npc/far': 'e3',
  'c@1:item/coin': 'e4',
};
// Only the fields ghosts reads, where the kernel puts them: who is drawn with the talks they offer,
// a detail action on its notice (on a board), the place's own actions and the words the room drew.
const offer = (keys: string[]) => keys.map((action_key) => ({ action_key }));
const view = (entities: string[], talks: string[], details: string[], drawn = 'room.yard.moon') =>
  ({
    entities: entities.map((id, i) => ({ id, actions: offer(i ? [] : talks) })),
    actions: offer(['look']),
    notice_boards: [{ notices: [{ actions: offer(details) }] }],
    place: { description: { key: drawn } },
  }) as unknown as GameView;
const lines = (v: GameView) =>
  ghosts(v, CART, 'yard', IDS).map((g) => `${g.kind}:${g.key} ${g.words} | ${g.reason}`);

// Breaks caught: a drawn person, a drawn item or an offered talk still ghosted (`!seen`/`!offered` dropped, or a
// talk looked for only in the place's actions);
// someone placed in another room ghosted here; an item a person holds ghosted; the variant in force ghosted;
// a non-detail action ghosted in every room; a perception gate said as the generic reason.
test('ghosts: what is placed here and not drawn, each with its reason; nothing drawn or elsewhere', () => {
  assert.deepEqual(lines(view(['e2', 'e4'], ['haggle'], [])), [
    'npc:thief npc.thief.short | hidden until saw thief is yes',
    'variant:yard room.yard.night | only when: it is between 20:00 and 6:00',
    'action:dig actions.dig | only when: it is between 20:00 and 6:00',
  ]);
  // Break: a hidden person's condition left out, so why says only where they are
  const [thief] = ghosts(view([], [], []), CART, 'yard', IDS);
  assert.deepEqual(thief!.when, {
    op: 'fact_compare',
    fact: ref('fact', 'saw_thief'),
    equals: true,
  });
});

// Breaks caught: a detail action offered on a board's notice still ghosted; a dialogue of someone not drawn
// ghosted (the `seen(npc)` filter dropped); a speaker's other dialogue ghosted while one talk is offered;
// a follow-up (an answer's `then`) or an `entry: false` dialogue ghosted; an ungated absent person or
// room item not ghosted; an action or dialogue with no policy given a policy reason.
test('ghosts: the dialogue of who is drawn but not offered; absent people and items say not here', () => {
  assert.deepEqual(lines(view(['e1'], [], ['dig'], 'room.yard.night')), [
    `npc:smith npc.smith.short | ${NOT_HERE}`,
    `item:coin item.coin.short | ${NOT_HERE}`,
    'variant:yard room.yard.moon | only when: it is full moon',
    `dialogue:whisper dialogue.whisper.prompt | ${NOT_OFFERED}`,
  ]);
});

// Breaks caught: a keyword dialogue ghosted (a talk never opens one, row G9); an `entry: true` dialogue an
// answer leads to not ghosted; the speaker's other dialogues ghosted beside their `entry: true` one.
test('ghosts: a dialogue ghost is the way in the kernel would offer', () => {
  const said = (key: string, more = {}) => ({
    key,
    prompt: key,
    npc: ref('npc', 'thief'),
    ...more,
  });
  const dialogues = {
    'c@1:dialogue/greet': said('greet', { entry: true }),
    'c@1:dialogue/aside': said('aside', { entry: false, choices: { a: { then: 'greet' } } }),
    'c@1:dialogue/whisper': said('whisper'),
    'c@1:dialogue/rumor': said('rumor', { keyword: 'rumor', npc: ref('npc', 'smith') }),
  };
  const talks = ghosts(
    view(['e1', 'e2'], [], []),
    { ...CART, dialogues } as Cartridge,
    'yard',
    IDS,
  );
  assert.deepEqual(
    talks.filter((g) => g.kind === 'dialogue').map((g) => g.key),
    ['greet'],
  );
});

// Breaks: whoever is in the room but unseen said to be elsewhere, in the dark or by their own hiding; a condition met
// already still given as what hides them, or one not met lost to the dark; an action given the dark in a lit room.
test('ghosts: who is here but unseen says so, and a condition that holds is no reason', () => {
  const ferry = fragment('protocol/fixtures/cartridge_ferry_hash.json');
  const here = 'ferry_landing';
  const BRAM = `${ferry.prefix}:npc/bram`;
  const FOUND = `${ferry.prefix}:fact/found`;
  /** Each ghost's reason where the cartridge has `change`; `gone`: Bram has walked to the green; `blank`: none is drawn. */
  const reasons = (change: (c: any) => void, { gone = false, blank = false } = {}) => {
    const start = ferry.genesis((c) => {
      c.facts[FOUND] = {
        key: 'found',
        meaning: 'Bram was found.',
        scopes: ['player'],
        value_type: { type: 'bool', default: true },
        version: 1,
      };
      change(c);
    });
    const green = start.roomIds[`${ferry.prefix}:room/village_green`]!;
    const containers = { ...start.state.containers, [start.entityIds[BRAM]!]: green };
    const w = gone ? { ...start, state: { ...start.state, containers } } : start;
    const view = gameView(w);
    const c = w.cartridge as unknown as Cartridge;
    const seen = blank ? { ...view, entities: [] } : view;
    const all = ghosts(seen, c, here, w.entityIds, undefined, w);
    return Object.fromEntries(all.map((g) => [g.key, g.reason]));
  };
  const dark = (c: any) => (c.rooms[`${ferry.prefix}:room/${here}`].dark = true);
  const found = (met: boolean) => (c: any) => {
    c.npcs[BRAM].perception = { discovered: ferry.ref('fact', 'found') };
    c.facts[FOUND].value_type.default = met;
  };
  const hidden = 'hidden until found is yes';
  const none = () => {};
  assert.equal(reasons(none).bram, undefined);
  const unlit = reasons(dark);
  assert.deepEqual([unlit.bram, unlit.lantern, unlit.coil_rope], [DARK, DARK, DARK]);
  const nightly = (c: any) => {
    dark(c); // and its own condition, which is a no: the first thing to say
    c.scripted_actions[`${ferry.prefix}:action/coil_rope`].policy = NIGHT;
  };
  assert.equal(reasons(nightly).coil_rope, 'only when: it is between 20:00 and 6:00');
  assert.equal(reasons(dark, { gone: true }).bram, NOT_HERE);
  assert.equal(reasons((c) => (dark(c), found(false)(c))).bram, hidden);
  assert.equal(reasons(found(false)).bram, hidden);
  assert.equal(reasons(found(true), { gone: true }).bram, NOT_HERE);
  assert.equal(reasons(none, { blank: true }).bram, UNSEEN);
});
