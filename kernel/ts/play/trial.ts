// A write that may stop the world, tried on a copy before it is made (docs/system/cartridge.md#author-preview):
// a fact, pool or attribute taken out, or whose a fact is turned (the player's or the world's,
// one for each thing or pair). The compile and the loader say whether it stands, never what the last good compile named.
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { isDeepStrictEqual } from 'node:util';
import { INSTALLED, loadCartridge } from '../src/index.ts';
import { compiler } from './compile_run.ts';
import { type Bytes, placed, refuse } from './guard.ts';
import { dirOf } from './index.ts';

type Files = Map<string, Bytes>;
const WHOSE = ['scopes', 'per_subject', 'npc_pair'];

/** The key of the row of `<section>.json` that `now` takes out, or of the fact it turns another's. */
export const risked = (section: string, was: any, now: any) =>
  Object.entries<any>(Object(was?.[section])).find(([key, row]) => {
    const kept = Object(now[section])[key];
    const turned = () => WHOSE.some((f) => !isDeepStrictEqual(row?.[f], kept[f]));
    return !kept || (section === 'facts' && turned());
  })?.[0];

/** The source file of the thing at the loader's `path` (`.cartridge.npcs["c@1:npc/warden"].…`), or its folder and key;
 * none for a fact, refused as it is itself. */
function thingAt(path: string, source: Files) {
  const [, section, key] = /^\.cartridge\.(\w+)\["[^"]*\/(\w+)"\]/.exec(path) ?? [];
  if (!section || section === 'facts') return [];
  const own = (rel: string) => {
    const at = placed(rel);
    return at?.key === key && at.dir === dirOf(section);
  };
  return [[...source.keys()].find(own) ?? `${dirOf(section)}/${key}`];
}
/** What the errors of a compile of `source` are in, none when it names none; undefined when the world runs. */
async function faults(source: Files): Promise<string[] | undefined> {
  const dir = mkdtempSync(join(tmpdir(), 'loka-trial-'));
  try {
    for (const [rel, bytes] of source) {
      const path = join(dir, 'source', rel);
      mkdirSync(dirname(path), { recursive: true });
      if (bytes !== null) writeFileSync(path, bytes);
    }
    const artifact = join(dir, 'artifact.json');
    const run = await compiler(join(dir, 'source'), false)(artifact);
    if (run.status === 0) {
      const loaded = loadCartridge(readFileSync(artifact), INSTALLED);
      return loaded.ok ? undefined : thingAt(loaded.diagnostic.path, source);
    }
    const said = join(dir, 'diagnostics.json');
    const all: { severity: string; rel?: string | null }[] = existsSync(said)
      ? JSON.parse(readFileSync(said, 'utf8'))
      : [];
    return all.flatMap((d) => (d.severity === 'error' && d.rel ? [d.rel] : []));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
/** Refuses `after` for source file `file` when it would stop a world that runs, naming what needs `key`; one that does not
 * run now takes any write. False when the source changed meanwhile, so the answer is an old one: ask again. */
export async function tried(snapshot: () => Files, file: string, after: string, key: string) {
  const source = snapshot();
  const left = await faults(new Map(source).set(file, after));
  const stops = left && !(await faults(source));
  if (!isDeepStrictEqual(source, snapshot())) return false;
  if (!stops) return true;
  const named = left.filter((f) => f !== file);
  if (!named.length) refuse(400, 'Something still needs it.');
  return refuse(400, `${key} is still named by ${named.join(', ')}: change those first`);
}
