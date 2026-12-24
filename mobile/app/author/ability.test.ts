// A spell's, a skill's and a status's own page (author/build/ability.tsx, abilitycaptions.ts; slice 13): every field in
// plain words and in order, what teaches, gives or cures it, and the press that gives it to the playtest's player.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const kept = new Map<string, string>();
Object.assign(globalThis, {
  localStorage: {
    getItem: (k: string) => kept.get(k) ?? null,
    setItem: (k: string, v: string) => void kept.set(k, v),
  },
});
const { known } = await import('./build/known.ts');
const { give } = await import('./build/given.ts');
const { ownCaption } = await import('./build/captions.ts');
const { asRead } = await import('./build/order.ts');
const { READS } = await import('./build/abilitycaptions.ts');
await import('./build/generic.tsx'); // the import cycle's root
const { ability } = await import('./build/ability.tsx');
const { things } = await import('./build/things.ts');

const defs = JSON.parse(
  readFileSync(new URL('../../../schemas/source/defs.schema.json', import.meta.url), 'utf8'),
).$defs;
const KINDS = {
  actions: ['source.ScriptedAction', 'source.ActionDefinition'],
  skills: ['source.SkillDefinition'],
  statuses: ['source.StatusDefinition'],
};

// Breaks: a field of an action, a skill or a status shown by its schema name.
test('every field of an action, a skill and a status has a plain name', () => {
  const inside = (node: any, path: string[], seen: string[]): string[] => {
    const name = node?.$ref?.split('/').at(-1);
    if (name && (seen.includes(name) || /Policy|TextKey|Step/.test(name))) return []; // drawn in their own words
    if (node?.properties?.cartridge_id) return []; // a reference is picked by name
    if (name) return inside(defs[name], path, [...seen, name]);
    const each = node?.additionalProperties;
    return [
      ...[node?.items, ...(node?.oneOf ?? node?.anyOf ?? [])].flatMap((p) => (p ? inside(p, path, seen) : [])), // prettier-ignore
      ...(each ? inside(each, [...path, 'smith'], seen) : []), // the author's own key
      ...Object.entries(node?.properties ?? {}).flatMap(([k, v]) => [[...path, k].join('.'), ...inside(v, [...path, k], seen)]), // prettier-ignore
    ];
  };
  for (const [kind, names] of Object.entries(KINDS)) {
    const all = [...new Set(names.flatMap((n) => inside(defs[n], [], [])))];
    assert.ok(all.length >= 9, `${kind}: ${all.length}`);
    const root = ['name']; // order.ts `caption` names it on every kind
    assert.deepEqual(all.filter((k) => !root.includes(k) && !ownCaption(kind, k.split('.'))), [], kind); // prettier-ignore
    const top = new Set(names.flatMap((n) => Object.keys(defs[n].properties)));
    assert.deepEqual(READS[kind]!.split(' ').filter((k) => !top.has(k)), [], `${kind}: no such field`); // prettier-ignore
  }
});

// Breaks: a cost, a bonus, a pool's change or a level read as a bare number or place, or a wrong level.
test('each of a list says what it is', () => {
  known.story = { names: { 'w@1:resource/ma': 'mana', 'w@1:attribute/str': 'strength' } } as never;
  known.nodes = [{ kind: 'resource', ref: 'w@1:resource/ma' }, { kind: 'attribute', ref: 'w@1:attribute/str' }]; // prettier-ignore
  const said = (kind: string, path: unknown[], v: unknown) => ownCaption(kind, path as never, v);
  assert.equal(said('actions', ['costs', 0], { resource: 'ma', amount: 2 }), '2 mana');
  assert.equal(said('statuses', ['ticks', 0], { resource: 'ma', per_tick: 1 }), 'mana +1');
  assert.equal(said('statuses', ['modifies', 0], { attribute: 'str', modifier: -2 }), 'strength -2'); // prettier-ignore
  assert.equal(said('skills', ['growth', 0], 5), 'Level 2: after 5 uses');
  assert.equal(said('skills', ['ranks', 0], {}), 'Level 1');
  assert.equal(said('statuses', ['resistances', 'physical'], 50), 'Physical (%)');
  assert.equal(said('actions', ['outcomes', 'success', 'steps', 0], { op: 'damage' }), undefined);
});

// Breaks: a status read messages first, as its file has them, or a field lost.
test('a page shows its fields in the order they are made', () => {
  const file = ['narration', 'x', 'per_tick', 'name', 'duration'];
  assert.deepEqual(asRead(READS.statuses!, file), ['name', 'duration', 'per_tick', 'narration', 'x']); // prettier-ignore
});

const R = (kind: string, key: string) => `w@1:${kind}/${key}`;
const files = {
  [R('action', 'lux')]: 'actions/lux.json',
  [R('action', 'dig')]: 'actions/dig.json',
  [R('status', 'fed')]: 'statuses/fed.json',
  [R('skill', 'axes')]: 'skills/axes.json',
  [R('item', 'pie')]: 'items/pie.json',
  [R('item', 'tart')]: 'items/tart.json',
  [R('item', 'hut')]: 'items/hut.json',
  [R('reaction', 'forget')]: 'reactions/forget.json',
  [R('dialogue', 'nell_talk')]: 'dialogues/nell_talk.json',
};
const fact = { cartridge_id: 'w', cartridge_version: '1', kind: 'fact', key: 'lux_known' };
/** The links under `ref`'s page, over reference `edges`. In a playtest: whynot.test.ts. */
function under(kind: string, ref: string, edges: object[], canon: object = {}) {
  const opens: string[] = [];
  const refs = Object.keys(files);
  Object.assign(known, {
    ...{ files, rooms: [], redraw() {}, open: (id: string) => void opens.push(id) },
    nodes: refs.map((r) => ({ ref: r, kind: /:(\w+)\//.exec(r)![1] })),
    story: {
      graph: { nodes: [], edges },
      homes: {},
      names: Object.fromEntries(refs.map((r) => [r, r.split('/')[1]])),
    },
  });
  const scripted_actions = {
    [R('action', 'lux')]: { target: { kind: 'spell', word: 'lux', learned: fact } },
    [R('action', 'dig')]: { target: { kind: 'detail' } },
  };
  give({
    canon: () => ({ scripted_actions, ...canon }),
    here: () => 'hall',
    game: { text: (k: string) => k, view: () => ({ view: { entities: [] } }) },
  } as never);
  const drawn = () => nodes(ability(kind, ref) as never);
  const buttons = () => drawn().filter((n) => n.props?.accessibilityRole === 'button');
  return {
    opens,
    said: () => drawn().map(words),
    labels: () => buttons().map((n) => words(n)),
    press: (label: string) =>
      buttons()
        .find((n) => words(n) === label)!
        .props.onPress(),
  };
}
const edge = (from: string, to: string, more: object) => ({ from, to, path: '.x', ...more });

// Breaks: a teacher missed, or one that only reads the fact, forgets it or is the spell itself named as one; a spell no
// one teaches saying nothing; an action that is no spell given a teacher.
test('a spell says what teaches it, or that nothing does', () => {
  const [lux, known_] = [R('action', 'lux'), R('fact', 'lux_known')];
  const talk = R('dialogue', 'nell_talk');
  const edges = [
    edge(talk, known_, { op: 'fact.assign', set: true, value: true }),
    edge(talk, known_, { op: 'fact.assign', set: true, path: '.y' }),
    edge(R('reaction', 'forget'), known_, { op: 'fact.assign', set: true, value: false }),
    edge(R('item', 'tart'), known_, { path: '.on_end.assign[0].fact', set: true, value: false }), // a cutscene's has no op
    edge(R('item', 'pie'), known_, { op: 'fact_compare' }),
    edge(lux, known_, { path: '.target.learned' }),
    edge(lux, known_, { op: 'fact.assign', set: true }),
    edge('world', known_, { path: '.death_credit[0].fact', set: true }), // a kill the world's settings credit
  ];
  const p = under('actions', lux, edges);
  assert.deepEqual(p.labels(), ['Conversation: nell_talk', 'World settings']);
  p.press('World settings');
  assert.deepEqual(p.opens, ['def:cartridge.json']);
  assert.ok(p.said().includes('Learned from'));
  assert.match(under('actions', lux, []).said().join(' '), /Nothing teaches this yet/);
  const start = under('actions', lux, [], {
    facts: { [known_]: { value_type: { default: true } } },
  });
  assert.match(start.said().join(' '), /Learned from.*The player knows it from the start\./);
  assert.deepEqual(under('actions', R('action', 'dig'), edges).said(), []);
});

// Breaks: what cures a status listed as giving it, or the other way round; what only asks after it listed as either.
test('a status says what gives and what cures it; a skill what teaches it', () => {
  const fed = R('status', 'fed');
  const p = under('statuses', fed, [
    edge(R('item', 'pie'), fed, { path: '.edible.applies[0].status' }),
    edge(R('item', 'tart'), fed, { path: '.edible.cures[0]' }),
    edge(R('action', 'dig'), fed, { op: 'status.cure' }),
    edge(R('reaction', 'forget'), fed, { op: 'status_active' }),
    edge(R('item', 'hut'), fed, { path: '.weathering' }), // a building's
  ]);
  const said = p.said().filter((s) => /^(Given|Cured) by$|^(Item|Action|Rule): \w+$/.test(s));
  assert.deepEqual([...new Set(said)], ['Given by', 'Item: pie', 'Item: hut', 'Cured by', 'Item: tart', 'Action: dig']); // prettier-ignore
  p.press('Item: pie');
  assert.deepEqual(p.opens, ['item:pie']);
  const axes = R('skill', 'axes');
  const taught = [edge(R('dialogue', 'nell_talk'), axes, { op: 'skill.acquire' }), edge(R('action', 'dig'), axes, { op: 'skill_compare' })]; // prettier-ignore
  assert.deepEqual(under('skills', axes, taught).labels(), ['Conversation: nell_talk']);
  const skill = { ...fact, kind: 'skill', key: 'axes' };
  const elf = under('skills', axes, [], { ancestries: { elf: { name: 'Elf', skill }, man: { name: 'Man' } } }); // prettier-ignore
  assert.deepEqual([elf.said().includes('From birth: Elf'), elf.said().join().includes('Man')], [true, false]); // prettier-ignore
  assert.ok(!elf.said().join().includes('Nothing teaches'));
});

// Breaks: a spell listed among the actions, or an action among the spells, in the Project panel.
test('a spell is a kind of its own in the Project panel', () => {
  under('actions', R('action', 'lux'), []);
  const of = (key: string) => things().find((t) => t.ref === R('action', key))?.kind.one;
  assert.deepEqual([of('lux'), of('dig')], ['spell', 'action']);
});
