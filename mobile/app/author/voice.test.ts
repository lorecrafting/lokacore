// Every page's title and Build's own sentences over the whole sample world (loka-mgcff.18): no page may say what only the
// files or the engine do.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { story as tell } from '../../../kernel/ts/play/story.ts';
import { writer } from '../../../kernel/ts/play/write.ts';
import { nodes, words } from '../book/__tests__/combat-book.test.ts';
import type { Dev } from '../../../kernel/ts/play/index.ts';

const none = () => {};
const store = { getItem: () => null, setItem: none, removeItem: none };
Object.assign(globalThis, { localStorage: store, sessionStorage: store, addEventListener: none, removeEventListener: none, requestAnimationFrame: none, fetch: async () => new Response('{}') }); // prettier-ignore
const { story } = await import('./build/room.tsx');
const { sheets } = await import('./build/sheet.tsx');
await import('./build/Build.tsx');
const { give } = await import('./build/given.ts');
const { things } = await import('./build/things.ts');

const root = new URL('../../../', import.meta.url);
const dir = fileURLToPath(new URL('cartridges/toolbox_showcase', root));
const dev = JSON.parse(readFileSync(new URL('protocol/fixtures/toolbox_showcase_hash.json', root), 'utf8')) as Dev; // prettier-ignore
const settle = () => new Promise((r) => setImmediate(r));

/** What no title and no sentence may have, by the fault it is. */
const FAULTS: Record<string, RegExp> = {
  'a file key': /[a-z0-9]_[a-z0-9]/,
  'a pool by its key': /\b(hp|ma|mv)\b/,
  'the kind the page has over it': /\bA(n)? (weapon|light|spell|skill|status|liquid|bandage|building|spawn|transport|action)( the game has)?[.:,]|Food\./, // prettier-ignore
  'grams by the thousand': /\d{4,} g\b|\d grams/,
  'days by the hour': /\d{3,} hours/,
  'a range of one number': /\b(\d+) to \1\b/,
  'once by a number': /\b1 times?\b|\b2 times\b/,
  'a small letter after a full stop': /[a-z][.] [a-z]/,
  'what is not there': /undefined|\[object|~/,
};
test('no title and no sentence of Build’s says a key, a unit or a kind the author does not', async () => {
  const canon = JSON.parse(dev.canonical);
  const w = writer(dir, none, () => ({}), '/dev/null');
  const told = tell(dir, dev, []);
  const api = async (path: string): Promise<[number, any]> =>
    path === '/story' ? [200, told] : path.startsWith('/users') ? [200, []] : ((await w.get(path)) ?? [404, null]); // prettier-ignore
  const game = { text: (k: string) => canon.text[k], view: () => ({ view: { entities: [] } }), entityIds: () => ({}) }; // prettier-ignore
  give({ canon: () => canon, here: () => told.map[0]?.key, game } as never);
  story(api, none, none, none);
  await settle();
  await settle();
  const pages = new Set(things().map((t) => t.page).filter((p) => !/^(talk|facts|trace):/.test(p))); // prettier-ignore
  const talks = Object.keys(canon.npcs).map((r) => `talking:${r.split('/').at(-1)}`);
  const said: [string, string][] = [];
  for (const id of [...pages, ...talks, 'def:cartridge.json', 'facts', 'story']) {
    const [kind, arg] = [id.split(':')[0]!, id.slice(id.indexOf(':') + 1)];
    let all: any[] = [];
    for (let i = 0; i < 2; i++) (all = nodes(sheets[kind]!.body(id === kind ? '' : arg)), await settle()); // prettier-ignore
    said.push([id, sheets[kind]!.title(id === kind ? '' : arg)]);
    for (const n of all) if (n?.key === 'said') said.push([id, words(n)]);
  }
  assert.ok(
    pages.size > 400 && said.length > 1000,
    `${pages.size} pages say ${said.length} things`,
  );
  const bad = said.flatMap(([id, text]) =>
    Object.entries(FAULTS).flatMap(([what, is]) =>
      is.test(text) ? [`${what}: ${id}: ${text}`] : [],
    ),
  );
  assert.deepEqual(bad, []);
});
