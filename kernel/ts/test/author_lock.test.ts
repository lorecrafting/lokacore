// What a door or a lock asks before it is made (kernel/ts/play/trial.ts `side`; docs/system/book-ui.md "Author mode"),
// through the real routes and compiler, on copies of sample worlds. The key's side of a door: author_mapedit.test.ts.
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import type { MapRoom } from '../play/map.ts';
import { serve } from '../play/live.ts';
import { editor, type Io } from '../play/mapedit.ts';

const room = (key: string): MapRoom => ({
  ...{ ref: key, key, file: `rooms/${key}.json`, area: null, title: key, exits: [] },
});
async function opened(t: TestContext, world: string) {
  const src = mkdtempSync(join(tmpdir(), 'loka-lock-'));
  cpSync(join(import.meta.dirname, '../../../cartridges', world), src, { recursive: true });
  const live = serve(0, src, join(src, 'none.json'), {});
  t.after(() => (live.close(), rmSync(src, { recursive: true, force: true })));
  const http = async (path: string, sent?: object): Promise<{ ok: boolean; told: any }> => {
    const at = `http://localhost:${await live.port}${path}`;
    const r = await fetch(at, sent && { method: 'POST', body: JSON.stringify(sent) });
    return { ok: r.ok, told: r.ok ? await r.json() : await r.text() };
  };
  const io: Io = {
    post: (route, sent) => http(`/${route}`, sent),
    source: async (file) => (await http(`/source?file=${file}`)).told,
    side: async (from, dir) => (await http(`/side?room=${from}&dir=${dir}`)).told,
  };
  const put = (key: string, exits: object) =>
    writeFileSync(
      join(src, `rooms/${key}.json`),
      JSON.stringify({ name: { prose: '~' }, description: { prose: '~' }, exits }),
    );
  return { src, io, put, ed: editor(io) };
}

test('a lock where no side is reached keeps its key; in a world that does not run it is refused, nothing changed', async (t) => {
  // Breaks: a lock refused in a part of the world not joined on yet; one made on a guess when no compile can tell its side.
  const { src, io, put, ed } = await opened(t, 'scars_sampler');
  put('loft', { east: { to: 'attic' } });
  put('attic', { west: { to: 'loft' } });
  assert.deepEqual(await io.side('attic', 'west'), { room: 'attic' });
  writeFileSync(join(src, 'rooms/hall.json'), '{');
  const pair = [room('attic'), room('loft')];
  await assert.rejects(ed.barrier(pair[0]!, 'west', pair, 'gap', true), /does not run now/);
  assert.equal(existsSync(join(src, 'barriers/gap.json')), false);
});

const TAKEN = [
  ['boss_sampler', 'hall', 'north', 'lair', 'The spawn guards uses this way'],
  ['water_sampler', 'pool', 'down', 'pool_bottom', "A dive in the world's water uses this way"],
  ['hidden_sampler', 'study', 'west', 'hall', 'a hidden way takes no door or lock'],
] as const;
for (const [world, from, way, to, why] of TAKEN)
  test(`a way that takes no door is refused with what uses it, nothing changed: ${why}`, async (t) => {
    // Breaks: a door on a spawn's, a dive's or a hidden way, which stops the world.
    const { src, ed } = await opened(t, world);
    const pair = [room(from), room(to)];
    await assert.rejects(ed.barrier(pair[0]!, way, pair, 'gate', false), (e: Error) =>
      e.message.startsWith(why),
    );
    assert.equal(existsSync(join(src, 'barriers/gate.json')), false);
  });

test('an exit that goes while its side is asked takes no door, and does not come back', async (t) => {
  // Breaks: the exits read before the compile's wait, so one cut in it comes back with a door and no room it leads to.
  const { src, io, put } = await opened(t, 'scars_sampler');
  const file = join(src, 'rooms/a.json');
  put('a', { east: { to: 'b' } });
  put('b', { west: { to: 'a' } });
  const ed = editor({ ...io, side: async () => (put('a', {}), { room: 'a' }) });
  const pair = [room('a'), room('b')];
  await assert.rejects(ed.barrier(pair[0]!, 'east', pair, 'gate', false), /no exit east/);
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')).exits, {});
});
