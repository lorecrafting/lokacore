// A field of Everything else as a row (build/fieldrow.tsx; docs/system/book-ui.md "Author mode").
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader
import type { At, Obj } from './build/formwrite.ts';

await import('./build/Build.tsx'); // the app's registration of the pages
const { block } = await import('./build/form.tsx');
const { fieldRow } = await import('./build/fieldrow.tsx');
const { opened } = await import('./build/formwrite.ts');
const defs = JSON.parse(
  readFileSync(new URL('../../../schemas/source/defs.schema.json', import.meta.url), 'utf8'),
).$defs;
/** Each field of `doc`, a file of `kind`, as it is drawn now. */
const drawn = (kind: string, def: string, doc: Obj, removable = true) => {
  const at = { file: `${kind}/x.json`, kind, was: 'w', defs, seen: [] } as unknown as At;
  const of = defs[`source.${def}`].properties;
  return Object.keys(doc).map((k) => nodes(fieldRow(block, at, [k], of[k], doc[k], removable)));
};

// Breaks: a row that says seconds as a bare number, or stands open with its box and its Remove beside it.
test('a field is a row with its value in words; its box and its Remove are in the card under it', () => {
  const row = () => drawn('replenish', 'ReplenishPlan', { cap: 3, every: 5400 });
  const says = () => row().map((r) => words(r[0]));
  const removes = () => row().flat().filter((x) => /^remove /.test(x.key)).length; // prettier-ignore
  assert.deepEqual(says(), ['Until there are: 3', 'Every: 1 hour 30 minutes']);
  assert.equal(removes(), 0);
  opened.add('replenish/x.json:["cap"]');
  assert.equal(removes(), 1);
  assert.equal(says()[1], 'Every: 1 hour 30 minutes');
});

// Breaks: a row that is a name alone, so nothing says what stands there or that there is none (loka-mgcff.19).
test('a row no words say still says which kind, how many, or none', () => {
  const target = { kind: 'detail', room: 'hall', detail: 'door' };
  const effects = [{ when: {}, steps: [] }];
  const says = (kind: string, def: string, doc: Obj) =>
    drawn(kind, def, doc).map((r) => words(r[0]));
  assert.deepEqual(says('actions', 'ScriptedAction', { target }), [
    'Kind of action: on a thing in a room',
  ]);
  assert.deepEqual(says('items', 'ItemDefinition', { tags: [], name_variants: effects }), [
    'Tags: none',
    'Other names: 1',
  ]);
  for (const def of Object.keys(defs).filter((k) => /^source\./.test(k) && defs[k].properties))
    for (const k of Object.keys(defs[def].properties))
      for (const v of [[], {}]) {
        const said = words(drawn(def, def.slice(7), { [k]: v })[0]![0]);
        assert.ok(!/: *$/.test(said), `${def} ${k} ${JSON.stringify(v)}: ${said}`);
      }
});

// Breaks: a file with a value of the wrong kind (a person can write one by hand) crashing the page that would mend it.
test('a value of the wrong kind still has a row to mend it from', () => {
  const doc = { items: 5, from: 'x', count: {}, every: 'soon' };
  const says = drawn('replenish', 'ReplenishPlan', doc).map((r) => words(r[0]).split(':')[0]);
  assert.deepEqual(says, ['Items', 'From', 'Most at a time', 'Every']);
});

// Breaks: the word a status that is only cured stands on file as, `permanent`, said to the author.
test('a status that lasts until it is cured says so', () => {
  const says = drawn('statuses', 'StatusDefinition', { duration: 'permanent' }, false).map((r) =>
    words(r[0]),
  );
  assert.equal(says[0], 'Lasts: until cured');
});

// Breaks: an item of a list the author names said by that name, `Remove guard.greet`.
test("an item of the author's own list is not named by the list's key", () => {
  const at = { file: 'x.json', kind: 'x', was: 'w', defs, seen: [], keyed: true } as unknown as At;
  const items = { type: 'object', properties: { words: { type: 'string' } } };
  opened.add('x.json:["guard.greet"]').add('x.json:["guard.greet",0]');
  const greets = { type: 'array', items } as Obj;
  const drew = nodes(block(at, ['guard.greet'], greets, [{ words: '~' }], true)).map(words);
  assert.ok(
    ['Item 1', 'Remove item'].every((w) => drew.includes(w)),
    drew.join('|'),
  );
});
