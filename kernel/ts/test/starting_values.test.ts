// What a part added in Build starts with (play/seed.ts): numbers fit to play as they are, not the schema's least.
// That each compiles is editor_crud.test.ts's.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { added, usual } from '../play/seed.ts';

const defs = JSON.parse(
  readFileSync(new URL('../../../schemas/source/defs.schema.json', import.meta.url), 'utf8'),
).$defs;
type Obj = Record<string, any>;
const start = (
  kind: string,
  f: string,
  first = (_: string, __?: string): string | undefined => 'x',
  fists?: Obj,
  pools = {},
) =>
  // prettier-ignore
  added({}, f, defs, `source.${kind}Definition`, 0, pools, [], first, fists)?.[f] as Obj;

// Breaks: a new weapon that never hits, or is worse in the hand than none; or a new person's attack that never hits.
test('a new weapon beats bare hands, and a new attack can hit', () => {
  const fists = { chance: 60, damage_min: 4, damage_max: 6, attacks: 2 };
  assert.deepEqual(start('Item', 'weapon', undefined, { ...fists, on_positive_hit: {} }), {
    skill: 'x',
    attack: { chance: 75, damage_min: 5, damage_max: 9, attacks: 2 },
  });
  assert.equal(start('Item', 'weapon', undefined, { ...fists, chance: 90 }).attack.chance, 90);
  assert.deepEqual(start('Item', 'weapon').attack, { chance: 75, damage_min: 2, damage_max: 4 });
  assert.deepEqual(start('Npc', 'attack'), { chance: 50, damage_min: 1, damage_max: 2 });
});

// Breaks: a new food that restores or cures, or gives a status nobody picked (loka-mgcff.15).
test('a new food gives a status, left for the author to pick', () => {
  const words = { label: { prose: '~' }, narration: { prose: '~' } };
  assert.deepEqual(start('Item', 'edible'), { ...words, applies: [{}] });
});

// Breaks: a riddle whose answer is no choice of its conversation (the compiler refuses it), or one with nothing to answer.
test('a new riddle is answered by the first choice, and there is none without a choice', () => {
  const riddle = (choices?: Obj) =>
    added({ choices }, 'riddle', defs, 'source.DialogueDefinition', 0, {}, [], () => 'x')?.riddle;
  assert.deepEqual(riddle({ yes: {}, no: {} }), { choice_id: 'yes', wrong: { prose: '~' } });
  assert.equal(riddle({}), undefined);
});

// Breaks: a new light that burns for less than an hour, or a list of a few words starting with none, or not the first.
test('a new light burns an hour, and a list that needs one of a few words has the first', () => {
  const { capacity, initial, rate } = start('Item', 'fuel');
  assert.deepEqual([capacity / rate, initial], [3600, capacity]);
  const words = { type: 'array', minItems: 1, items: { enum: ['here', 'near'] } };
  const def = { D: { properties: { targets: words } } };
  assert.deepEqual(added({}, 'targets', def, 'D'), { targets: ['here'] });
});

// Breaks: a weapon starting with the first skill by name where others use another, or with a bandage's; a born skill
// passed over; or a skill the file may not name.
test('a new weapon needs the skill other weapons do, else one someone is born with, else the first', () => {
  const e = (from: string, key: string, path: string) => ({ from, to: `w@1:skill/${key}`, path });
  const keys = ['axes', 'bows', 'mending', 'swords'];
  const born = e('ancestries', 'bows', '.elf.skill');
  const edges = [
    e('w@1:item/a', 'swords', '.weapon.skill'),
    e('w@1:item/b', 'axes', '.weapon.skill'),
    e('w@1:item/c', 'swords', '.weapon.skill'),
    e('w@1:item/d', 'mending', '.bandage.skill'),
    born,
  ];
  const skill = (at?: string, by = edges, of = keys) => usual('skill', of, at, by);
  assert.equal(skill('weapon'), 'swords');
  assert.equal(skill('weapon', edges, ['axes', 'bows']), 'axes', 'another area’s is not offered');
  assert.equal(skill('bandage'), 'mending');
  assert.equal(skill('weapon', [born]), 'bows');
  assert.equal(skill('bandage', [born]), 'axes');
  assert.equal(skill('weapon', [], []), undefined);
});
