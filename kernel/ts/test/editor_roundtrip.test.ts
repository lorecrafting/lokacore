// A seeded sample of one-leaf edits over every card file in every cartridge, sent as Build sends them
// (write.ts GET /source, POST /change), writes only that leaf, and /undo gives the file's bytes back.
// Expected bytes are the files' own, read before the edit (docs/rnd/gui-editor-design-2026-11-04.md §4).
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readdirSync, readFileSync, realpathSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { after, test } from 'node:test';
import type { Step } from '../play/edit_model.ts';
import { DIRS, placed, REPO, rootFile } from '../play/guard.ts';
import { writer } from '../play/write.ts';

const tmp = realpathSync(mkdtempSync(join(tmpdir(), 'loka-roundtrip-')));
after(() => rmSync(tmp, { recursive: true, force: true }));
cpSync(join(REPO, 'cartridges'), tmp, { recursive: true }); // the writes land in the copy
const cartridges = readdirSync(tmp).sort();
const walk = (at: string): string[] =>
  readdirSync(at, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(at, e.name)) : [join(at, e.name)],
  );
// the files a card opens: a definition (guard.ts placed), a root file or an area bundle (rootFile)
const cards = (root: string) =>
  walk(root)
    .map((f) => relative(root, f))
    .filter((rel) => {
      const at = placed(rel);
      return at ? at.ext === 'json' && DIRS.includes(at.dir) : rootFile(rel);
    })
    .sort();
const original = new Map(
  cartridges.flatMap((c) =>
    cards(join(tmp, c)).map((rel) => [`${c}/${rel}`, readFileSync(join(tmp, c, rel), 'utf8')]),
  ),
);
const writers = new Map(cartridges.map((c) => [c, writer(join(tmp, c), () => {})]));
const post = async (c: string, url: string, sent: object) => {
  const [status, body] = (await writers.get(c)!.post(url, sent)) as [number, any];
  assert.equal(
    status,
    200,
    `${url} ${JSON.stringify(sent).slice(0, 200)}: ${JSON.stringify(body)}`,
  );
  return body;
};

// a seeded draw (mulberry32): the same sample on every run
let seed = 0x6c6f6b61;
const draw = (n: number) => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n) | 0;
};
const leaves = (v: unknown, path: Step[] = []): [Step[], unknown][] =>
  v !== null && typeof v === 'object'
    ? Object.entries(v).flatMap(([k, x]) => leaves(x, [...path, Array.isArray(v) ? Number(k) : k]))
    : [[path, v]];
// whose a fact is, tried on a copy first and refused as `playerx` (trial.ts, spared.test.ts): no leaf to draw
const WHOSE = ['scopes', 'per_subject', 'npc_pair'];
const edited = (v: unknown) =>
  typeof v === 'number' ? v + 1 : typeof v === 'boolean' ? !v : typeof v === 'string' ? `${v}x` : 0;
const SAMPLE = 60;

test('a one-leaf edit writes that leaf only, and its undo gives the file back byte for byte', async () => {
  // Breaks: /change writing more than the author's edit, or re-encoding values it was not sent; /undo restoring a re-encoded document instead of the journal's bytes.
  const files = [...original.keys()];
  let wrote = 0;
  let tables = 0;
  for (let i = 0; i < SAMPLE; i++) {
    const at = files[draw(files.length)];
    const c = at.slice(0, at.indexOf('/'));
    const rel = at.slice(c.length + 1);
    const before = readFileSync(join(tmp, at), 'utf8');
    const [, s] = (await writers.get(c)!.get(`/source?file=${encodeURIComponent(rel)}`)) as [
      number,
      any,
    ];
    const doc = JSON.parse(s.bytes);
    const all = leaves(doc).filter(([p]) => rel !== 'facts.json' || !WHOSE.includes(`${p[2]}`));
    if (!all.length) {
      tables++; // an empty table: no leaf to edit
      continue;
    }
    const [path, value] = all[draw(all.length)];
    const want = structuredClone(doc);
    let box: any = want;
    for (const k of path.slice(0, -1)) box = box[k];
    if (path.length) box[path.at(-1)!] = edited(value);
    const ops = [{ path, value: edited(value) }]; // as Build's field sends it (form.tsx)
    const { id } = await post(c, '/change', { file: rel, was: s.sha256, ops });
    wrote++;
    assert.deepEqual(
      JSON.parse(readFileSync(join(tmp, at), 'utf8')),
      path.length ? want : edited(value),
      `${at} ${path.join('.')}`,
    );
    await post(c, '/undo', { id });
    assert.equal(readFileSync(join(tmp, at), 'utf8'), before, `${at} ${path.join('.')}: undo`);
  }
  assert.equal(wrote, SAMPLE - tables, 'every sampled edit with a leaf writes');
});
