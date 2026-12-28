// size: allow 749, one scaffolded cartridge the tests edit in turn and the last undoes; a split needs a second scaffold
// The editor map's edits (kernel/ts/play/mapedit.ts) through the real write routes
// (play/write.ts) and the real `mix loka.new`, on one scaffolded cartridge the tests edit in turn;
// the last one undoes every gesture. Expected files are written by hand.
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync } from 'node:fs';
import { realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import { request } from 'node:http';
import { tmpdir } from 'node:os';
import { join, relative } from 'node:path';
import { after, before, test } from 'node:test';
import { added } from '../play/card.ts';
import { paired } from '../play/action.ts';
import { serve } from '../play/live.ts';
import { cellAt, toward, type MapRoom } from '../play/map.ts';
import { create, editor, freeKey, type Io } from '../play/mapedit.ts';

const REPO = join(import.meta.dirname, '../../..');
const dir = realpathSync(mkdtempSync(join(tmpdir(), 'loka-mapedit-')));
const src = join(dir, 'src');
const read = (rel: string) => readFileSync(join(src, rel), 'utf8');
const json = (rel: string) => JSON.parse(read(rel));
const files = (at = src): string[] =>
  readdirSync(at, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? files(join(at, e.name)) : [relative(src, join(at, e.name))],
  );
const room = (key: string, file = `rooms/${key}.json`, area: string | null = null): MapRoom => ({
  ref: key,
  key,
  file,
  area,
  title: key,
  exits: [],
});
const [start, b, cellar] = [room('start'), room('b'), room('cellar')];
let c = room('c');
const rooms = () => [start, b, c, cellar];
let ed: ReturnType<typeof editor>;
let close = () => {};
let ask: (path: string) => Promise<{ ok: boolean; told: any }>;
let snapshot: Record<string, string>;
let io: Io;

const open = async (at: string) => {
  const live = serve(0, at, join(dir, 'none.json'));
  const port = await live.port;
  const http = (path: string, sent?: object) =>
    new Promise<{ ok: boolean; told: any }>((done, fail) => {
      const method = sent ? 'POST' : 'GET';
      // No kept-alive socket: a compile here blocks past the server's 5 s idle close (ECONNRESET).
      const headers = { host: `localhost:${port}` };
      const req = request({ agent: false, port, path, method, headers });
      req.on('error', fail).on('response', async (res) => {
        let text = '';
        for await (const chunk of res) text += chunk;
        const told = res.headers['content-type'] ? JSON.parse(text) : text;
        done({ ok: res.statusCode === 200, told });
      });
      req.end(sent && JSON.stringify(sent));
    });
  const io: Io = {
    post: (route, sent) => http(`/${route}`, sent),
    source: async (file) => (await http(`/source?file=${encodeURIComponent(file)}`)).told,
    side: async (room, dir) => (await http(`/side?room=${room}&dir=${dir}`)).told,
  };
  return { close: () => live.close(), http, io };
};

before(async () => {
  // CI has mix but no mise: the stub runs the command (as ci.yml's kernel job does)
  mkdirSync(join(dir, 'bin'));
  writeFileSync(join(dir, 'bin/mise'), '#!/bin/sh\nshift 2\nexec "$@"\n');
  chmodSync(join(dir, 'bin/mise'), 0o755);
  process.env.PATH = `${join(dir, 'bin')}:${process.env.PATH}`;
  execFileSync('mix', ['loka.new', 'cartridge', src], { cwd: REPO, stdio: 'ignore' });
  const blank = read('rooms/start.json');
  writeFileSync(join(src, 'rooms/b.json'), blank);
  writeFileSync(join(src, 'rooms/c.json'), blank);
  // d and e: exits by full ref, as rooms_sampler writes them (loka-hcnlh.74)
  const { id, version } = json('cartridge.json');
  const to = (key: string) => ({
    to: { cartridge_id: id, cartridge_version: version, kind: 'room', key },
  });
  const at = (exits: object) => JSON.stringify({ ...JSON.parse(blank), exits }, null, 2) + '\n';
  writeFileSync(join(src, 'rooms/d.json'), at({ east: to('e'), north: to('e'), up: to('e') }));
  writeFileSync(join(src, 'rooms/e.json'), at({ west: to('d'), south: to('d'), down: to('d') }));
  // f and g: rooms of the area bundle areas/pen.json (loka-hcnlh.77)
  const pen = (exits: object) => ({ ...JSON.parse(blank), exits });
  const f = pen({ east: { to: 'g' }, north: { to: 'g' }, up: { to: 'g' } });
  const g = pen({ west: { to: 'f' }, south: { to: 'f' }, down: { to: 'f' } });
  mkdirSync(join(src, 'areas'), { recursive: true });
  writeFileSync(join(src, 'areas/pen.json'), JSON.stringify({ rooms: { f, g } }, null, 2) + '\n');
  writeFileSync(
    join(src, 'outline.json'),
    '{ "parts": [{ "beats": [{ "n": 1 }, { "n": 2, "nodes": ["rooms/b"] }] }] }\n',
  );
  snapshot = Object.fromEntries(files().map((f) => [f, read(f)]));
  ({ close, http: ask, io } = await open(src));
  ed = editor(io);
});
after(() => {
  close();
  rmSync(dir, { recursive: true, force: true });
});

test('a drag writes the layout cell, appends an unplaced room, and refuses a taken cell', async () => {
  // Breaks: a drag appending a second row for a placed room; an unplaced room not getting one;
  // two rooms put in one cell.
  await ed.place(b, { x: 1, y: 0, z: 0 });
  await ed.place(start, { x: 0, y: 1, z: 0 });
  await assert.rejects(ed.place(b, { x: 0, y: 1, z: 0 }), /start is in that cell/);
  assert.deepEqual(json('layout.json'), [
    { room: 'start', x: 0, y: 1, z: 0 },
    { room: 'b', x: 1, y: 0, z: 0 },
  ]);
});

test("a drop on the room's own cell writes nothing", async () => {
  // Breaks: the drop writing its identical layout row (a recompile and an undo step for nothing).
  let posts = 0;
  const counted = editor({ ...io, post: (route, sent) => (posts++, io.post(route, sent)) });
  await counted.place(start, { x: 0, y: 1, z: 0 });
  assert.equal(posts, 0);
});

test('an exit draw writes both faces, a one-way draw one, and a refused draw puts its first face back', async () => {
  // Breaks: the reciprocal face missing or in the wrong direction; a one-way draw writing it; a
  // second face refused (taken) leaving the first face written; one-way toggling the wrong face.
  await ed.link(start, 'east', b);
  await ed.link(start, 'north', c, true);
  assert.deepEqual(json('rooms/start.json').exits, { east: { to: 'b' }, north: { to: 'c' } });
  assert.deepEqual(json('rooms/b.json').exits, { west: { to: 'start' } });
  assert.deepEqual(json('rooms/c.json').exits, {});
  const before = read('rooms/c.json');
  await assert.rejects(ed.link(c, 'east', b), /b already has an exit west/);
  assert.equal(read('rooms/c.json'), before);
  await ed.oneWay(start, 'east', rooms());
  assert.deepEqual(json('rooms/b.json').exits, {});
  await ed.oneWay(start, 'east', rooms());
  assert.deepEqual(json('rooms/b.json').exits, { west: { to: 'start' } });
});

test('a delete removes both faces, but not a face that leads elsewhere', async () => {
  // Breaks: the reciprocal face left behind; another exit of the far room deleted with it.
  await ed.unlink(start, 'east', rooms());
  assert.deepEqual(json('rooms/b.json').exits, {});
  await ed.link(c, 'south', b, true);
  await ed.unlink(start, 'north', rooms());
  assert.deepEqual(json('rooms/start.json').exits, {});
  assert.deepEqual(json('rooms/c.json').exits, { south: { to: 'b' } });
});

test('new room from here makes a ~ room linked both ways and placed beside it', async () => {
  // Breaks: the new room's words written by the tool; the back link or the from-room's exit
  // missing; the room left off the layout; no file resolved, so Build cannot open it to name (F3.4).
  assert.equal(await ed.grow(start, 'south', 'cellar'), 'rooms/cellar.json');
  const made = json('rooms/cellar.json');
  assert.deepEqual([made.name, made.description], [{ prose: '~' }, { prose: '~' }]);
  assert.deepEqual(made.exits, { north: { to: 'start' } });
  assert.deepEqual(json('rooms/start.json').exits, { south: { to: 'cellar' } });
  assert.deepEqual(json('layout.json')[2], { room: 'cellar', x: 0, y: 2, z: 0 });
  // Break: the new room's own card cannot Undo its making (review 683 nit 2, mapedit.ts told.files)
  const id = ed.newest('rooms/cellar.json');
  assert.ok(id !== undefined && id === ed.newest('rooms/start.json'));
  // Breaks: the name the author typed left out, or the room and its name two presses of Undo
  assert.equal(await ed.grow(start, 'up', 'loft', 'The Loft'), 'rooms/loft.json');
  assert.deepEqual(json('rooms/loft.json').name, { prose: 'The Loft' });
  assert.equal(ed.newest('rooms/loft.json'), ed.newest('rooms/start.json'));
  await assert.rejects(ed.grow(start, 'south', 'cellar2'), /start already has an exit south$/);
  // Breaks: the server's own refusal text replaced by the stale-file message
  await assert.rejects(ed.grow(start, 'west', 'Cellar'), /kind, name, area/);
});

test('new room from here keys the room room_<n> past a compiled room_1, linked both ways', async () => {
  // Breaks: a compiled room's key reused (the starter refuses the room), or the key not room_<n>.
  const key = freeKey('room', 'room', [{ kind: 'room', ref: 'cart@0:room/room_1' }], []);
  await ed.grow(b, 'east', key);
  assert.deepEqual(json('rooms/room_2.json').exits, { west: { to: 'b' } });
  assert.deepEqual(json('rooms/b.json').exits.east, { to: 'room_2' });
});

test('move to area moves the file and the cartridge still compiles', async () => {
  // Breaks: the file copied rather than moved, or put outside `areas/<area>/rooms/`.
  await ed.move(c, 'yard');
  c = room('c', 'areas/yard/rooms/c.json', 'yard');
  assert.equal(existsSync(join(src, 'rooms/c.json')), false);
  assert.deepEqual(json(c.file!).exits, { south: { to: 'b' } });
  const out = join(dir, 'out.json');
  const compiled = spawnSync('mix', ['loka.compile', src, out, '--allow-placeholders'], {
    cwd: REPO,
    encoding: 'utf8',
  });
  assert.equal(compiled.status, 0, compiled.stderr);
});

test("an NPC given hp by the card's Add compiles", () => {
  // Breaks: Add hp seeded at the schema's least value (BODY_BELOW_ZERO, resources.ex), so a
  // combat NPC always starts from a file the compiler refuses.
  const defs = JSON.parse(
    readFileSync(join(REPO, 'schemas/source/defs.schema.json'), 'utf8'),
  ).$defs;
  const [prose, room] = [{ prose: '~' }, 'start'];
  const ox = { keywords: ['ox'], name: prose, description: prose, room_line: prose, room };
  mkdirSync(join(src, 'npcs'));
  writeFileSync(
    join(src, 'npcs/ox.json'),
    JSON.stringify(added(ox, 'hp', defs, 'source.NpcDefinition')),
  );
  const compiled = spawnSync(
    'mix',
    ['loka.compile', src, join(dir, 'out.json'), '--allow-placeholders'],
    {
      cwd: REPO,
      encoding: 'utf8',
    },
  );
  rmSync(join(src, 'npcs'), { recursive: true });
  assert.equal(compiled.status, 0, compiled.stdout + compiled.stderr);
});

test("an action and a reaction built by their cards' adds compile", () => {
  // Breaks: an Action or Reaction card Add (or the check's paired failure) seeded at a value the
  // compiler refuses (OUTCOME_MISMATCH, a cooldown or delay below its minimum, an empty tip or
  // when, a craft with neither consume nor yield set), so every such add leaves a world that does
  // not compile. A craft has no least value: the author chooses its consume or yield.
  const defs = JSON.parse(
    readFileSync(join(REPO, 'schemas/source/defs.schema.json'), 'utf8'),
  ).$defs;
  const prose = { prose: '~' };
  const adds = (doc: object, fields: string[], def: string) =>
    fields.reduce((d, f) => added(d, f, defs, def)!, doc as Record<string, unknown>);
  assert.equal(added({}, 'craft', defs, 'source.ScriptedAction'), undefined);
  let action = adds(
    {
      ...{ name: prose, aliases: ['ponder'], target: { kind: 'use', tool: { tag: 'rod' } } },
      ...{
        priority: 1,
        outcomes: {
          success: { steps: [{ op: 'event.emit', event: 'bite' }], narration: { actor: prose } },
        },
      },
    },
    ['cooldown', 'duration', 'reason', 'tip', 'policy'],
    'source.ScriptedAction',
  );
  action = paired({ ...action, check: { key: 'ponder', kind: 'luck', chance: 50 } }, defs);
  const reaction = adds(
    { on: { event: 'clock_hour' }, steps: [] },
    ['after', 'silent', 'when'],
    'source.ReactionRule',
  );
  const kept = read('cartridge.json');
  const cartridge = JSON.parse(kept);
  Object.assign(cartridge.requires.capabilities, {
    scripted_action: 1,
    check: 1,
    fact: 1,
    reaction: 1,
    schedule: 1,
    policy: 1,
  });
  writeFileSync(join(src, 'cartridge.json'), JSON.stringify(cartridge));
  mkdirSync(join(src, 'actions'));
  mkdirSync(join(src, 'reactions'));
  writeFileSync(join(src, 'actions/ponder.json'), JSON.stringify(action));
  writeFileSync(join(src, 'reactions/chime.json'), JSON.stringify(reaction));
  const compiled = spawnSync(
    'mix',
    ['loka.compile', src, join(dir, 'out.json'), '--allow-placeholders'],
    { cwd: REPO, encoding: 'utf8' },
  );
  rmSync(join(src, 'actions'), { recursive: true });
  rmSync(join(src, 'reactions'), { recursive: true });
  writeFileSync(join(src, 'cartridge.json'), kept);
  assert.equal(compiled.status, 0, compiled.stdout + compiled.stderr);
});

test('a template dropped on a room makes its child there; a refused drop writes nothing; undo removes it', async () => {
  // Breaks: --extends not passed (the child lacks the parent's hp), the child left unplaced, a
  // refused drop leaving a file, or /templates missing an area's or an item abstract, or listing a
  // concrete NPC, or reading through a link to an abstract file outside the tree.
  const tpl = 'areas/barn/npcs/goat.json';
  mkdirSync(join(src, 'areas/barn/npcs'), { recursive: true });
  const hp = { minimum: 0, maximum: 1, start: 1, gain: 0 };
  writeFileSync(join(src, tpl), JSON.stringify({ abstract: true, hp }));
  mkdirSync(join(src, 'items'));
  writeFileSync(join(src, 'items/sack.json'), '{ "abstract": true }');
  writeFileSync(join(src, 'areas/barn/npcs/cow.json'), '{ "abstract": false }');
  writeFileSync(join(src, 'rooms/mould.json'), '{ "abstract": true }');
  const ox = join(mkdtempSync(join(tmpdir(), 'outside-')), 'ox.json');
  writeFileSync(ox, '{ "abstract": true }');
  symlinkSync(ox, join(src, 'items/ox.json'));
  const listed = await ask('/templates');
  assert.deepEqual(
    [listed.ok, listed.told],
    [
      true,
      [
        { dir: 'npcs', key: 'goat' },
        { dir: 'items', key: 'sack' },
        { dir: 'rooms', key: 'mould' },
      ],
    ],
  );
  rmSync(join(src, 'items'), { recursive: true });
  for (const f of ['areas/barn/npcs/cow.json', 'rooms/mould.json']) rmSync(join(src, f));
  const was = files();
  // c is in the area yard; a root room may extend any area's template
  await assert.rejects(ed.made(c, 'npcs', 'goat_1', 'goat'), /belongs to the area barn/);
  assert.deepEqual(files(), was);
  await ed.made(start, 'npcs', 'goat_1', 'goat');
  const out = join(dir, 'out.json');
  const compiled = spawnSync('mix', ['loka.compile', src, out, '--allow-placeholders'], {
    cwd: REPO,
    encoding: 'utf8',
  });
  assert.equal(compiled.status, 0, compiled.stdout + compiled.stderr);
  const npcs = JSON.parse(readFileSync(out, 'utf8')).cartridge.npcs;
  const child = Object.entries(npcs).find(([ref]) => ref.endsWith(':npc/goat_1'))?.[1] as any;
  assert.deepEqual([child?.hp, child?.room?.key], [hp, 'start']);
  await ed.undo();
  rmSync(join(src, 'areas/barn'), { recursive: true });
  assert.deepEqual(
    files(),
    was.filter((f) => f !== tpl),
  );
});

test('a barrier drop writes a locked barrier named on both faces, and refuses a one-way exit', async () => {
  // Breaks: one face left without the barrier (BARRIER_MISMATCH); `initial` not locked; a barrier
  // on a one-way exit; a lock made with no key, or, pressed on its far side as here, its key left there, behind its
  // own door (BARRIER_UNREACHABLE_KEY).
  await ed.barrier(cellar, 'north', rooms(), 'hatch', true);
  assert.deepEqual(json('barriers/hatch.json'), {
    keywords: ['hatch'],
    name: { prose: '~' },
    initial: 'locked',
    key_item: 'hatch_key',
  });
  assert.deepEqual(json('items/hatch_key.json').location, { in: 'room', room: 'start' });
  assert.deepEqual(json('rooms/start.json').exits.south, { to: 'cellar', barrier: 'hatch' });
  assert.deepEqual(json('rooms/cellar.json').exits.north, { to: 'start', barrier: 'hatch' });
  await assert.rejects(ed.barrier(c, 'south', rooms(), 'gate', false), /needs the exit both ways/);
  await assert.rejects(ed.barrier(start, 'south', rooms(), 'trap', false), /already has hatch/);
  assert.equal(existsSync(join(src, 'barriers/trap.json')), false);
});

test("a barrier between two rooms of one area is that area's; a refusal leaves no barrier file", async () => {
  // Breaks: a shared-area barrier put at the root, or a second barrier overwriting the first.
  await ed.grow(c, 'east', 'shed');
  const shed = room('shed', 'areas/yard/rooms/shed.json', 'yard');
  await ed.barrier(c, 'east', [...rooms(), shed], 'gate', false);
  assert.deepEqual(json('areas/yard/barriers/gate.json').initial, 'closed');
  assert.equal(existsSync(join(src, 'barriers/gate.json')), false);
});

test("a new NPC or item lands in the selected room's area, placed in that room", async () => {
  // Breaks: the area dropped (the file at the root), or the placement left as the scaffold's.
  await ed.made(c, 'npcs', 'hen');
  await ed.made(c, 'items', 'pail');
  const [hen, pail] = [json('areas/yard/npcs/hen.json'), json('areas/yard/items/pail.json')];
  assert.deepEqual([hen.room, hen.location], ['c', undefined]);
  assert.deepEqual([pail.location, pail.room], [{ in: 'room', room: 'c' }, undefined]);
  assert.equal(existsSync(join(src, 'npcs/hen.json')), false);
  assert.equal(existsSync(join(src, 'items/pail.json')), false);
});

test('Shop makes the coin and the ware a person lacks, then a shop that compiles; a second uses both', async () => {
  // Breaks: a part missing (no coin, no ware, no commerce: the compile refuses each), the ware made
  // off the person or out of their area, a coin that fills at once so nothing can be bought, a body
  // pool taken for the coin, a coin or ware made again when there is one, or a shop on disk replaced; a coin made with no
  // name asked (F40: `resource 1` for good), or not called as the author typed it.
  const file = 'areas/yard/npcs/hen.json';
  const free = { item: 'item_7' };
  const of = { file, key: 'hen', area: 'yard', free, commerce: 1 };
  const before = ed.undoable();
  assert.deepEqual([await ed.shop(of), ed.undoable(), json(file).shop], [false, before, undefined]);
  assert.equal(await ed.shop({ ...of, money: 'Gold Crowns' }), true);
  const made = json('resources.json').resources.gold_crowns;
  assert.ok(made.maximum > 2 * made.start, 'room to earn');
  assert.deepEqual(json('areas/yard/items/item_7.json').location, { in: 'npc', npc: 'hen' });
  const hen = json(file);
  assert.deepEqual(
    [hen.shop.resource, hen.shop.offers, hen.resource_starts],
    ['gold_crowns', [{ item: 'item_7', buy: 1, sell: 1 }], { gold_crowns: made.start }],
  );
  const args = ['loka.compile', src, join(dir, 'shop.json'), '--allow-placeholders'];
  const compiled = spawnSync('mix', args, { cwd: REPO, encoding: 'utf8' });
  assert.equal(compiled.status, 0, compiled.stdout + compiled.stderr);
  // Breaks: New taking a name a pool has, whose definition it would then write over.
  for (const has of ['Gold Crowns', 'HP'])
    await assert.rejects(create(io, 'resources', [], [], has), /already exists/);
  await ed.undo();
  assert.deepEqual(
    [json(file).shop, existsSync(join(src, 'areas/yard/items/item_7.json'))],
    [undefined, false],
  );
  const was = existsSync(join(src, 'resources.json')) && read('resources.json');
  const pool = { minimum: 0, maximum: 9, start: 3, gain: 0 };
  writeFileSync(
    join(src, 'resources.json'),
    JSON.stringify({ resources: { hp: pool, gold: pool } }),
  );
  await ed.shop({ ...of, item: 'pail' });
  assert.deepEqual([json(file).shop.resource, json(file).shop.offers[0].item], ['gold', 'pail']);
  assert.deepEqual(Object.keys(json('resources.json').resources), ['hp', 'gold']);
  await assert.rejects(ed.shop(of), /hen already has a shop/);
  assert.equal(json(file).shop.offers[0].item, 'pail');
  assert.equal(existsSync(join(src, 'areas/yard/items/item_7.json')), false);
  await ed.undo();
  if (was) writeFileSync(join(src, 'resources.json'), was);
  else rmSync(join(src, 'resources.json'));
});

test("placement moves an NPC's room and replaces an item's whole location; undo puts it back", async () => {
  // Breaks: an item's old `room` kept beside its new holder, an NPC given a `location`, no Undo, or
  // the generic sheet's write sent with the fresh hash, so a sheet read before the move overwrites it,
  // or a later write's refusal leaving the gesture's earlier write on disk.
  const [hen, pail] = ['areas/yard/npcs/hen.json', 'areas/yard/items/pail.json'];
  const was = (await io.source(hen)).sha256; // the sheet's read
  await ed.put(hen, 'npcs', 'room', 'b');
  const [x, c] = [[{ path: ['x'], value: 1 }], [{ path: ['room'], value: 'c' }]];
  await assert.rejects(ed.change([pail, (await io.source(pail)).sha256, x], [hen, was, c]));
  assert.equal(json(pail).x, undefined);
  await ed.put(pail, 'items', 'npc', 'hen');
  assert.deepEqual([json(hen).room, json(hen).location], ['b', undefined]);
  assert.deepEqual(json(pail).location, { in: 'npc', npc: 'hen' });
  await ed.undo();
  await ed.undo();
  assert.deepEqual([json(hen).room, json(pail).location], ['c', { in: 'room', room: 'c' }]);
});

test('two New item in a row, before a recompile, write item_1 then item_2', async () => {
  // Breaks: the second New reusing item_1 because the story still lacks it (the starter refuses it).
  await ed.made(start, 'items', freeKey('item', 'item', [], []));
  await ed.made(start, 'items', freeKey('item', 'item', [], []));
  for (const key of ['item_1', 'item_2'])
    assert.deepEqual(json(`items/${key}.json`).location, { in: 'room', room: 'start' });
});

test('a map point maps to its layout cell, and a drag between cells to a compass direction', () => {
  // Breaks: the cell size or pan offset wrong in the inverse of `centre`; a diagonal or
  // cross-level drag read as an exit.
  assert.deepEqual(cellAt({ zoom: 1, x: 10, y: 20 }, { x: 74, y: 84 }), { x: 1, y: 1 });
  assert.deepEqual(cellAt({ zoom: 2, x: 0, y: 0 }, { x: 127, y: 128 }), { x: 0, y: 1 });
  const o = { x: 0, y: 0, z: 0 };
  const to = (x: number, y: number, z = 0) => toward(o, { x, y, z });
  assert.deepEqual(
    [
      to(1, 0),
      to(-1, 0),
      to(0, 1),
      to(0, -1),
      to(1, 1),
      to(-2, 1),
      to(1, -2),
      to(1, 0, 1),
      to(0, 0),
    ],
    ['east', 'west', 'south', 'north', 'east', 'west', 'north', undefined, undefined],
  );
});

test("a bind appends the short ref to that beat's nodes, and refuses a missing beat, a repeat or an unknown ref", async () => {
  // Breaks: a bind that replaces the beat's nodes, writes another beat, binds a ref twice, or
  // writes a ref the last compile does not have (the beat then reads missing, story.ts).
  const known = ['rooms/b', 'rooms/c'];
  await assert.rejects(ed.bind(0, 1, 'nosuch/thing', known), /nosuch\/thing is no definition/);
  await ed.bind(0, 1, 'rooms/c', known);
  await ed.bind(0, 2, 'rooms/c', known);
  assert.deepEqual(
    json('outline.json').parts[0].beats.map((x: { nodes?: string[] }) => x.nodes),
    [['rooms/c'], ['rooms/b', 'rooms/c']],
  );
  await assert.rejects(ed.bind(0, 3, 'rooms/c', known), /part 1 has no beat 3/);
  await assert.rejects(ed.bind(1, 1, 'rooms/c', known), /outline.json has no part 2/);
  await assert.rejects(ed.bind(0, 2, 'rooms/b', known), /beat 2 already binds rooms\/b/);
});

test('a beat is added in number order, retitled and removed; a repeated or a below-1 number is refused', async () => {
  // Breaks: an add that writes a repeated n (readOutline then refuses the whole outline) or a number
  // below 1, appends out of number order, a retitle or remove that lands on another beat, an empty
  // title written instead of removed, or an empty title on an untitled beat sent as a delete.
  await assert.rejects(ed.addBeat(0, 2), /outline.json already has beat 2/);
  await assert.rejects(ed.addBeat(0, 0), /a whole number from 1, not 0/);
  await ed.addBeat(0, 5);
  await ed.addBeat(0, 4);
  let posts = 0;
  await editor({ ...io, post: (route, sent) => (posts++, io.post(route, sent)) }).titleBeat(
    0,
    4,
    '',
  );
  assert.equal(posts, 0);
  await ed.titleBeat(0, 5, 'The well');
  await ed.dropBeat(0, 1);
  const beats = () =>
    json('outline.json').parts[0].beats.map((b: { n: number; title?: string }) => [b.n, b.title]);
  assert.deepEqual(beats(), [
    [2, undefined],
    [4, undefined],
    [5, 'The well'],
  ]);
  await ed.titleBeat(0, 5, '');
  assert.deepEqual(beats(), [
    [2, undefined],
    [4, undefined],
    [5, undefined],
  ]);
  await assert.rejects(ed.dropBeat(0, 1), /part 1 has no beat 1/);
  await assert.rejects(ed.dropBeat(1, 1), /outline.json has no part 2/);
  await ed.addBeat(0, 1); // 1 is the least number, and goes first
  assert.deepEqual(beats()[0], [1, undefined]);
});

test('a part is added last with no beats, retitled and removed with its beats; a missing part is refused', async () => {
  // Breaks: an add that replaces the parts or puts the new part first, a retitle or remove that lands
  // on another part, an empty title written instead of removed, or a remove past the last part
  // that writes nothing yet reports done.
  await ed.addPart();
  await ed.titlePart(1, 'Placeholder two');
  const parts = () =>
    json('outline.json').parts.map((p: { title?: string; beats: { n: number }[] }) => [
      p.title,
      p.beats.map((b) => b.n),
    ]);
  assert.deepEqual(parts(), [
    [undefined, [1, 2, 4, 5]],
    ['Placeholder two', []],
  ]);
  await ed.titlePart(1, '');
  const steps = ed.undoable();
  await ed.titlePart(0, ''); // untitled already: no write, no Undo step
  assert.equal(ed.undoable(), steps);
  await ed.dropPart(0);
  assert.deepEqual(parts(), [[undefined, []]]);
  await assert.rejects(ed.dropPart(1), /outline.json has no part 2/);
  await assert.rejects(ed.titlePart(1, 'x'), /outline.json has no part 2/);
});

test('a refused put-back is told with the refusal that stopped the gesture', async () => {
  // Breaks: the put-back's refusal hiding why the gesture stopped, or a refusal sent as text
  // reported as a stale file.
  const io: Io = {
    post: async (route) =>
      route === 'undo' ? { ok: false, told: 'held' } : { ok: true, told: { id: 1 } },
    source: async (file) => ({
      bytes: file === 'y.json' ? '{"exits":{"west":{"to":"z"}}}' : '{}',
      sha256: '',
    }),
    side: async (room) => ({ room }),
  };
  const [x, y] = [room('x', 'x.json'), room('y', 'y.json')];
  await assert.rejects(
    editor(io).link(x, 'east', y),
    /y already has an exit west; undo stopped: held$/,
  );
});

test('a drop on an empty map writes the first row at 0,0,0 and the knowledge it needs', async () => {
  // Breaks: an empty map refusing the drop; a row without knowledge@1 (lib/loka/content/layout.ex:62).
  const old = (rel = '') => join(dir, 'old', rel);
  const read = (rel: string) => JSON.parse(readFileSync(old(rel), 'utf8'));
  execFileSync('mix', ['loka.new', 'cartridge', old()], { cwd: REPO, stdio: 'ignore' });
  rmSync(old('layout.json')); // a world made before the starter placed its room
  const cartridge = read('cartridge.json');
  delete cartridge.requires.capabilities.knowledge;
  writeFileSync(old('cartridge.json'), JSON.stringify(cartridge));
  const s = await open(old());
  await editor(s.io).first().finally(s.close);
  const got = [read('layout.json'), read('cartridge.json').requires.capabilities.knowledge];
  assert.deepEqual(got, [[{ room: 'start', x: 0, y: 0, z: 0 }], 1]);
});

test('a key a file or an area bundle already holds is refused, compiled or not', async () => {
  // Breaks: New room from here joining an uncompiled room; a second npc_9 or bundled item_9 file.
  const planted = {
    'rooms/room_9.json': read('rooms/start.json'),
    'npcs/npc_9.json': '{}\n',
    'areas/zz.json': '{ "items": { "item_9": {} }, "scenes": { "cut_9": {} } }\n',
  };
  for (const [f, bytes] of Object.entries(planted)) writeFileSync(join(src, f), bytes);
  try {
    const was = read('rooms/b.json');
    await assert.rejects(
      ed.grow(b, 'south', 'room_9'),
      /rooms\/room_9 exists in rooms\/room_9.json/,
    );
    assert.deepEqual(
      [read('rooms/b.json'), read('rooms/room_9.json')],
      [was, planted['rooms/room_9.json']],
    );
    await assert.rejects(ed.made(c, 'npcs', 'npc_9'), /npcs\/npc_9 exists in npcs\/npc_9.json/);
    assert.equal(existsSync(join(src, 'areas/yard/npcs/npc_9.json')), false);
    await assert.rejects(
      ed.made(start, 'items', 'item_9'),
      /items\/item_9 exists in areas\/zz.json/,
    );
    assert.equal(existsSync(join(src, 'items/item_9.json')), false);
    // Breaks: a New area (its first room) not checked as a room; a key of another kind counted.
    assert.deepEqual(await io.post('new', { kind: 'areas', name: 'room_9' }), {
      ok: false,
      told: 'rooms/room_9 exists in rooms/room_9.json',
    });
    // Breaks: a cutscene checked under cutscene/ (not scenes/); a New area joining an area folder.
    assert.deepEqual(await io.post('new', { kind: 'cutscene', name: 'cut_9' }), {
      ok: false,
      told: 'scenes/cut_9 exists in areas/zz.json',
    });
    const area = (await io.post('new', { kind: 'areas', name: 'yard' })) as { told: string };
    assert.match(area.told, /areas\/yard\//);
    await ed.made(start, 'items', 'npc_9');
  } finally {
    for (const f of Object.keys(planted)) rmSync(join(src, f));
  }
});

test('delete, one-way and barrier read an exit written as a full ref', async () => {
  // Breaks: an exit's `to` read only as a short key, so Delete leaves the far face behind and
  // One-way and Barrier refuse "[object Object] is not on the map".
  const [d, e] = [room('d'), room('e')];
  await ed.unlink(d, 'east', [d, e]);
  await ed.oneWay(d, 'north', [d, e]);
  await ed.barrier(d, 'up', [d, e], 'trapdoor', false);
  assert.deepEqual(Object.keys(json('rooms/d.json').exits), ['north', 'up']);
  assert.equal(json('rooms/d.json').exits.up.barrier, 'trapdoor');
  assert.equal(json('rooms/e.json').exits.down.barrier, 'trapdoor');
  assert.deepEqual(Object.keys(json('rooms/e.json').exits), ['down']);
  // Breaks: One-way's draw-back writes a short key beside the full-ref near face.
  await ed.oneWay(d, 'north', [d, e]);
  assert.deepEqual(json('rooms/e.json').exits.south.to, {
    ...json('rooms/d.json').exits.north.to,
    key: 'd',
  });
});

test("delete, one-way and barrier edit a bundled room's own exits, not the bundle's top level", async () => {
  // Breaks: a room in areas/<a>.json read and written at the file's top-level `exits`, so the
  // gestures refuse "f has no exit east" or write beside `rooms`; a barrier between them not
  // owned at the root.
  const [f, g] = [room('f', 'areas/pen.json', 'pen'), room('g', 'areas/pen.json', 'pen')];
  await ed.unlink(f, 'east', [f, g]);
  await assert.rejects(ed.link(f, 'north', g), /f already has an exit north/);
  await ed.link(f, 'west', g, true);
  await ed.oneWay(f, 'north', [f, g]);
  await ed.barrier(f, 'up', [f, g], 'stile', false);
  const { rooms, ...rest } = json('areas/pen.json');
  assert.deepEqual(rest, {});
  const up = { to: 'g', barrier: 'stile' };
  assert.deepEqual(rooms.f.exits, { north: { to: 'g' }, up, west: { to: 'g' } });
  assert.deepEqual(rooms.g.exits, { down: { to: 'f', barrier: 'stile' } });
  assert.ok(existsSync(join(src, 'barriers/stile.json')));
});

test('new room and new NPC from a bundled room land in its area folder, joined in the bundle', async () => {
  // Breaks: `mix loka.new` refusing --from or --area for a room only areas/pen.json holds, or the
  // back exit written to a new rooms/f.json beside the bundle (a duplicate definition).
  const f = room('f', 'areas/pen.json', 'pen');
  await ed.made(f, 'npcs', 'ram'); // first: areas/pen/ has no rooms/ folder yet
  await ed.grow(f, 'south', 'paddock');
  assert.deepEqual(json('areas/pen.json').rooms.f.exits.south, { to: 'paddock' });
  assert.deepEqual(json('areas/pen/rooms/paddock.json').exits, { north: { to: 'f' } });
  assert.equal(json('areas/pen/npcs/ram.json').room, 'f');
  assert.ok(!existsSync(join(src, 'rooms/f.json')));
});

test("New counts only the kind's own file as made, not a capability merge into cartridge.json", async () => {
  // Breaks: create() taking any written file (`files.length`) as made, when the starter reran on a kept key.
  type Wrote = (name: string) => string[];
  const post = (files: Wrote) => async (_: string, sent: { name: string }) => ({
    ok: true,
    told: { files: files(sent.name) },
  });
  const made = (files: Wrote, kind = 'skills', named?: string) =>
    create({ post: post(files) } as unknown as Io, kind, [], [], named);
  await assert.rejects(
    made(() => ['cartridge.json']),
    /already exists/,
  );
  assert.match(await made((n) => ['cartridge.json', `skills/${n}.json`]), /^skill_\d+$/);
  assert.equal(await made(() => ['outline.json'], 'outline'), 'outline'); // a root file has no folder
  // Breaks (loka-hcnlh.136): a cutscene's room not sent as /new's `from`, or a from sent with none.
  const sent: object[] = [];
  const io = {
    post: async (_: string, b: object) => (
      sent.push(b),
      { ok: true, told: { files: ['scenes/c.json'] } }
    ),
  };
  await create(io as unknown as Io, 'cutscene', [], [], '', 'hall');
  await create(io as unknown as Io, 'cutscene', [], []);
  assert.deepEqual(
    sent.map((b: any) => b.from),
    ['hall', undefined],
  );
  // Breaks: matching `<name>.json`, when a single-file kind's starter writes resources.json; a pool, whose key is the
  // only name it has, made with none (as `resource_1`) or under what was typed as it stands
  const pool = (named?: string) =>
    made(() => ['cartridge.json', 'resources.json'], 'resources', named);
  assert.deepEqual([await pool('Gold Crowns'), await pool()], ['gold_crowns', '']);
});

test("Add dialogue in a world without the capability writes the speaker into the dialogue's file", async () => {
  // Breaks: talk() taking `new`'s first file (cartridge.json, the capability just on), or no `on`.
  const at = (rel = '') => join(dir, 'talk', rel);
  const read = (rel: string) => JSON.parse(readFileSync(at(rel), 'utf8'));
  execFileSync('mix', ['loka.new', 'cartridge', at()], { cwd: REPO, stdio: 'ignore' });
  execFileSync('mix', ['loka.new', 'npcs', 'smith', at()], { cwd: REPO, stdio: 'ignore' });
  const cartridge = read('cartridge.json');
  delete cartridge.requires.capabilities.dialogue;
  writeFileSync(at('cartridge.json'), JSON.stringify(cartridge));
  const s = await open(at());
  const e = editor(s.io);
  const { file, on } = await e.talk('smith', 'dialogue_1');
  const [said, top] = [read(file), read('cartridge.json')];
  assert.deepEqual(
    [file, on, said.npc, said.roles, top.npc, top.roles, top.requires.capabilities.dialogue],
    [
      'dialogues/dialogue_1.json',
      true,
      'smith',
      { smith: { role: 'npc', npc: 'smith' } },
      undefined,
      undefined,
      1,
    ],
  );
  // Breaks: a new line that Talk could open, spoken by nobody of this world, not led to, or left behind by one Undo
  const [choice] = Object.keys(said.choices);
  const next = await e.line({ file, choice: choice!, link: 'then' }, 'dialogue_2');
  const { npc, roles, entry } = read(next);
  assert.deepEqual([npc, roles, entry], ['smith', said.roles, false]);
  assert.equal(read(file).choices[choice!].then, 'dialogue_2');
  // Breaks: the line after a failed test led to by the answer that passed
  await e.line({ file, choice: choice!, link: 'then_failed' }, 'dialogue_3');
  const { then, then_failed } = read(file).choices[choice!];
  assert.deepEqual([then, then_failed], ['dialogue_2', 'dialogue_3']);
  await e.undo();
  await e.undo().finally(s.close);
  assert.deepEqual([read(file), existsSync(at(next))], [said, false]);
});

test('undo puts every gesture back: the files are byte-identical to the start', async () => {
  // Breaks: an undo that skips a gesture's earlier writes, or a refused gesture left on the stack.
  while (ed.undoable()) await ed.undo();
  assert.deepEqual(Object.fromEntries(files().map((f) => [f, read(f)])), snapshot);
  await assert.rejects(ed.undo(), /no map edit to undo/);
});
