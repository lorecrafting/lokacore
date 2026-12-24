// Every field an author can write has a plain name (captions.ts and the files it reads; docs/design/build-open-page.md, slice 20).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import '../book/__tests__/combat-book.test.ts'; // registers the .tsx loader

const { ownCaption } = await import('./build/captions.ts');
const { RULE } = await import('./build/order.ts');
const root = new URL('../../../', import.meta.url);
const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, root), 'utf8'));
const defs = read('schemas/source/defs.schema.json').$defs;

type Node = Record<string, any>;
// what a field holds that has a page or a sentence of its own, or is one typed value
const WHOLE = ['DefinitionRef', 'Policy', 'TextKey', 'partial.Policy'];
/** Every field of schema node `s`, by its path; a map's under `k`, a list's under 0. */
function fields(s: Node, path: (string | number)[] = []): (string | number)[][] {
  const ref = s.$ref?.split('/').at(-1);
  if (WHOLE.includes(ref) || path.length > 9) return [];
  if (ref) return fields(defs[ref], path);
  const at = (k: string | number, v: Node) => [[...path, k], ...fields(v, [...path, k])];
  return [
    ...Object.entries((s.properties ?? {}) as Node).flatMap(([k, v]) => at(k, v)),
    ...(typeof s.additionalProperties === 'object' ? fields(s.additionalProperties, [...path, 'k']) : []), // prettier-ignore
    ...(s.items ? fields(s.items, [...path, 0]) : []),
    ...['oneOf', 'anyOf', 'allOf', 'then', 'else'].flatMap((k) =>
      [s[k] ?? []].flat().flatMap((v: Node) => fields(v, path)),
    ),
  ];
}

// Said as a sentence, not under a name (sentence.tsx, trigger.tsx), and what is in it: a rule's When, conditions and steps.
const SAID = ['on', 'when', 'steps', 'benefit'];
const REGISTRY = Object.keys(read('kernel/ts/play/registry.json')).map((k) => k.split('.')[0]!);
// `text` is each line's own words and `layout` the Map's places; a reverie is a scene's look
const KINDS = [...new Set(REGISTRY)].filter((k) => !['text', 'layout', 'treatment:reverie'].includes(k)); // prettier-ignore
// Breaks: a field an engine change adds, or one missed here, shown to the author under its schema name.
for (const kind of KINDS)
  test(`every field of ${kind} has a plain name`, () => {
    const all = fields(defs[`source.${kind}`]);
    assert.ok(all.length > 0);
    // the engine's: a pattern's marks, and what every reference and written text is made of
    const engine = ['abstract', 'extends', 'with', 'cartridge_id', 'cartridge_version', 'kind', 'prose', 'key']; // prettier-ignore
    const bare = all.filter(
      (p) =>
        !p.slice(0, -1).some((s) => SAID.includes(String(s))) &&
        !SAID.includes(String(p.at(-1))) &&
        !engine.includes(String(p.at(-1))) &&
        !(kind === 'reactions' && p.length === 1 && RULE[String(p[0])]) &&
        !ownCaption(kind, p, undefined),
    );
    assert.deepEqual([...new Set(bare.map((p) => p.join('.')))], []);
  });

// Breaks: whose a fact is said as how a world is played, both the engine's `party`, or a yes or no said as `true`.
test('a choice reads in plain words, by what it is of', async () => {
  const { choice } = await import('./build/abilitycaptions.ts');
  assert.deepEqual(
    [choice('facts', 'party'), choice('cartridge', 'party'), choice('dialogues', true)],
    ['each party', 'a few players together', 'yes'],
  );
  assert.equal(choice('statuses', 'off_hand'), 'off hand');
});

// Breaks: an answer's test, or a fact's kind of value, picked by the engine's words.
test('a kind is picked by a plain name', async () => {
  const { tagName } = await import('./build/rules.tsx');
  const kind = (tag: string, v: string) => ({ properties: { [tag]: { const: v } } });
  const at = (k: string) => ({ kind: k }) as Parameters<typeof tagName>[0];
  assert.equal(tagName(at('dialogues'), ['choices', 'go', 'check'], kind('kind', 'luck')), 'Luck');
  assert.equal(
    tagName(at('facts'), ['facts', 'lit', 'value_type'], kind('type', 'bool')),
    'Yes or no',
  );
});
