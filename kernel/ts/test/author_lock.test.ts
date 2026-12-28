// What a door or a lock asks before it is made (kernel/ts/play/trial.ts `side`; docs/system/book-ui.md "Author mode"),
// through the real routes and compiler, on copies of sample worlds. The key's side of a door: author_mapedit.test.ts.
import assert from 'node:assert/strict';
import { cpSync, existsSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test, type TestContext } from 'node:test';
import type { MapRoom } from '../play/map.ts';
import { serve } from '../play/live.ts';
import { compiler } from '../play/compile_run.ts';
import { editor, type Io } from '../play/mapedit.ts';
import { compiledCartridge } from '../play/scene_card.ts';

const room = (key: string): MapRoom => ({
  ...{ ref: key, key, file: `rooms/${key}.json`, area: null, title: key, exits: [] },
});
const BLANK = { name: { prose: '~' }, description: { prose: '~' } };
async function opened(t: TestContext, world: string) {
  const src = mkdtempSync(join(tmpdir(), 'loka-lock-'));
  cpSync(join(import.meta.dirname, '../../../cartridges', world), src, { recursive: true });
  const artifact = `${src}.json`;
  const live = serve(0, src, artifact, {});
  t.after(
    () => (live.close(), [src, artifact].map((f) => rmSync(f, { recursive: true, force: true }))),
  );
  const http = async (path: string, sent?: object): Promise<{ ok: boolean; told: any }> => {
    const at = `http://localhost:${await live.port}${path}`;
    const r = await fetch(at, sent && { method: 'POST', body: JSON.stringify(sent) });
    return { ok: r.ok, told: r.status === 200 ? await r.json() : await r.text() };
  };
  const io: Io = {
    post: (route, sent) => http(`/${route}`, sent),
    source: async (file) => (await http(`/source?file=${file}`)).told,
    side: async (from, dir) => (await http(`/side?room=${from}&dir=${dir}`)).told,
  };
  const put = (key: string, exits: object) => {
    const file = join(src, `rooms/${key}.json`);
    const was = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : BLANK;
    writeFileSync(file, JSON.stringify({ ...was, exits }));
  };
  return { src, artifact, io, put, ed: editor(io) };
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

/** A world the preview has compiled once, its rooms put first, and that then does not run. */
async function stopped(t: TestContext, world: string, rooms: Record<string, object> = {}) {
  const o = await opened(t, world);
  for (const [key, exits] of Object.entries(rooms)) o.put(key, exits);
  assert.equal((await compiler(o.src, false)(o.artifact)).status, 0);
  const [, canonical, sha256] = /^{"cartridge":(.*),"content_hash":"(\w+)"}$/s.exec(
    readFileSync(o.artifact, 'utf8'),
  )!;
  writeFileSync(o.artifact, JSON.stringify({ canonical, sha256 })); // as the preview serves it
  assert.ok(compiledCartridge(o.artifact));
  writeFileSync(join(o.src, 'rooms/broken.json'), '{}');
  return o;
}

test('a lock in a stopped world is refused though the last good compile tells a side, nothing changed', async (t) => {
  // Breaks: a key put where only a way deleted since led, so the world stops again once it is mended.
  const { src, put, ed } = await stopped(t, 'scars_sampler', {
    hall: { east: { to: 'den' }, north: { to: 'p' } },
    p: { south: { to: 'hall' }, east: { to: 'q' } },
    q: { west: { to: 'p' } },
  });
  put('hall', { east: { to: 'den' } });
  put('p', { east: { to: 'q' } });
  const pair = [room('p'), room('q')];
  await assert.rejects(ed.barrier(pair[0]!, 'east', pair, 'gap', true), /does not run now/);
  assert.equal(existsSync(join(src, 'barriers/gap.json')), false);
});

test('a door in a stopped world is not refused for a spawn that is gone', async (t) => {
  // Breaks: a door refused for what only the last good compile still has.
  const { src, ed } = await stopped(t, 'boss_sampler');
  rmSync(join(src, 'populations/guards.json'));
  const pair = [room('hall'), room('lair')];
  await ed.barrier(pair[0]!, 'north', pair, 'gate', false);
  assert.equal(existsSync(join(src, 'barriers/gate.json')), true);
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

test("a way beside a spawn's own is free; its own is taken from either end", async (t) => {
  // Breaks: a door refused on every way out of a spawn's rooms, or let on its way when pressed from the far room.
  const { io, put } = await opened(t, 'boss_sampler');
  put('hall', { north: { to: 'lair' }, east: { to: 'den' } });
  put('den', { west: { to: 'hall' } });
  assert.deepEqual(await io.side('hall', 'east'), { room: 'hall' });
  assert.equal((await io.side('lair', 'south')).used, 'The spawn guards');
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
