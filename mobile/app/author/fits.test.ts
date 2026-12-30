// What a by-name field offers beyond its kind (docs/system/book-ui.md "Author mode"): the compiler
// refuses the rest, so each row names a thing of the right kind the field must not offer.
// mutate-covers: author/build/fits.ts
import assert from 'node:assert/strict';
import test from 'node:test';
import { settable } from './build/factrow.ts';
import { fitted, fitting, inside, patterns, pooled, runs } from './build/fits.ts';
import { give, patrols } from './build/given.ts';
import { known } from './build/known.ts';

const at = (key: string) => ({ kind: 'k', key });
// the build keys each thing by its whole reference
const refs = (kind: string, all: object) =>
  Object.fromEntries(Object.entries(all).map(([k, v]) => [`w@0.0.1:${kind}/${k}`, v]));
const fact = (key: string, more: object) =>
  ({ key, value_type: { type: 'bool' }, scopes: ['player'], ...more }) as never;

test('a field that names a thing leaves out those of its kind the compiler refuses there', () => {
  give({
    canon: () => ({
      npcs: refs('npc', {
        bram: { room: at('hall'), resource_starts: { coin: 5 } },
        wolf: { room: at('wood'), attack: {} },
        bear: { room: at('den'), attack: {} },
        cook: { room: at('hall'), resource_starts: { shell: 1 } },
        monk: { room: at('hall'), resource_starts: { calm: 1 } },
      }),
      resources: refs('resource', { coin: { gain: 0 }, shell: { gain: 0 }, calm: { gain: 1 } }),
      quests: refs('quest', { rounds: { patrol: {} }, errand: {} }),
      actions: refs('action', { buy: { command: 'use_service' } }),
      items: refs('item', {
        oil: { fuel: { kind: 'supply', unit: 'cup' } },
        wax: { fuel: { kind: 'supply', unit: 'stick' } },
        cup: {},
        fang: { location: { npc: at('wolf') } },
        ring: { location: { npc: at('bram') } },
        pelt: { location: { npc: at('wolf') } },
      }),
    }),
  } as never);
  const all = (kind: string, path: unknown[], keys: string[], doc: object, facts?: never[]) =>
    fitting(path as never, kind, keys, facts, doc);
  const people = ['bram', 'wolf', 'bear'];
  const rooms = ['hall', 'wood', 'den'];
  const kill = (row: object) => ({ world: { death_credit: [row] } });
  const row = ['world', 'death_credit', 0];
  const pools = ['coin', 'hp'];
  // what the one paid has, whether they carry the player or do them a service
  assert.deepEqual(all('resource', ['currency'], pools, { recipient: at('bram') }), ['coin']);
  assert.deepEqual(all('resource', ['currency'], pools, { provider: 'bram' }), ['coin']);
  // who can be paid for a way, in their own money (turns.ts `fares`), never a beast nor one whose pool refills; who has
  // the coin a service is paid in; and a new one has it
  const payees = ['bram', 'cook', 'monk', 'wolf'];
  assert.deepEqual(all('npc', ['recipient'], payees, { currency: at('coin') }), ['bram', 'cook']);
  assert.deepEqual(all('npc', ['provider'], payees, { currency: 'coin' }), ['bram']);
  assert.deepEqual(all('resource', ['currency'], ['calm'], { recipient: 'monk' }), []);
  assert.deepEqual(all('resource', ['choices', 0, 'lesson_payment', 'resource'], ['calm'], { npc: 'monk' }), ['calm']); // prettier-ignore
  assert.deepEqual(fitted(['recipient'], 'npc', { currency: at('coin') }), { resource_starts: { coin: 0 } }); // prettier-ignore
  // who can be fought, in the room they are in, whichever of the two is chosen first
  assert.deepEqual(all('npc', [...row, 'npc'], people, kill({})), ['wolf', 'bear']);
  assert.deepEqual(all('npc', [...row, 'npc'], people, kill({ room: 'den' })), ['bear']);
  assert.deepEqual(all('room', [...row, 'room'], rooms, kill({ npc: 'wolf' })), ['wood']);
  // a lesson pays its own teacher
  assert.deepEqual(all('npc', ['choices', 0, 'lesson_payment', 'to'], people, { npc: 'bram' }), ['bram']); // prettier-ignore
  // a light is refilled in its own measure
  assert.deepEqual(all('item', ['fuel', 'supply'], ['oil', 'wax', 'cup'], { fuel: { unit: 'cup' } }), ['oil']); // prettier-ignore
  assert.deepEqual(all('action', ['on', 'action'], ['buy', 'ring', 'new'], {}), ['ring', 'new']); // a command's never completes
  // a body drops what its person holds
  assert.deepEqual(
    fitting(['drops', 0] as never, 'item', ['cup', 'fang'], [], {}, 'npcs/wolf.json'),
    ['fang'],
  );
  // a shop sells what its keeper starts with, stolen goods whatever anyone does, and each thing once
  const wares = (offers: object[], more = {}, at: (string | number)[] = ['item']) =>
    fitting(['shop', 'offers', 0, ...at], 'item', ['cup', 'fang', 'ring', 'pelt'], [], { shop: { offers }, ...more }, 'npcs/wolf.json'); // prettier-ignore
  assert.deepEqual(wares([{ item: 'fang' }]), ['fang', 'pelt']);
  assert.deepEqual(wares([{ stolen: true }]), ['fang', 'ring', 'pelt']);
  assert.deepEqual(wares([{ item: 'fang' }, { item: 'pelt' }]), ['fang']);
  assert.deepEqual(wares([{ item: 'fang', stock: { items: ['fang', 'pelt'] } }]), ['fang']);
  assert.deepEqual(wares([{}], { abstract: true }), ['cup', 'fang', 'ring', 'pelt']);
  const stock = { item: 'fang', stock: { items: ['fang', ''] } };
  assert.deepEqual(wares([stock], {}, ['stock', 'items', 1]), ['pelt']);
  assert.deepEqual(wares([stock, { item: 'pelt' }], {}, ['stock', 'items', 1]), []);
  // while the world does not compile nothing is left out by the last build, only what the file itself says
  known.said = [{ severity: 'error' }] as never;
  assert.deepEqual(wares([{ item: 'fang' }, { item: 'pelt' }]), ['cup', 'fang', 'ring']);
  assert.deepEqual(all('npc', [...row, 'npc'], people, kill({})), people);
  assert.deepEqual(all('npc', ['choices', 0, 'lesson_payment', 'to'], people, { npc: 'bram' }), ['bram']); // prettier-ignore
  const [was, wasNodes] = [known.story, known.nodes];
  known.story = { actions: { hum: { target: { kind: 'npc' } } } } as never;
  known.nodes = [{ kind: 'action', key: 'hum', ref: 'w@0.0.1:action/hum' }] as never;
  const like = () => patterns({ kind: 'actions', file: 'actions/nod.json' } as never, { target: { kind: 'none' } }); // prettier-ignore
  assert.deepEqual(like(), ['hum']);
  known.said = [];
  assert.deepEqual(like(), []);
  [known.story, known.nodes] = [was, wasNodes];
  assert.deepEqual(patrols().map(([k]) => k), ['rounds']); // prettier-ignore
  // a list names a thing once
  assert.deepEqual(all('npc', ['allies', 1], people, { allies: ['bram', 'wolf'] }), ['wolf', 'bear']); // prettier-ignore
});

// Breaks: a field offering a fact the compiler refuses there, or leaving out one it takes; and New making one it refuses.
// What each takes is the compiler's own line (lib/loka/content), not fits.ts.
test('a field that names a fact offers what the compiler takes there, and New makes one', () => {
  give({ canon: () => ({}) } as never);
  const int = (more: object) => ({ value_type: { type: 'int', default: 0, ...more } });
  const yes = { value_type: { type: 'bool', default: true } };
  const each = { per_subject: true };
  const instance = { scopes: ['instance'] };
  const usage = (key: string, more: object) =>
    fact(key, { value_type: { type: 'bool', default: false }, ...more });
  const facts = [
    usage('no', {}),
    usage('yes', yes),
    usage('no_world', instance),
    usage('no_each', each),
    usage('no_thing', { ...each, ...instance }),
    usage('pair', { ...each, ...instance, npc_pair: true }),
    usage('n', int({})),
    usage('n_0', int({ minimum: 0 })),
    usage('n_5', int({ minimum: 0, maximum: 5 })),
    usage('n_50', int({ minimum: 0, maximum: 50 })),
    usage('n_from1', int({ minimum: 0, maximum: 50, default: 1 })),
    usage('n_low', int({ minimum: -50, maximum: 50 })),
    usage('n_world', { ...int({ minimum: 0, maximum: 50 }), ...instance }),
    usage('wear', { ...int({ minimum: 0, maximum: 50 }), ...each, ...instance }),
    usage('position', int({ minimum: 0, maximum: 50 })),
    usage('skill_dig', int({ minimum: 0, maximum: 50 })),
  ];
  const keys = facts.map((f: { key: string }) => f.key);
  const numbers = ['n', 'n_0', 'n_5', 'n_50', 'n_from1', 'n_low', 'position', 'skill_dig'];
  const row = (last: string[], more: object) => last.slice(0, -1).reduceRight((d, k) => ({ [k]: d }), more); // prettier-ignore
  const takes: [string, string[], object?][] = [
    ['benefit.account', ['n_50'], { op: 'deposit', amount: 10 }], // services.ex:335-343
    ['bell_cue.fact', ['no', 'yes', 'no_world']], // bell_cue.ex:22-29, refs.ex:65-74
    ['bed.entitlement', ['no']], // dreams.ex:178-181
    ['on.rest.credit', ['no']], // dreams.ex:178-181
    ['on.rest.entitlement', ['no']], // dreams.ex:178-181
    ['world.death_credit.fact', ['no']], // combat.ex:266-269
    ['perception.discovered', ['no']], // topics.ex:27-37
    ['fact', ['no']], // topics.ex:27-37
    ['deadline.trust_fact', numbers], // quests.ex:104-112, the engine adds to it
    ['patrol.trust_fact', ['no']], // patrol.ex:92-96
    ['exchange.contribution', ['n_50', 'position', 'skill_dig'], { increment: 10 }], // exchanges.ex:147-166
    ['exchange.faction', ['n_50', 'n_from1', 'n_low', 'position', 'skill_dig'], { contribution: 'n_5', increment: 1 }, ], // exchanges.ex:147-166
    ['expedition.faction', numbers], // expedition.ex:152-153
    ['expedition.survived_fact', ['no']], // expedition.ex:148-150
    ['ancestry.faction.fact', ['n', 'n_0', 'n_50', 'n_from1', 'n_low', 'position', 'skill_dig'], { value: 10 }], // ancestries.ex:82-95, refs.ex:65-74
    ['world.group.member', ['no_each']], // combat.ex:138-145
    ['world.group.stay', ['no_each']], // combat.ex:138-145
    ['world.group.fight', ['no_each']], // combat.ex:138-145
    ['world.mount.riding', ['no_each']], // mounts.ex:34-38
    ['world.theft.stolen', ['no_thing']], // theft.ex:50-55
    ['identified', ['no', 'yes', 'no_world']], // derived.ex:88-101
    ['target.learned', ['no', 'yes']], // spells.ex:47-60
    ['weapon.durability.fact', ['wear']], // skills.ex:207-230
  ]; // prettier-ignore
  for (const [at, want, more = {}] of takes) {
    const path = at.split('.');
    const doc = row(path, more);
    const file = 'quests/q.json';
    assert.deepEqual(fitting(path, 'fact', keys, facts, doc, file), want, at);
    const { value_type = {}, ...made } = fitted(path, 'fact', doc, file) as { value_type?: object };
    // a new fact is the player's yes or no, starting at no, unless it says otherwise
    const its = usage('new', {
      ...made,
      value_type: { type: 'bool', default: false, ...value_type },
    });
    assert.deepEqual(fitting(path, 'fact', ['new'], [...facts, its], doc, file), ['new'], `New: ${at}`); // prettier-ignore
  }
  // a big sum is more than a new number's usual most
  const big = { benefit: { op: 'deposit', amount: 900 } };
  const made = fitted(['benefit', 'account'], 'fact', big) as { value_type: { maximum: number } };
  assert.equal(made.value_type.maximum, 900);
  // an exchange's two sums: what is given never holds more than what it raises (exchanges.ex:163)
  known.story = { facts } as never;
  const trade = (field: string, row: object) =>
    (fitted(['exchange', field], 'fact', { exchange: row }) as typeof made).value_type.maximum;
  assert.equal(trade('contribution', { increment: 1, faction: 'n_50' }), 50);
  known.story = { facts: [usage('n_500', int({ minimum: 0, maximum: 500 }))] } as never;
  assert.equal(trade('faction', { increment: 1, contribution: 'n_500' }), 500);
  known.story = undefined;
  // one patrol's fact is not another's (patrol.ex:116-122), nor a bank's the same as its other facts
  give({ canon: () => ({ quests: refs('quest', { rounds: { patrol: { trust_fact: at('no') } } }) }) } as never); // prettier-ignore
  const trust = (file: string) => fitting(['patrol', 'trust_fact'], 'fact', keys, facts, {}, file);
  assert.deepEqual(trust('quests/other.json'), []);
  assert.deepEqual(trust('quests/rounds.json'), ['no']);
  // the two a sleep names differ (dreams.ex)
  const rest = { on: { rest: { entitlement: 'no' } } };
  assert.deepEqual(fitting(['on', 'rest', 'credit'], 'fact', keys, facts, rest), []);
});

test('a new thing made for a field is one the field takes', () => {
  assert.deepEqual(fitted(['drops', 0] as never, 'item', {}, 'npcs/wolf.json'), {
    location: { in: 'npc', npc: 'wolf' },
  });
  assert.deepEqual(fitted(['shop', 'offers', 0, 'item'], 'item', {}, 'npcs/wolf.json'), {
    location: { in: 'npc', npc: 'wolf' },
  });
  // a pattern holds nothing (death.ex `template`)
  assert.deepEqual(fitted(['drops', 0] as never, 'item', { abstract: true }, 'npcs/wild.json'), {});
  assert.deepEqual(
    fitted(['fuel', 'supply'] as never, 'item', { fuel: { unit: 'cup', capacity: 3 } }),
    { fuel: { kind: 'supply', unit: 'cup', capacity: 3, initial: 3 } },
  );
  // nobody has a new pool yet, so a price has no New
  assert.equal(pooled(() => ({}), 'transports', ['currency'] as never, 'resource', ['coin']).only, true); // prettier-ignore
});

// Breaks: a shop offered HP, a new money or one its keeper has none of, which stops the world (commerce.ex `funded?`).
test('a shop trades only in what its keeper has that does not refill', () => {
  give({
    canon: () => ({
      npcs: refs('npc', { nell: { resource_starts: { coin: 0, mana: 5 } } }),
      resources: refs('resource', { coin: { gain: 0 }, gem: { gain: 0 }, mana: { gain: 1 } }),
    }),
  } as never);
  const path = ['shop', 'resource'] as never;
  const keys = fitting(path, 'resource', ['coin', 'gem', 'mana'], [], {}, 'npcs/nell.json');
  assert.deepEqual(keys, ['coin']);
  assert.deepEqual(pooled(() => ({}), 'npcs', path, 'resource', keys), { kind: 'resource', keys, only: true }); // prettier-ignore
  const pattern = { abstract: true }; // has nothing of its own yet
  assert.deepEqual(fitting(path, 'resource', ['coin', 'gem'], [], pattern, 'npcs/wild.json'), ['coin', 'gem']); // prettier-ignore
  assert.equal('only' in pooled(() => ({}), 'npcs', path, 'resource', keys, pattern), false);
});

// Breaks: a light in an area's file taking the page down as its refill is picked or made, or a person there given
// things of nobody.
test('a definition in an area’s file is read as its own', () => {
  const oil = { fuel: { unit: 'cup', capacity: 3 } };
  const area = { kind: 'items', entry: 2, file: 'areas/fen.json' } as never;
  const path = ['items', 'lamp', 'fuel', 'supply'];
  assert.deepEqual(inside(area, path, { items: { lamp: oil } }), {
    path: ['fuel', 'supply'],
    doc: oil,
    file: 'items/lamp.json',
  });
  const own = { file: 'items/lamp.json' } as never;
  assert.deepEqual(inside(own, ['fuel'], oil), { path: ['fuel'], doc: oil, file: 'items/lamp.json' }); // prettier-ignore
});

// Breaks: a step offered a fact only the engine sets, which stops the world (position.ex RESERVED_FACT); or none of the
// author's: one whose meaning ends as the engine's do, or any while `/story` is still to come.
test('a step sets no fact of the engine’s, and a condition may still ask it', () => {
  const bool = { type: 'bool', default: false };
  give({
    canon: () => ({
      facts: refs('fact', {
        position: { value_type: { type: 'enum' } },
        met: {},
        woke_done: { meaning: 'Whether this reaction has already fired once (once).' },
        hand_done: { meaning: 'Rung the bell (once).' },
        taken: {},
        slept: {},
        seen: {},
      }),
      world: { theft: { stolen: at('taken') } },
      scenes: refs('scene', {
        nap: {
          control: 'presentation_only',
          on: { rest: { credit: at('slept') } },
          on_end: { assign: [{ fact: at('seen'), value: true }] },
        },
        cut: { control: 'exclusive', on_end: { assign: [{ fact: at('met'), value: true }] } },
      }),
    }),
  } as never);
  // `/story` lists every fact but the engine's (reach.ts factUsage); `new` was made since the last build
  const facts = ['met', 'woke_done', 'hand_done', 'taken', 'slept', 'seen'].map((k) => fact(k, { value_type: bool })); // prettier-ignore
  const keys = ['position', ...facts.map((f: { key: string }) => f.key), 'new'];
  const offered = (op: string) => fitting(['steps', 0, 'fact'], 'fact', keys, facts, { steps: [{ op }] }); // prettier-ignore
  assert.deepEqual(offered('fact.assign'), ['met', 'hand_done', 'new']);
  assert.deepEqual(offered('fact_compare'), keys);
  assert.deepEqual(settable('fact.assign', ['met', 'woke_done', 'taken']), ['met']);
  give(undefined as never);
});

// Breaks: a module turned on since the last build that ran, whose actions are kept from an action's `Runs`.
test('while the world does not compile an action may run any built-in one', () => {
  give({ canon: () => ({ lock: { capabilities: {} } }) } as never);
  assert.ok(!runs('look').includes('attack'));
  known.said = [{ severity: 'error' }] as never;
  assert.ok(runs('look').includes('attack'));
  known.said = [];
});
