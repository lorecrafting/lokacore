// A thing made while the world does not compile: no /story lists it, and it still has its page and its place.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { test } from 'node:test';
import { KINDS, NAMED, api, blank, buttons, compiles, draw, files, known, label, makes, open, page, press, reload, settle, take, undo, words } from '../tests/blankworld.ts'; // prettier-ignore
const { things } = await import('../author/build/things.ts');
const { io, onSaved } = await import('../author/build/roomedit.tsx');
const { story } = await import('../author/build/room.tsx');

const world = await blank();
const sha256 = (text: string) => createHash('sha256').update(text).digest('hex');
const listed = () => things().some((t) => t.ref.endsWith(':item/item_1'));
const pressed = async (name: string) =>
  press(buttons(await draw('contents')).find((n) => label(n) === name)!);

// Breaks: New on a world that is refused opens a page that says "Not in the game now", and Project does
// not list the thing; or Undo leaves it listed with its file gone.
test('a thing made while the world is refused has its page until Undo takes it back', async () => {
  assert.equal(await open(world), '');
  known.said = [{ severity: 'error', message: 'x' }] as never;
  await pressed('＋ Add something');
  await pressed('New item');
  assert.equal(page.at, 'item:item_1');
  assert.ok(listed(), 'in Project');
  assert.doesNotMatch(words(await draw('item:item_1')), /Not in the game now/);
  const [, , made] = take().find(([route]) => route === '/new')!;
  await io.post('undo', { id: made.id });
  await settle();
  assert.ok(!listed(), 'taken back with its file');
});

// Breaks (loka-mgcff.32): what the page hears between a Hold's end and the compile it was held for still lists the old world:
// the page just made goes blank, and the cursor with it. Or a thing deleted before any compile stays in Project,
// or is not back in it once that Delete is undone.
test('a new thing keeps its page till a compile lists it, and goes with its Delete', async () => {
  assert.equal(await open(world), '');
  await pressed('＋ Add something');
  await pressed('New item');
  const [, , made] = take().find(([route]) => route === '/new')!;
  const [at] = made.files;
  const key = at.slice('items/'.length, -'.json'.length);
  const stands = () => things().some((t) => t.key === key);
  const ops = [{ path: ['name'], value: { prose: 'a tin' } }];
  await io.post('change', { file: at, was: sha256(files().get(at)!), ops });
  assert.equal(take().at(-1)![1], 200, 'a write of its own is no end of it');
  await reload(); // the last compile, again
  assert.ok(stands(), 'in Project');
  await io.post('delete', { file: at, was: sha256(files().get(at)!), key });
  const [, status, { id }] = take().at(-1)!;
  assert.equal(status, 200);
  await reload();
  assert.ok(!stands(), 'deleted');
  await io.post('undo', { id });
  await settle();
  assert.ok(files().has(at) && stands(), 'put back');
});

// Breaks (the last look, 16, 39): what Project's New makes has no Undo chip, so its end is a Delete.
// Breaks (the last look, 04): the thing Undo takes back leaves its own empty page standing, or closes the page under it.
test('Undo of a new thing is offered, and closes its page to the page before', async () => {
  const chips: [number[], string][] = [];
  onSaved((...chip) => void chips.push(chip));
  await pressed('＋ Add something');
  await pressed('New rule');
  assert.equal(chips.at(-1)?.[1], 'New rule');
  const rule = page.at;
  assert.match(rule, /^def:reactions\//);
  const shut: string[] = [];
  Object.assign(known, {
    sheets: () => ['contents', 'def:cartridge.json', rule],
    close: (id: string) => shut.push(id),
  });
  await undo(io, [...chips.at(-1)![0]]);
  await settle();
  assert.deepEqual(shut, [rule]);
});

// Breaks: Undo of Move to area taken for the thing's end, its file being gone from where it went: its page closes.
test('Undo of Move to area leaves the page of what it moves', async () => {
  await io.post('new', { kind: 'areas', name: 'cove' });
  await io.post('new', { kind: 'items', name: 'cup' });
  const at = [...files().keys()].find((f) => f.endsWith('/cup.json'))!;
  await io.post('move', { file: at, was: sha256(files().get(at)!), area: 'cove' });
  const [, status, moved] = take().at(-1)!;
  assert.deepEqual([status, moved.file], [200, 'areas/cove/items/cup.json']);
  assert.equal(await compiles(), '');
  await reload();
  const shut: string[] = [];
  const pages = ['item:cup', `def:${moved.file}`];
  Object.assign(known, { sheets: () => pages, close: (id: string) => shut.push(id) });
  await io.post('undo', { id: moved.id });
  const [, , back] = take().at(-1)!;
  await settle();
  assert.deepEqual([shut, files().has(at)], [[], true]);
  // then another thing's Undo, and that first Undo undone in turn from Recent changes: moved again
  pages.pop();
  await io.post('new', { kind: 'items', name: 'pan' });
  await io.post('undo', { id: take().at(-1)![2].id });
  await io.post('undo', { id: back.id });
  await settle();
  assert.deepEqual([shut, files().has(moved.file)], [[], true]);
});

// Breaks: a move back to where the thing was made taken for a place it was moved to: Undo of its New leaves its page.
test('Undo of New closes the page of a thing moved and moved back', async () => {
  await io.post('new', { kind: 'items', name: 'mug' });
  const [, , made] = take().at(-1)!;
  const [at] = made.files;
  const was = sha256(files().get(at)!);
  await io.post('move', { file: at, was, area: 'cove' });
  await io.post('move', { file: 'areas/cove/items/mug.json', was, area: null });
  const shut: string[] = [];
  Object.assign(known, { sheets: () => ['item:mug'], close: (id: string) => shut.push(id) });
  await io.post('undo', { id: made.id });
  await settle();
  assert.deepEqual([shut, files().has(at)], [['item:mug'], false]);
});

// Breaks: any answer but the file's own words taken for its end: an Undo as the author server stops (502), or fails (500),
// closes the page of a thing that stands.
test('an Undo that cannot learn whether a thing stands closes no page', async () => {
  await io.post('new', { kind: 'items', name: 'jug' });
  const [, , { id }] = take().at(-1)!;
  const shut: string[] = [];
  let [status, asked] = [502, 0];
  const down: typeof api = async (path, body) =>
    path.startsWith('/source') ? (asked++, [status, null]) : api(path, body);
  story(down as never, () => {}, () => {}, () => {}); // prettier-ignore
  Object.assign(known, { sheets: () => ['item:jug'], close: (of: string) => shut.push(of) });
  await io.post('undo', { id });
  await settle();
  status = 500;
  await io.post('undo', { id: take().at(-1)![2].id });
  await settle();
  assert.ok(asked >= 2, 'asked each time');
  assert.deepEqual(shut, []);
});

// Break (loka-utsro): the words kept for an Add on a thing outlive it, its New undone, and go into the next of its name; or go
// though it stands, moved back, the page read anew since or not (loka-5vqgw), or not heard of.
test('words for an Add go with a thing whose New is undone, and only then', async () => {
  const { unmade } = await import('../author/build/formwrite.ts');
  const { keepLast, moves, restored } = await import('../author/build/undos.ts');
  assert.equal(await open(world), '');
  await io.post('new', { kind: 'areas', name: 'cove' });
  await io.post('new', { kind: 'items', name: 'vat' });
  const [, , made] = take().at(-1)!;
  const [at] = made.files;
  const [its, other] = [`def:${at}`, 'def:rooms/start.json'].map((p) =>
    JSON.stringify([p, 'Add', null]),
  );
  for (const by of [its, other, JSON.stringify(['item:vat', 'Add', null])])
    unmade.set(by!, { typed: 'psi' });
  const undoes = async (id: number, left: number) => {
    await io.post('undo', { id });
    await settle();
    assert.equal(unmade.size, left);
  };
  await io.post('move', { file: at, was: sha256(files().get(at)!), area: 'cove' });
  const moved = take().at(-1)![2].id;
  keepLast({ ids: [moved], what: 'Undo' });
  moves.clear(); // a reload: what the chip's storage kept is all there is
  await restored(api as never);
  const mute: typeof api = async (path, body) => {
    const [status, told] = await api(path, body);
    return [status, path === '/undo' ? null : told]; // where it went back to is not heard
  };
  story(mute as never, () => {}, () => {}, () => {}); // prettier-ignore
  await undoes(moved, 3);
  assert.equal(await compiles(), '');
  await reload(); // the world lists it: it is no more a thing just made
  const down: typeof api = async (path, body) =>
    path.startsWith('/source') ? [502, null] : api(path, body);
  story(down as never, () => {}, () => {}, () => {}); // prettier-ignore
  await undoes(made.id, 3);
  await reload();
  await io.post('undo', { id: take().at(-1)![2].id }); // made again
  await undoes(take().at(-1)![2].id, 1);
  assert.deepEqual([...unmade.keys()], [other]);
  unmade.clear();
});

// Breaks (the last look, S2): the page of a kind New makes is known by another id than its file is looked for by (a fact's
// stands in facts.json, which may outlive it), so Undo leaves it open, saying "Not in the game now".
test('Undo of New closes the page it opened, whatever kind it made', async () => {
  assert.equal(await open(world), '');
  for (const kind of ['npcs', 'items', 'resources', 'facts'])
    // what a transport, a quest, a status are made of
    await io.post('new', { kind, name: 'other' });
  const peopled = files();
  const unmade: string[] = [];
  for (const kind of KINDS.filter(makes)) {
    // the pools' page is their whole file's: it goes with the first of them
    assert.equal(await open(kind.dir === 'resources' ? world : peopled), '');
    await pressed('＋ Add something');
    if (NAMED.includes(kind.dir)) {
      await pressed(`New ${kind.one}`); // its field comes with the first press
      (await draw('contents')).find((n) => n.key === `name ${kind.dir}`).props.onChangeText('zork');
    }
    const button = buttons(await draw('contents')).find((n) => label(n) === `New ${kind.one}`);
    if (!button) {
      unmade.push(kind.dir);
      continue;
    }
    take();
    page.at = '';
    await press(button);
    const ids = take().map(([, status, told]) => (assert.equal(status, 200, kind.dir), told.id));
    const [at, shut] = [page.at, [] as string[]];
    assert.ok(at, kind.dir);
    Object.assign(known, { sheets: () => [at], close: (id: string) => shut.push(id) });
    await undo(io, ids);
    await settle();
    assert.deepEqual(shut, [at], kind.dir);
  }
  assert.deepEqual(unmade, ['outline', 'layout']); // a world has one of each; Project does not offer a second
});
