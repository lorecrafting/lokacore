// What a by-name field offers beyond its kind (docs/system/book-ui.md "Author mode"): the compiler
// refuses the rest, so each row names a thing of the right kind the field must not offer.
import assert from 'node:assert/strict';
import test from 'node:test';
import { fitted, fitting, inside, pooled } from './build/fits.ts';
import { give, patrols } from './build/given.ts';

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
      }),
      quests: refs('quest', { rounds: { patrol: {} }, errand: {} }),
      items: refs('item', {
        oil: { fuel: { kind: 'supply', unit: 'cup' } },
        wax: { fuel: { kind: 'supply', unit: 'stick' } },
        cup: {},
        fang: { location: { npc: at('wolf') } },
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
  // who can be fought, in the room they are in, whichever of the two is chosen first
  assert.deepEqual(all('npc', [...row, 'npc'], people, kill({})), ['wolf', 'bear']);
  assert.deepEqual(all('npc', [...row, 'npc'], people, kill({ room: 'den' })), ['bear']);
  assert.deepEqual(all('room', [...row, 'room'], rooms, kill({ npc: 'wolf' })), ['wood']);
  // a lesson pays its own teacher
  assert.deepEqual(all('npc', ['choices', 0, 'lesson_payment', 'to'], people, { npc: 'bram' }), ['bram']); // prettier-ignore
  // a light is refilled in its own measure
  assert.deepEqual(all('item', ['fuel', 'supply'], ['oil', 'wax', 'cup'], { fuel: { unit: 'cup' } }), ['oil']); // prettier-ignore
  // a body drops what its person holds
  assert.deepEqual(
    fitting(['drops', 0] as never, 'item', ['cup', 'fang'], [], {}, 'npcs/wolf.json'),
    ['fang'],
  );
  assert.deepEqual(patrols().map(([k]) => k), ['rounds']); // prettier-ignore
  // a list names a thing once
  assert.deepEqual(all('npc', ['allies', 1], people, { allies: ['bram', 'wolf'] }), ['wolf', 'bear']); // prettier-ignore
  // a count where a count is wanted, and only the player's
  const facts = [
    fact('met', {}),
    fact('marks', { value_type: { type: 'int' } }),
    fact('tide', { value_type: { type: 'int' }, scopes: ['instance'] }),
  ];
  assert.deepEqual(all('fact', ['trust_fact'], ['met', 'marks', 'tide'], {}, facts), ['marks']);
});

test('a new thing made for a field is one the field takes', () => {
  assert.deepEqual(fitted(['drops', 0] as never, 'item', {}, 'npcs/wolf.json'), {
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
