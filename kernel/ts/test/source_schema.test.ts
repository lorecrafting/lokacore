// The source JSON Schemas (schemas/source, written by `mix loka.source_schema`) accept
// every committed cartridge source file and refuse the shortcut mistakes an author makes.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, sep } from 'node:path';
import { test } from 'node:test';
import Ajv2020 from 'ajv/dist/2020.js';

const root = join(import.meta.dirname, '../../..');
const dir = join(root, 'schemas/source');
const read = (path: string): unknown => JSON.parse(readFileSync(path, 'utf8'));
const files = readdirSync(dir).filter((name) => name.endsWith('.schema.json'));
const ajv = new Ajv2020({ allErrors: true });
for (const name of files) ajv.addSchema(read(join(dir, name)) as object, name);
const check = (kind: string, value: unknown) => {
  const valid = ajv.getSchema(kind.includes('#') ? kind : `${kind}.schema.json`);
  // A stray nested file (rooms/old/x.json, areas/a/x.json) has no kind schema: refused, not a crash.
  if (!valid) return [`no schema for kind ${kind}`];
  return valid(value) ? [] : valid.errors!;
};

test('every committed cartridge source file validates against its kind schema', () => {
  let count = 0;
  for (const cart of readdirSync(join(root, 'cartridges'))) {
    const base = join(root, 'cartridges', cart);
    for (const entry of readdirSync(base)) {
      if (['checkpoints', 'releases'].includes(entry)) continue; // recorded walks and saves, not compiled source
      const path = join(base, entry);
      const sources = statSync(path).isDirectory()
        ? // areas/<area>/<dir>/<file> takes the schema of <dir>; areas/<area>.json is an `areas` bundle
          readdirSync(path, { recursive: true, encoding: 'utf8' }).map((name) => [
            name.split(sep).at(-2) ?? entry,
            join(path, name),
          ])
        : [[entry.replace(/\.json$/, ''), path]];
      for (const [kind, file] of sources.filter(([, file]) => file.endsWith('.json'))) {
        count += 1;
        // A named condition is one Policy; Build does not write it, so it has no kind schema of its own.
        const schema = kind === 'conditions' ? 'defs.schema.json#/$defs/Policy' : kind;
        assert.deepEqual(check(schema, read(file)), [], file.slice(root.length));
      }
    }
  }
  assert.ok(count > 2000, `walked ${count} files`);
});

test('every $ref in the source schemas resolves', () => {
  const defs = (read(join(dir, 'defs.schema.json')) as { $defs: object }).$defs;
  const refs: string[] = [];
  const walk = (node: unknown): void => {
    if (Array.isArray(node)) node.forEach(walk);
    else if (node && typeof node === 'object')
      for (const [k, v] of Object.entries(node)) k === '$ref' ? refs.push(v as string) : walk(v);
  };
  for (const name of files) walk(read(join(dir, name)));
  assert.ok(refs.length > 100);
  for (const ref of refs) {
    const [file, pointer] = ref.split('#/$defs/');
    assert.ok(file === '' || file === 'defs.schema.json', ref);
    assert.ok(pointer in defs, ref);
  }
});

const room = { name: 'hall.title', description: 'hall.description', exits: {} };
const step = { op: 'fact.assign', fact: 'known', value: true };
const entered = { on: { event: 'entity_entered_room', room: 'hall' }, steps: [step] };
const zoned = { zone: 'priory', on: { event: 'entity_entered_room' }, steps: [step] };
const defs = 'defs.schema.json#/$defs/';
const discount = { numerator: 1, denominator: 2, minimum: 1, skill: 'haggle' };
const consume = { items: ['log'], quantity: 1, to: { in: 'room', room: 'yard' } };
const fact = {
  version: 1,
  value_type: { type: 'bool', default: false },
  scopes: ['player'],
  meaning: 'm',
};

// Each pair: a file the schema accepts, then the same file with one mistake. The corpus
// covers every other shortcut; no committed cartridge extends a scene,
// dialogue choice or nested npc member yet. The defs rows pin the contract's
// exactlyOneRequired and requiredUnless translations.
const coin = (extra: object) => ({
  resources: { coin: { minimum: 0, maximum: 9, start: 0, ...extra } },
});

test('the schemas refuse a misspelled field and each shortcut written wrong', () => {
  const pairs: [string, unknown, unknown][] = [
    ['rooms', room, { ...room, nmae: 'hall.title' }],
    ['rooms', { ...room, name: { prose: 'Hall' } }, { ...room, name: { prose: '' } }],
    ['rooms', { extends: 'hall' }, { extends: 1 }],
    [
      'npcs',
      { extends: 'deer', behaviours: ['spoils'] },
      { extends: 'deer', behaviours: 'spoils' },
    ],
    ['reactions', entered, { ...entered, on: { event: 'entity_entered_room' } }],
    ['reactions', zoned, { ...zoned, on: entered.on }],
    ['behaviours', { reactions: {}, params: ['who'] }, { reactions: {}, params: ['holder'] }],
    ['behaviours', { reactions: {} }, { params: [] }],
    ['areas', { rooms: { hall: room } }, { rooms: { hall: { ...room, titel: 'x' } } }],
    ['reactions', { extends: 'p', on: { room: 'mill' } }, { extends: 'p', on: { rom: 'mill' } }],
    [
      'npcs',
      { extends: 'deer', room: { key: 'mill' } },
      { extends: 'deer', room: { kee: 'mill' } },
    ],
    [
      'items',
      { extends: 'pie', behaviours: [{ behaviour: 'spoils', with: {} }] },
      { extends: 'pie', behaviours: [{ with: {} }] },
    ],
    ['scenes', { extends: 'intro' }, { extends: 'intro', titel: 'x' }],
    [
      'npcs',
      { extends: 'deer', attack: { crit: { chance: 5 } } },
      { extends: 'deer', attack: { crit: { chance: 0 } } },
    ],
    [
      'dialogues',
      { extends: 'talk', choices: { ask: { check: {} } } },
      { extends: 'talk', choices: { ask: { chek: {} } } },
    ],
    [defs + 'Shop/properties/buy_discount', discount, { ...discount, friendly: true }],
    [defs + 'DialogueChoice/properties/story_point', 'lantern_resolved/carry', 'lantern_resolved'],
    [defs + 'ActionCraft', { consume }, {}],
    ['facts', { facts: { lit: fact } }, { facts: { lit: { ...fact, colour: 'red' } } }],
    // a resource or attribute entry Build draws (loka-hcnlh.127): its bounds from the schema text
    ['resources', coin({ gain: 0 }), coin({ gian: 0 })],
    ['resources', coin({ gain: 2147483647 }), coin({ gain: 2147483648 })],
    ['resources', coin({ gain: 0 }), coin({ gain: -1 })],
    ['resources', coin({ gain_every: 1 }), coin({ gain_every: 0 })],
    [
      'attributes',
      { attributes: { str: { start: 10 } } },
      { attributes: { str: { start: 10, strat: 10 } } },
    ],
    ['attributes', { attributes: { str: { start: 10 } } }, { attributes: { str: {} } }],
  ];
  for (const [kind, good, bad] of pairs) {
    assert.deepEqual(check(kind, good), [], JSON.stringify(good));
    assert.notDeepEqual(check(kind, bad), [], JSON.stringify(bad));
  }
});

// Breaks (loka-hcnlh.127): a source map whose entries the schema leaves untyped
// (`additionalProperties: {}` or `true`, as resources and attributes once were): Build draws no
// field for such an entry, so the author cannot type its numbers.
test('every source map types its entries, so Build can draw their fields', () => {
  const untyped: string[] = [];
  const walk = (node: unknown, at: string) => {
    if (!node || typeof node !== 'object') return;
    const extra = (node as { additionalProperties?: unknown }).additionalProperties;
    if (extra === true || (extra && typeof extra === 'object' && !Object.keys(extra).length))
      untyped.push(at);
    for (const [k, v] of Object.entries(node)) walk(v, `${at}/${k}`);
  };
  for (const name of files) walk(read(join(dir, name)), name);
  assert.deepEqual(untyped, []);
});
