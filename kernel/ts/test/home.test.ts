// Where each thing lives (home.ts; docs/system/book-ui.md, Where each thing lives), over a small game whose homes are
// read off that table by hand, and over the largest sampler.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, test } from 'node:test';
import { homes } from '../play/home.ts';
import { names } from '../play/story_counts.ts';

const dir = mkdtempSync(join(tmpdir(), 'loka-home-'));
after(() => rmSync(dir, { recursive: true, force: true }));
const ref = (kind: string, key: string) => ({
  cartridge_id: 'w',
  cartridge_version: '1',
  kind,
  key,
});
mkdirSync(join(dir, 'areas'));
const at = (kind: string, key: string) => `w@1:${kind}/${key}`;
const under = (kind: string, all: Record<string, object>) =>
  Object.fromEntries(Object.entries(all).map(([k, d]) => [at(kind, k), d]));
const [barn, bess, coin] = [ref('room', 'barn'), ref('npc', 'bess'), ref('item', 'coin')];
const rule = (event: string, filters = {}) => ({ on: { event, ...filters }, steps: [] });
/** The homes of `reactions` in a world with a barn, Bess, a coin and `more`; `own`: each rule's file. */
const homed = (reactions: Record<string, object>, more = {}, own: Record<string, string> = {}) => {
  const game = {
    rooms: under('room', { barn: { actions: ['sing'] }, yard: {} }),
    npcs: under('npc', { bess: {} }),
    items: under('item', { coin: {} }),
    reactions: under('reaction', reactions),
    ...more,
  };
  const files = Object.keys(reactions).map((k) => [
    at('reaction', k),
    own[k] ?? `reactions/${k}.json`,
  ]);
  return homes(game, dir, Object.fromEntries(files.filter(([, f]) => f)));
};
const of = (all: ReturnType<typeof homes>, kind: string) =>
  Object.fromEntries(
    Object.entries(all).flatMap(([r, h]) =>
      r.includes(`:${kind}/`) ? [[r.split('/')[1], h.at]] : [],
    ),
  );

// Breaks: a rule shown with the person it names and not the room, or the witness's before the event's own thing.
test('a rule lives with the first thing its when names: room, person, item, then the rest', () => {
  const got = homed({
    both: rule('entity_entered_room', { npc: bess, room: barn }),
    person: rule('asked', { npc: bess, topic: ref('topic', 'ale') }),
    dropped: rule('item_acquired', { item: coin, witness: bess }),
    quest: rule('quest_resolved', { quest: ref('quest', 'errand'), outcome: 'done' }),
    seen: rule('item_acquired', { witness: bess }),
  });
  assert.deepEqual(of(got, 'reaction'), {
    both: at('room', 'barn'),
    person: at('npc', 'bess'),
    dropped: at('item', 'coin'),
    quest: at('quest', 'errand'),
    seen: at('npc', 'bess'),
  });
});

// Breaks: a rule about an action, a check or an answer that lands in the Project panel, away from what it names.
test('a rule on an action, a check or an answer lives where that one does', () => {
  const detail = { kind: 'detail', room: barn, detail: 'wheel' };
  const got = homed(
    {
      done: rule('action_completed', { action: 'turn' }),
      passed: rule('check_passed', { check: 'grip' }),
      charmed: rule('check_failed', { check: 'charm' }),
      picked: rule('choice_resolved', { choice: 'bye' }),
    },
    {
      scripted_actions: under('action', { turn: { target: detail, check: { key: 'grip' } } }),
      dialogues: under('dialogue', {
        hello: { npc: bess, choices: { bye: { check: { key: 'charm' } } } },
      }),
    },
  );
  assert.deepEqual(of(got, 'reaction'), {
    done: at('room', 'barn'),
    passed: at('room', 'barn'),
    charmed: at('npc', 'bess'),
    picked: at('npc', 'bess'),
  });
});

// Breaks: a rule that names nothing lost from its area's page, or one about an act of no place kept from it.
test('a rule that names nothing lives in its area, else in the Project panel', () => {
  const got = homed(
    {
      hour: rule('clock_hour'),
      tide: rule('clock_hour'),
      cast: rule('action_completed', { action: 'spark' }),
      noon: rule('clock_hour'),
    },
    { scripted_actions: under('action', { spark: { target: { kind: 'spell', word: 'spark' } } }) },
    {
      tide: 'areas/shore/reactions/tide.json',
      cast: 'areas/shore/reactions/cast.json',
      noon: 'areas/inn.json',
    },
  );
  assert.deepEqual(of(got, 'reaction'), {
    hour: '',
    tide: 'area:shore',
    cast: 'area:shore',
    noon: 'area:inn',
  });
});

test('an action lives in the room of its detail or that lists it, else in the Project panel', () => {
  const target = (t: object) => ({ target: t });
  const got = homed(
    {},
    {
      scripted_actions: under('action', {
        turn: target({ kind: 'detail', room: barn, detail: 'wheel' }),
        fish: target({ kind: 'use', tool: { tag: 'rod' } }),
        spark: target({ kind: 'spell', word: 'spark' }),
      }),
      actions: under('action', { sing: { command: 'sing' }, wave: { command: 'wave' } }),
    },
  );
  assert.deepEqual(of(got, 'action'), {
    turn: at('room', 'barn'),
    fish: '',
    spark: '',
    sing: at('room', 'barn'),
    wave: '',
  });
});

test('spawns live in their home room, a restock with what it fills, a service with its person', () => {
  const got = homed(
    {},
    {
      populations: under('population', { rats: { home: barn, area: [ref('room', 'yard'), barn] } }),
      replenish: under('replenish', {
        stock: { from: { in: 'room', room: ref('room', 'yard') }, to: { in: 'npc', npc: bess } },
      }),
      services: under('service', { bed: { provider: bess } }),
      transports: under('transport', { ferry: { room: barn, destination: ref('room', 'yard') } }),
    },
  );
  const all = ['population', 'replenish', 'service', 'transport'].map(
    (k) => Object.values(of(got, k))[0],
  );
  assert.deepEqual(all, [
    at('room', 'barn'),
    at('npc', 'bess'),
    at('npc', 'bess'),
    at('room', 'barn'),
  ]);
});

// Breaks: a copy the compiler made listed as its own rule, with no file to open; a pattern's zone missed;
// a rule's stretch after a wait listed as a second rule.
test('a copied rule names the file it is written in, and a stretch after a wait is not listed', () => {
  const put = (rel: string, doc: object) => writeFileSync(join(dir, rel), JSON.stringify(doc));
  for (const d of ['reactions', 'behaviours', 'npcs', 'items'])
    mkdirSync(join(dir, d), { recursive: true });
  put('reactions/drip.json', { zone: 'cave', ...rule('entity_entered_room') });
  put('reactions/leak.json', { extends: 'drip' });
  put('behaviours/spoils.json', { reactions: { take: rule('item_acquired') } });
  put('items/coin.json', { behaviours: [{ behaviour: 'spoils', with: {} }] });
  const enters = rule('entity_entered_room', { room: barn });
  const got = homed(
    {
      drip_barn: enters,
      leak_barn: enters,
      take_coin: rule('item_acquired', { item: coin }),
      hour: rule('clock_hour'),
      hour_wait_1: rule('clock_hour'),
    },
    {},
    { drip_barn: '', leak_barn: '', take_coin: '', hour_wait_1: '' },
  );
  const every = { at: 'area:cave', room: at('room', 'barn') };
  assert.deepEqual(got, {
    [at('reaction', 'drip_barn')]: { ...every, from: 'reactions/drip.json', rule: 'drip' },
    [at('reaction', 'leak_barn')]: { ...every, from: 'reactions/leak.json', rule: 'leak' },
    [at('reaction', 'take_coin')]: {
      at: at('item', 'coin'),
      from: 'behaviours/spoils.json',
      rule: 'take',
      by: 'spoils',
    },
    [at('reaction', 'hour')]: { at: '' },
  });
});

// Breaks: a rule opening another behaviour's, whose rule has the same name, so an edit changes someone else.
test("a behaviour's rule names the behaviour its holder takes, its own or its pattern's", () => {
  const put = (rel: string, doc: object) => writeFileSync(join(dir, rel), JSON.stringify(doc));
  const greet = { reactions: { greet: rule('asked') } };
  put('behaviours/gruff.json', greet);
  put('areas/pen.json', { behaviours: { warm: greet } });
  put('npcs/kin.json', { abstract: true, behaviours: ['warm'] });
  put('npcs/ann.json', { behaviours: ['gruff'] });
  put('npcs/bob.json', { extends: 'kin' });
  const asked = (key: string) => rule('asked', { npc: ref('npc', key) });
  const got = homed(
    { greet_ann: asked('ann'), greet_bob: asked('bob') },
    { npcs: under('npc', { ann: {}, bob: {} }) },
    { greet_ann: '', greet_bob: '' },
  );
  const [ann, bob] = Object.values(got);
  assert.deepEqual([ann!.by, ann!.from], ['gruff', 'behaviours/gruff.json']);
  assert.deepEqual([bob!.by, bob!.from], ['warm', 'areas/pen.json']);
});

// Slice 7's gate. Breaks: a rule or action no page lists, or one whose home is nothing in the world.
test('every rule and action of the largest sampler has one home, and it is there', () => {
  const kat = join(import.meta.dirname, '../../../protocol/fixtures/toolbox_showcase_hash.json');
  const c = JSON.parse(JSON.parse(readFileSync(kat, 'utf8')).canonical);
  const got = homes(c, dir, new Proxy({}, { get: () => 'reactions/x.json' })); // each in a file of its own
  const all = [
    ...Object.keys(c.reactions!),
    ...Object.keys(c.scripted_actions!),
    ...Object.keys(c.actions!),
  ];
  assert.ok(all.length > 150);
  const there = new Set(Object.values(c).flatMap((s) => Object.keys(s ?? {})));
  assert.deepEqual(
    all.filter((r) => !got[r] || (got[r].at && !there.has(got[r].at))),
    [],
  );
});

test("a rule is called by its when, in the names of what it's about", () => {
  const defs = new Map<string, unknown>([
    [at('room', 'barn'), { name: 'k' }],
    [at('reaction', 'x'), rule('entity_entered_room', { room: barn, npc: bess })],
    [at('reaction', 'hour'), rule('clock_hour')],
  ]);
  const got = names(defs, { k: 'The Barn' });
  assert.equal(got[at('reaction', 'x')], 'When bess enters The Barn');
  assert.equal(got[at('reaction', 'hour')], 'Every hour'); // not `When every hour`
});
