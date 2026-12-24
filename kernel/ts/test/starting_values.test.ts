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

// Breaks: a new food that hardly feeds, or gives a status that does harm where another, or curing it, would do.
test('a new food does good', () => {
  const does = (first: any, pools = {}) => {
    const { label: _, narration: __, ...rest } = start('Item', 'edible', first, undefined, pools);
    return rest;
  };
  const mv = { mv: { regen: { by_position: { standing: 1 } } } };
  assert.deepEqual(does(undefined, mv), { resource: 'mv', amount: 10 });
  assert.deepEqual(does(undefined), { applies: [{ status: 'x' }] });
  const harmful = (_: string, at?: string) => (at ? undefined : 'sick');
  assert.deepEqual(does(harmful), { cures: ['sick'] });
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

// Breaks: a harmful status given by a new food, as others give it or by its place in the list, with no kind to say so; one
// others cure taken for one they give; or a good one marked so passed over.
test('a new food never gives a status that does harm', () => {
  const ref = (key: string) => `w@1:status/${key}`;
  const eaten = (key: string, path = '.edible.applies[0].status') => ({ from: 'w@1:item/a', to: ref(key), path }); // prettier-ignore
  const status = (s: Obj, edges: ReturnType<typeof eaten>[] = [], at = 'edible') =>
    usual('status', ['aching', 'fed'], at, edges, { [ref('aching')]: s, [ref('fed')]: {} });
  const HARMS = [
    { kind: 'debuff' },
    { per_tick: -1 },
    { ticks: [{ per_tick: 1 }, { per_tick: -1 }] },
    { modifies: [{ attribute: 'str', modifier: -1 }] },
    { resistances: { physical: -100 } },
    { fear: true },
    { blocks: ['remove'] },
    { allows: ['look'] },
    { perception: { sight: 'blind' } },
    { perception: { hearing: 'deaf' } },
  ];
  for (const s of HARMS) assert.equal(status(s, [eaten('aching')]), 'fed', JSON.stringify(s));
  for (const s of [
    {},
    { per_tick: 1 },
    { kind: 'buff', per_tick: -1 },
    { modifies: [{ modifier: 1 }] },
  ])
    assert.equal(status(s), 'aching', JSON.stringify(s));
  assert.equal(status({}, [eaten('fed')]), 'fed', 'as others give');
  assert.equal(
    status({}, [eaten('fed', '.edible.cures[0]')]),
    'aching',
    'one others cure is not given',
  );
  assert.equal(status(HARMS[0]!, [], ''), 'aching', 'any, for it to cure');
});
