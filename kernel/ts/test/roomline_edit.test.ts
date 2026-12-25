// Add a line for this room (kernel/ts/play/homeedit.ts lineIn, loka-a3juf): what it writes, in a world that has no such lines.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { lineIn } from '../play/homeedit.ts';
import type { MapRoom } from '../play/map.ts';
import type { Run } from '../play/mapedit.ts';

const REPO = join(import.meta.dirname, '../../..');

// Breaks (review of the per-room lines): the capability not turned on, so the world stops compiling; a second press adding a
// second blank; the line after one for every room, which hides it, or before one with a condition, which it hides; or a
// template's lines dropped, since a child's own list replaces them.
test('a line for one room compiles in a world that had none, once, and before one for every room', async () => {
  const dir = mkdtempSync(join(tmpdir(), 'loka-roomline-'));
  try {
    const at = join(dir, 'src');
    for (const made of [['cartridge'], ['npcs', 'smith']])
      execFileSync('mix', ['loka.new', ...made, at], { cwd: REPO, stdio: 'ignore' });
    const read = (file: string) => JSON.parse(readFileSync(join(at, file), 'utf8'));
    const write = (file: string, doc: unknown) =>
      writeFileSync(join(at, file), JSON.stringify(doc));
    const change = async (file: string, edit: (doc: any) => { path: any[]; value?: unknown }[]) => {
      const doc = read(file);
      for (const { path, value } of edit(doc))
        path.slice(0, -1).reduce((d, k) => (d[k] ??= {}), doc)[path.at(-1)] = value;
      write(file, doc);
    };
    const [run, start] = [{ change } as unknown as Run, { key: 'start' } as MapRoom];
    const [file, bare] = ['npcs/smith.json', read('cartridge.json')];
    delete bare.requires.capabilities.description_variant;
    write('cartridge.json', bare);
    await lineIn(run, file, start, false);
    await lineIn(run, file, start, false);
    const blank = { room: 'start', description: { prose: '~' } };
    assert.deepEqual(read(file).room_line_variants, [blank]);
    const sent = ['loka.compile', at, join(dir, 'out.json'), '--allow-placeholders'];
    const compiled = spawnSync('mix', sent, { cwd: REPO, encoding: 'utf8' });
    assert.equal(compiled.status, 0, compiled.stdout + compiled.stderr);
    const day = { when: { op: 'time_window', from: 6, to: 18 }, description: { prose: '~' } };
    const every = { description: { prose: '~' } };
    write(file, { ...read(file), room_line_variants: [day, every] });
    await lineIn(run, file, start, true);
    assert.deepEqual(read(file).room_line_variants, [day, blank, every]);
    write(file, { ...read(file), room_line_variants: undefined });
    await assert.rejects(lineIn(run, file, start, true), /are in another file, a template/);
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
});
