// The names a union's branches are picked by (play/ui_schema.ts), over hand-made unions and every real
// source schema.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { titles } from '../play/ui_schema.ts';

const SOURCE = join(import.meta.dirname, '../../../schemas/source');
const read = (f: string) => JSON.parse(readFileSync(join(SOURCE, f), 'utf8'));
const defs = read('defs.schema.json').$defs;

// Breaks: an untitled branch falls back to its position where its $ref, its required key or a const tells
// it apart; or it is named by a const the branches share, or alike its sibling.
test('a branch is named by its title, definition, const or required key, else its position', () => {
  const defs = { Gate: {} };
  assert.deepEqual(
    titles(
      [
        { title: 'Named' },
        { $ref: '#/$defs/Gate' },
        { required: ['door'] },
        { type: 'string' },
        {},
      ],
      defs,
    ),
    ['Named', 'Gate', 'door', 'option 4', 'option 5'],
  );
  // a const key distinct in every branch names it before its single required key
  assert.deepEqual(
    titles(
      [
        { properties: { kind: { const: 'opposed' } }, required: ['kind', 'a'] },
        { properties: { kind: { const: 'luck' } }, required: ['kind'] },
      ],
      defs,
    ),
    ['opposed', 'luck'],
  );
  assert.deepEqual(titles([{ required: ['e'] }, { required: ['e'] }], defs), [
    'option 1',
    'option 2',
  ]);
});

// Breaks: a kind picker names two branches alike or by a JSON type ("object") where they differ by
// more than type, so the owner cannot tell them apart (docs/design/editor-chrome-rulings.md §7).
// Every union in every real source schema and definition is named.
test('every union picker in the real schemas names its branches distinctly, by type only when that is all they differ by', () => {
  const unions: any[][] = [];
  const collect = (n: unknown): void => {
    if (typeof n !== 'object' || n === null) return;
    for (const [k, v] of Object.entries(n)) {
      if ((k === 'anyOf' || k === 'oneOf') && Array.isArray(v)) unions.push(v);
      collect(v);
    }
  };
  for (const f of readdirSync(SOURCE).filter((f) => f.endsWith('.schema.json'))) collect(read(f));
  assert.ok(unions.length > 40, `${unions.length} unions found`);
  const resolve = (b: any) => (b.$ref ? defs[b.$ref.split('/').pop()] : b);
  const bad = unions.flatMap((u) => {
    const names = titles(u, defs);
    const types = u.map((b) => resolve(b).type);
    const onlyType = new Set(types).size === u.length && types.every((t) => typeof t === 'string');
    const typed = names.some((t) => /^(object|string|number|integer|boolean|array|null)$/.test(t));
    return new Set(names).size < u.length || (typed && !onlyType) ? [names.join('|')] : [];
  });
  assert.deepEqual(bad, []);
});

// Breaks: a branch named `option N` though it carries its own tag (a reaction step's `wait` beside `Step`).
test('no branch that has its own tag gets an option N name', () => {
  const unions = Object.values(defs as Record<string, any>)
    .flatMap((d) => [d, ...Object.values(d.properties ?? {})])
    .flatMap((d: any) => [d, d.items ?? {}])
    .map((d: any) => d.anyOf ?? d.oneOf)
    .filter(Array.isArray);
  const own = (b: any) =>
    Object.values(b.properties ?? {}).some((p: any) => typeof p.const === 'string');
  const bad = unions.flatMap((u) =>
    titles(u, defs).filter((n, i) => own(u[i]) && /^option \d+$/.test(n)),
  );
  assert.deepEqual(bad, []);
  assert.ok(unions.some((u) => titles(u, defs).includes('wait')));
});
