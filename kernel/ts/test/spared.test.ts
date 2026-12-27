// A write to a file of rows that would leave the world refused by its own compile (find.ts `spared`;
// docs/system/cartridge.md#author-preview), over a controlled source tree and last good compile.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import { spared } from '../play/find.ts';
import { sha256 } from '../play/guard.ts';
import { serve } from '../play/live.ts';

const ref = (kind: string, key: string) => ({
  cartridge_id: 'c',
  cartridge_version: '1',
  kind,
  key,
});
const fact = (key: string) => ref('fact', key);
const EACH = { per_subject: true, scopes: ['instance'] };
const PAIR = { ...EACH, npc_pair: true };
const ONE = { scopes: ['instance'] };
const reads = (key: string, more = {}) => ({ op: 'fact_compare', fact: fact(key), ...more });
const FACTS = { lit: ONE, spare: ONE, tired: EACH, warned: PAIR, both: ONE, worn: EACH };

/** A tree whose last good compile has each of FACTS, read by one quest or action or none. */
function world(t: TestContext) {
  const dir = mkdtempSync(join(tmpdir(), 'loka-spared-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const [source, artifact] = [join(dir, 'source'), join(dir, 'artifact.json')];
  mkdirSync(source);
  writeFileSync(
    join(source, 'uses.json'),
    JSON.stringify(Object.keys({ ...FACTS, mana: 0, str: 0 })),
  );
  const id = (kind: string, all: object) =>
    Object.fromEntries(Object.entries(all).map(([k, v]) => [`c@1:${kind}/${k}`, v]));
  const canonical = {
    facts: id('fact', FACTS),
    resources: id('resource', { mana: {} }),
    attributes: id('attribute', { str: {} }),
    quests: id('quest', { q: { when: reads('lit') }, s: { sets: ['both', 'lit'].map((k) => ({ op: 'fact.assign', fact: fact(k) })), when: { op: 'time_since', fact: fact('both') } } }), // prettier-ignore
    scripted_actions: id('action', {
      rest: { when: reads('tired', { subject: 'actor' }) },
      greet: { when: reads('warned', { npc: ref('npc', 'nell'), with: ref('npc', 'bram') }) },
      cast: { cost: ref('resource', 'mana'), needs: ref('attribute', 'str') },
    }),
    items: id('item', { axe: { weapon: { durability: { fact: fact('worn'), wear: 1 } } } }),
  };
  writeFileSync(artifact, JSON.stringify({ canonical: JSON.stringify(canonical) }));
  /** Why `now` may not stand for `was` in the file of `section`; nothing where it may. */
  const why = (section: string, was: object, now: object) => {
    try {
      spared(source, artifact, section, { [section]: was }, { [section]: now });
      return undefined;
    } catch (e) {
      return (e as { body: string }).body;
    }
  };
  return { source, artifact, why };
}

// Breaks (the last look's F17): `Remove` on a fact, a pool or an attribute something still names, written at once; one
// nothing names, or a row only changed, refused.
test('a row is taken out only once nothing names it', (t) => {
  const { why } = world(t);
  const { lit, spare } = FACTS;
  assert.equal(why('facts', { lit, spare }, { spare }), 'lit is still named by quests/q, quests/s: change those first'); // prettier-ignore
  assert.equal(why('facts', { lit, spare }, { lit }), undefined);
  assert.equal(why('facts', { lit }, { lit: { ...lit, starts: 1 } }), undefined);
  for (const [section, key] of [['resources', 'mana'], ['attributes', 'str']] as const) // prettier-ignore
    assert.match(why(section, { [key]: {} }, {}) ?? '', /^\w+ is still named by scripted_actions\/cast/); // prettier-ignore
});

// Breaks: a row whose last use is gone since the last good compile kept until the world compiles again, which it may be the
// one thing to stop; or taken out while a row beside it still spells it.
test('a use gone from the source since the last good compile keeps nothing', (t) => {
  const { source, why } = world(t);
  writeFileSync(join(source, 'uses.json'), '["lit_up"]');
  writeFileSync(join(source, 'facts.json'), '{"facts": {"lit": {}}}'); // its own row is no use of it
  assert.equal(why('facts', { lit: ONE }, {}), undefined);
  assert.equal(why('facts', { lit: ONE }, { lit: EACH }), undefined);
  assert.match(why('facts', { lit: ONE }, { spare: { of: 'lit' } }) ?? '', /^lit is still named/);
});

// Breaks (F17): a fact turned to one for each thing, or for each pair, or back, while something reads it the other way; one
// turned as its readers can take, or back to how the world last ran, refused.
for (const [key, was, now, left] of [
  ['lit', ONE, EACH, 'quests/q'], // read of no one's there; `quests/s` only sets it
  ['both', ONE, EACH, undefined], // only set, and timed: of whoever acts
  ['spare', ONE, PAIR, undefined], // of nobody's use
  ['lit', EACH, EACH, undefined], // turned before, and another row written
  ['worn', EACH, { ...EACH, npc_pair: false }, undefined], // said, not turned
  ['tired', EACH, ONE, 'scripted_actions/rest'], // read of a subject
  ['tired', EACH, PAIR, 'scripted_actions/rest'], // toward nobody
  ['warned', PAIR, EACH, 'scripted_actions/greet'], // toward somebody
  ['worn', EACH, ONE, 'items/axe'], // a setting, no op, of each thing
  ['worn', ONE, EACH, undefined], // back from a compile that was refused
] as const)
  test(`fact ${key} turned ${JSON.stringify(was)} to ${JSON.stringify(now)}: ${left ?? 'free'}`, (t) => {
    const said = left && `${key} is still named by ${left}: change those first`;
    assert.equal(world(t).why('facts', { [key]: was }, { [key]: now }), said);
  });

// Break: `/change` never asks, so the page's Remove writes and the compile stops the world.
test('a /change that takes out a named row writes nothing', async (t) => {
  const { source, artifact } = world(t);
  const bytes = '{\n  "facts": {\n    "lit": {}\n  }\n}\n';
  writeFileSync(join(source, 'facts.json'), bytes);
  const live = serve(0, source, artifact, {});
  t.after(() => live.close());
  const sent = {
    file: 'facts.json',
    was: sha256(bytes),
    ops: [{ path: ['facts', 'lit'], delete: true }],
  };
  const url = `http://localhost:${await live.port}/change`;
  const got = await fetch(url, { method: 'POST', body: JSON.stringify(sent) });
  assert.equal(got.status, 400);
  assert.match(await got.text(), /lit is still named by quests\/q, quests\/s: change those first/);
  assert.equal(readFileSync(join(source, 'facts.json'), 'utf8'), bytes);
});
