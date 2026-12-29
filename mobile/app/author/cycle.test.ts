// The files of Build that import each other in a ring: reading one of them safely means reading all. The number only goes
// down (audit 2026-12-29, finding 23): lower it when the ring shrinks; to add a file, import from one outside the ring.
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { posix } from 'node:path';
import test from 'node:test';

const RING = 82;

/** The largest set of files that all reach each other by imports that run; a type-only import does not. */
function ring(files: Record<string, string>): string[] {
  const to: Record<string, string[]> = {};
  for (const [f, text] of Object.entries(files))
    to[f] = [...text.matchAll(/^(?:import|export)\s+(?:([^'";]*?)\s*from\s*)?'(\.[^']+)'/gm)]
      .filter(([, names = '']) => !/^type\b|^\{(\s*type\s[^,}]*,?)+\s*\}$/.test(names))
      .map(([, , path]) => posix.join(posix.dirname(f), path))
      .filter((g) => g in files);
  const reach = (f: string) => {
    const seen = new Set<string>();
    for (const next = [...to[f]]; next.length;) {
      const g = next.pop()!;
      if (!seen.has(g)) (seen.add(g), next.push(...to[g]));
    }
    return seen;
  };
  const all = Object.fromEntries(Object.keys(files).map((f) => [f, reach(f)]));
  const rings = Object.keys(files).map((f) => [...all[f]].filter((g) => all[g].has(f)));
  return rings.reduce((a, b) => (b.length > a.length ? b : a), []).sort();
}

test('a ring is found through a re-export and a multi-line import, and not through types', () => {
  // Break: a pattern that misses one form of import, so the ring can grow unseen.
  const files = {
    'b/a.ts': "import {\n  x,\n} from './b.ts';",
    'b/b.ts': "export { y } from './c.tsx';",
    'b/c.tsx': "import './a.ts';",
    'b/d.ts': "import { a } from './a.ts';",
    'b/e.ts': "import type { F } from './f.ts';\nimport { type G } from './f.ts';",
    'b/f.ts': "import { e } from './e.ts';",
  };
  assert.deepEqual(ring(files), ['b/a.ts', 'b/b.ts', 'b/c.tsx']);
});

test('the ring of files in Build does not grow', () => {
  const dir = new URL('./build/', import.meta.url);
  const names = readdirSync(dir, { recursive: true, encoding: 'utf8' });
  const files = Object.fromEntries(
    names
      .filter((f) => /\.tsx?$/.test(f) && !/\.test\./.test(f))
      .map((f) => [f, readFileSync(new URL(f, dir), 'utf8')]),
  );
  const found = ring(files);
  assert.equal(found.length, RING, `${found.length} files import each other: ${found.join(' ')}`);
});
