// A write that takes out a fact, pool or attribute, or turns whose a fact is, is tried
// on a copy first (play/trial.ts; docs/system/cartridge.md#author-preview): the real compiler over copies of sample worlds, each posted to `/change`.
import assert from 'node:assert/strict';
import { chmodSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'; // prettier-ignore
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, test, type TestContext } from 'node:test';
import { sha256 } from '../play/guard.ts';
import { writer } from '../play/write.ts';

const [bin, path] = [mkdtempSync(join(tmpdir(), 'loka-spared-bin-')), process.env.PATH];
before(() => {
  // CI has mix and no mise (as author.test.ts); a `loka.new` lasts until the file `go` is there, and makes nothing
  const made = `case "$*" in *loka.new*) until [ -e '${bin}/go' ]; do sleep 0.05; done; exit 1;; esac`;
  writeFileSync(join(bin, 'mise'), `#!/bin/sh\n${made}\nshift 2\nexec "$@"\n`);
  chmodSync(join(bin, 'mise'), 0o755);
  process.env.PATH = `${bin}:${path}`;
});
after(() => {
  process.env.PATH = path;
  rmSync(bin, { recursive: true, force: true });
});

/** A copy of sample world `name`, its files read, broken by hand and written through `/change`. */
function world(t: TestContext, name: string) {
  const root = join(mkdtempSync(join(tmpdir(), 'loka-spared-')), name);
  t.after(() => rmSync(join(root, '..'), { recursive: true, force: true }));
  mkdirSync(root);
  cpSync(join(import.meta.dirname, '../../../cartridges', name), root, { recursive: true });
  const bytes = (rel: string) => readFileSync(join(root, rel), 'utf8');
  const routes = writer(root, () => {});
  return {
    bytes,
    post: routes.post,
    /** `rel` as another editor leaves it, `from` turned to `to`. */
    edit(rel: string, from: string, to: string) {
      assert.ok(bytes(rel).includes(from), `${rel} holds ${from}`);
      writeFileSync(join(root, rel), bytes(rel).replace(from, to));
    },
    change: (file: string, op: object) =>
      routes.post('/change', { file, was: sha256(bytes(file)), ops: [op] }),
  };
}
const gone = (section: string, key: string) => ({ path: [section, key], delete: true });

// Breaks: a refusal the compiler would not make, so the page keeps what may go.
test('a pool of the engine whose own row is taken out goes back to the one built in', async (t) => {
  const w = world(t, 'resource_sampler');
  const [status, body] = await w.change('resources.json', gone('resources', 'mv'));
  assert.equal(status, 200, JSON.stringify(body));
  assert.deepEqual(Object.keys(JSON.parse(w.bytes('resources.json')).resources), ['hp']);
});

// Breaks: the write that mends a refused world held back as the one that would stop it.
test('a fact turned by hand to what its readers cannot take is turned back', async (t) => {
  const w = world(t, 'scoped_facts_sampler');
  const before = w.bytes('facts.json');
  w.edit('facts.json', '"per_subject": true', '"per_subject": true,\n      "npc_pair": true');
  const [status, body] = await w.change('facts.json', {
    path: ['facts', 'times_met', 'npc_pair'],
    delete: true,
  });
  assert.equal(status, 200, JSON.stringify(body));
  assert.equal(w.bytes('facts.json'), before);
});

// Breaks: a world that does not run now held to one that does, so nothing can go while something else is wrong.
test('a world that does not run now takes any write', async (t) => {
  const w = world(t, 'facts_sampler');
  w.edit('cartridge.json', '"entry": "', '"entry": "no_');
  const [status, body] = await w.change('facts.json', gone('facts', 'fen.tracks_found'));
  assert.equal(status, 200, JSON.stringify(body));
});

const HEARD = {
  version: 1,
  value_type: { type: 'bool', default: false },
  scopes: ['instance'],
  meaning: 'The elder heard the player speak.',
};
// Breaks: a write that stops a running world made; or the refusal naming the row itself, or nothing.
for (const [name, file, op, key, at] of [
  // world.death.restore, which no walk of refs sees
  ['damage_sampler', 'resources.json', gone('resources', 'mv'), 'mv', 'cartridge.json'],
  ['scoped_facts_sampler', 'facts.json', gone('facts', 'fed'), 'fed', 'reactions/fed.json'],
  // the compiler takes this one and the loader does not
  ['scoped_facts_sampler', 'facts.json', { path: ['facts', 'times_met', 'npc_pair'], value: true }, 'times_met', 'dialogues/miller_talk.json'], // prettier-ignore
  // the loader says only `reactions[…/water_croft]`, and an action has that key too
  ['toolbox_showcase', 'facts.json', { path: ['facts', 'watered_at', 'per_subject'], delete: true }, 'watered_at', 'areas/homestead/reactions/water_croft.json'], // prettier-ignore
  // the loader says `scripted_actions[…/oil]`, which lies in actions/
  ['use_sampler', 'facts.json', { path: ['facts', 'oiled', 'npc_pair'], value: true }, 'oiled', 'actions/oil.json'], // prettier-ignore
  // the loader says `reactions[…/elder_hears]`, which has no file of its own: an area's one file holds it
  ['speech_sampler', 'facts.json', { path: ['facts', 'elder_heard'], value: { ...HEARD, per_subject: true, npc_pair: true } }, 'elder_heard', 'reactions/elder_hears'], // prettier-ignore
  // a spell reads only a fact that is the player's (spells.ex); the page's `Whose it is` turns it
  ['spells_sampler', 'facts.json', { path: ['facts', 'lux_known', 'scopes'], value: ['instance'] }, 'lux_known', 'actions/lux.json'], // prettier-ignore
  // refused at the fact itself, by the loader and by the compiler: nothing to change first
  ['facts_sampler', 'facts.json', { path: ['facts', 'fen.tracks_found', 'npc_pair'], value: true }, 'fen.tracks_found', undefined], // prettier-ignore
  ['scoped_facts_sampler', 'facts.json', { path: ['facts', 'times_met', 'per_subject'], value: false }, 'times_met', undefined], // prettier-ignore
] as const)
  test(`${name}: ${key} stays while ${at ?? 'something'} needs it as it is`, async (t) => {
    const w = world(t, name);
    const before = w.bytes(file);
    const why = at
      ? `${key} is still named by ${at}: change those first`
      : 'Something still needs it.';
    assert.deepEqual(await w.change(file, op), [400, why]);
    assert.equal(w.bytes(file), before);
  });

// Breaks: a write made from a trial of what the source was: another editor's words lost under it.
test('a file changed during its trial is asked about again', async (t) => {
  const w = world(t, 'resource_sampler');
  const asked = w.change('resources.json', gone('resources', 'mv'));
  w.edit('resources.json', '"maximum": 25', '"maximum": 30');
  const now = w.bytes('resources.json');
  assert.equal((await asked)[0], 409);
  assert.equal(w.bytes('resources.json'), now);
});

// Breaks: a write landing in a `/new` begun during its trial, whose Undo then takes both back.
test('a write whose trial ends during a /new is refused', async (t) => {
  const w = world(t, 'resource_sampler');
  const before = w.bytes('resources.json');
  const asked = w.change('resources.json', gone('resources', 'mv'));
  const made = w.post('/new', { kind: 'room', name: 'cellar' });
  const answer = await asked;
  writeFileSync(join(bin, 'go'), ''); // before any assert: a failed one would leave it running
  assert.notEqual((await made)[0], 200);
  assert.deepEqual(answer, [409, 'a /new is running']);
  assert.equal(w.bytes('resources.json'), before);
});
