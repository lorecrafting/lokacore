// What the tests of jobs due at one instant share: a sampler compiled, one more rule put in, and time waited.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import type { World } from '../src/runtime/decision.ts';
import type { DefinitionRef } from '../src/contracts.gen.ts';
import { cartridgeOf, commands, reload } from './harness.ts';

export type Send = ReturnType<typeof commands>;
export type Edit = (c: any) => void;

export function compiled(name: string) {
  const dir = mkdtempSync(join(tmpdir(), `loka-${name}-`));
  try {
    const cwd = fileURLToPath(new URL('../../../', import.meta.url));
    execFileSync('mix', ['loka.compile', `cartridges/${name}`, join(dir, 'a')], {
      cwd,
      stdio: 'pipe',
    });
    return cartridgeOf(readFileSync(join(dir, 'a')));
  } finally {
    rmSync(dir, { recursive: true });
  }
}
export const loaded = (base: object, edit: Edit) => {
  const r = reload(base, edit);
  assert.ok(r.ok, JSON.stringify(r));
  return r.cartridge;
};
export const typed =
  (name: string, version = '0.0.1') =>
  (kind: string, k: string) =>
    ({ cartridge_id: name, cartridge_version: version, kind, key: k }) as DefinitionRef;
/** One more rule of `prefix` on `on`, open for the one hour `from`; `after` it so many seconds. */
export const rule = (
  c: any,
  prefix: string,
  on: object,
  step: object,
  from?: number,
  after?: number,
) => {
  for (const cap of ['reaction', 'fact'])
    c.lock.capabilities[cap] = c.manifest.requires.capabilities[cap] = 1;
  const when = from === undefined ? {} : { when: { op: 'time_window', from, to: from + 1 } };
  const key = after ? 'later' : 'meets';
  const late = after && { after };
  (c.reactions ??= {})[`${prefix}:reaction/${key}`] = { key, on, ...when, ...late, steps: [step] };
};
export const HOURLY = { event: 'clock_hour' };
export const waited = (w: World, s: Send, until: number): World => {
  if (w.cartridge.manifest.time_policy?.profile === 'real_elapsed') return s.elapsed(w, until);
  const r = s.send(w, { type: 'wait', until });
  assert.equal(r.decision.kind, 'accepted', JSON.stringify(r.decision));
  return r.world;
};

/** The rows and places of what the world was made with; a created thing's id differs with its command. */
export const settled = ({ state: s, entities }: World) => ({
  facts: s.facts,
  barriers: s.barriers,
  resources: s.resources,
  jobs: Object.keys(s.jobs ?? {}).length,
  places: Object.fromEntries(
    Object.entries(s.containers).filter(
      ([id, at]) => entities[id] && !s.created?.[id] && !s.created?.[at],
    ),
  ),
});
