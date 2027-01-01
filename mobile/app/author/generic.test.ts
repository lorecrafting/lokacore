// size: allow 750, one mocked /story and /change harness serves the registry rows (treatment:reverie too) and the Rules block cases
// The generic sheet (author/build/generic.tsx, form.tsx; design §7, slice 2.3): every registry row whose book verb is
// `generic` (kernel/ts/play/registry.json, held by bin/editor_gate.exs) is added, edited or removed by the sheet, each a `/change` op at the row's own path.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts'; // also registers the .tsx loader

const { story } = await import('./build/room.tsx');
const { sheets } = await import('./build/sheet.tsx');
await import('./build/Build.tsx'); // the app's registration of the def: sheet
const { LABEL, WORDS } = await import('./build/form.tsx');
const { BUSY, holding, opened: shut, send } = await import('./build/formwrite.ts');
const HOURS = (await import('./build/schedule.tsx')).WORDS;
const COMBAT = (await import('./build/combat.tsx')).WORDS;
const { refused, run } = await import('./build/roomedit.tsx');
const { partOf, show } = await import('./build/settings.tsx');

const root = new URL('../../../', import.meta.url);
const read = (rel: string) => JSON.parse(readFileSync(new URL(rel, root), 'utf8'));
const defs = read('schemas/source/defs.schema.json').$defs;
const ROOTS = ['cartridge', 'facts', 'text', 'resources', 'attributes', 'layout']; // kernel/ts/play/guard.ts ROOTS: one file each
const settle = () => new Promise((r) => setTimeout(r));
const MOVES = { resources: { mv: { regen: { by_position: { standing: 1 } } } } }; // what a drink restores
const files = new Map<string, unknown>([['resources.json', MOVES]]);
const every = Object.fromEntries(
  (read('protocol/capability_registry.json') as { key: string; version: number }[]).map((c) => [
    c.key,
    c.version,
  ]),
);
const CART = {
  requires: { capabilities: every },
  world: { combat: { narration: { block: 'x' } }, trails: {} }, // trails: a population's trail and hunts; block: items.block_chance
  calendar: { hours_per_day: 20 }, // schedule.tsx's hours stop below it, not at the default 24
}; // every gate open: rows sit in Add…'s Mechanics
files.set('cartridge.json', CART);
afterEach(() => files.set('cartridge.json', CART)); // `narrow` leaves its own
let hash = 'S'; // every file's sha256 now
const stale = new Set<string>(); // files changed on disk since the sheet read them
const asked: string[] = []; // each GET /fights
let fights: object = { why: 'none yet' }; // what it answers
let held: (() => void)[] | undefined; // when set, each /fights waits here to answer
const posts: { file: string; ops: { path: unknown[]; value?: unknown; delete?: true }[] }[] = [];
// what a picker can name
const HERE = ['npc/a', 'npc/b'];
const K = 'room item quest area population structure transport fact action barrier service status';
for (const k of K.split(' ')) HERE.push(`${k}/7`, `${k}/8`);
const NODES = HERE.map((at) => ({ ref: `w@1:${at}`, kind: at.slice(0, -2), key: at.slice(-1) }));
const AREAS = ['7', '8'].map((k) => ({ key: k, area: k, exits: [] })); // a room in each
/** The builder api: each file's source and its kind's `/schema/<dir>` as write.ts answers it. */
async function api(path: string, sent?: any): Promise<[number, any]> {
  if (sent)
    return sent.was === (files.has(sent.file) ? hash : null) && !stale.has(sent.file)
      ? (posts.push(sent), [200, { id: 1 }])
      : [409, { bytes: '{}', sha256: hash }]; // write.ts's stale answer: the file changed since read
  if (path.startsWith('/fights')) {
    asked.push(path);
    if (held) await new Promise<void>((r) => held!.push(r));
    return [200, { hash, fights }];
  }
  if (path.startsWith('/users?file=')) return [200, [{ by: 'w@1:npc/n', kind: 'npc' }]];
  const graph = { nodes: NODES, edges: [] };
  if (path === '/story') return [200, { map: AREAS, graph, files: {} }];
  if (path === '/templates') return [200, []];
  const dir = /^\/schema\/(\w+)$/.exec(path)?.[1];
  if (dir === 'outline') return [404, null]; // write.ts serves no /schema/outline (guard.ts DIRS)
  if (dir) {
    const stub = read(`schemas/source/${dir}.schema.json`);
    return [200, { ...stub, $ref: stub.$ref.replace(/^defs\.schema\.json/, ''), $defs: defs }];
  }
  const file = decodeURIComponent(path.split('file=')[1]);
  const kind = file.split(/[/.]/)[0];
  return files.has(file)
    ? [200, { bytes: JSON.stringify(files.get(file)), sha256: hash, kind }]
    : [404, null];
}
const load = () =>
  story(
    api,
    () => {},
    () => {},
    () => {},
  );
load();
await settle();

let n = 0;
/** `doc` opened as a fresh file of `kind`, each row of it open: its sheet's nodes, redrawn on each call. */
async function opened(kind: string, doc: unknown) {
  const file = ROOTS.includes(kind) ? `${kind}.json` : `${kind}/f${n++}.json`;
  files.set(file, doc);
  if (ROOTS.includes(kind)) (load(), await settle()); // a new /story: the sheet reads the file again
  sheets.def.body(file);
  (await settle(), await settle());
  const shown = () => nodes(sheets.def.body(file));
  const press = async (key: string) => {
    const b = shown().find(
      (x) => x.props?.accessibilityRole === 'button' && String(x.key).startsWith(key),
    );
    if (!b) return false;
    b.props.onPress();
    await settle();
    return true;
  };
  for (const k of [`${file} rest`, `${file} adds`]) if (kind === 'cartridge') shut.add(k); // the settings' foot
  if (kind !== 'cartridge') await press('rest'); // a cutscene's
  await press(`fold ${file}:["+advanced"]`); // its engine fields
  const shutRow = (x: any) => /^fold [^:]+:\["\w+"\]$/.test(x.key) && !x.props['aria-expanded'];
  for (const x of shown().filter(shutRow)) (x.props.onPress(), await settle());
  /** Opens the field at `path`, if no case before did (a root file's stay open). */
  const unfold = async (path: unknown[]) => {
    const key = `fold ${file}:${JSON.stringify(path)}`;
    if (!shown().find((x) => x.key === key)?.props['aria-expanded']) await press(key);
  };
  return { file, shown, press, unfold };
}

/** Presses the value or the words at `path` of a page of sentences, whose box stands open alone: its stop, then the field. */
function turn(s: { file: string }, ...path: string[]) {
  for (const k of [...shut]) if (k.startsWith(`tray ${s.file}:`)) shut.delete(k);
  shut.add(`tray ${s.file}:${JSON.stringify(path)} talk`);
}
/** Opens the Add of `s`: a page of sentences has it at its end. */
const adding = async (s: { file: string; press: (key: string) => Promise<boolean> }) =>
  (await s.press(`add ${s.file}:["+"]`)) || shut.add(`${s.file} adds`);

const VARIANTS = [{}, { command: 'x' }, { abstract: true }, { extends: 'x' }]; // definitionOf's branches
// allowed.ts NEEDS: a field Add…'s Mechanics greys until the field it depends on is there
const FIRST: Record<string, object | object[]> = {
  liquids: { resource: 'hp' },
  skills: { prerequisite: 'x', growth: [1] },
  npcs: { hp: 10, room: 'r' }, // attack; Add hour sends the NPC to its room
  // prettier-ignore
  items: [{ slot: 'wield' }, { slot: 'wield', affects: {} }, { slot: 'off_hand' }, { container: true }], // weapon; intended_level, block_chance, capacity (allowed.ts NEEDS)
  populations: [{ day_target: 1 }, { member_role: 'prey' }], // floor; sight
  scenes: { control: 'modal' }, // a picked shape: its fields' Add… offers abstract
  // prettier-ignore
  quests: [{ objective: { evidence: 'expedition' } }, { objective: { evidence: 'patrol' } }, { exchange: {} }],
};
const SHAPED: Record<string, string[]> = { version: ['1.4.0', '1.4.1'], room_line: ['[7]', '[8]'] }; // a room line links itself (generic.tsx gate)
for (const f of ['id', 'keyword', 'sound', 'action', 'detail']) SHAPED[f] = ['a', 'b']; // `7` does not fit them (numbers.ts)
const button = (s: { shown: () => any[] }, w: string) =>
  s.shown().find((x) => x.props?.accessibilityRole === 'button' && words(x) === w);
/** What the gestures since the last call wrote, with what Build holds until its thing is whole (held.ts). */
const sent = () => [...posts.splice(0), ...holding.splice(0)].flatMap((p) => p.ops);
const TURNED = /^requires$|^roles$|[.]/; // the module a write turns on, a speaker's place in the cast, a root file's words
/** The nodes inside the block at `path`. */
const within = (s: { file: string; shown: () => any[] }, path: unknown[]) =>
  nodes(s.shown().find((x) => x.key === `${s.file}:${JSON.stringify(path)}`)?.props.children);
/** `t` typed into the block at `path`'s input, then the input left: the ops it sends. */
async function typeIn(s: { file: string; shown: () => any[] }, path: unknown[], t: string) {
  const input = within(s, path).find((x) => x.props?.onBlur);
  input.props.onChangeText(t);
  input.props.onBlur();
  await settle();
  return sent();
}

/** The writes one gesture on field `f` of `doc` sends, the field found as `op` needs it. */
async function gesture(kind: string, f: string, op: string, doc: Record<string, unknown>) {
  if (kind === 'cartridge') show(partOf([f])); // one part of the settings stands open
  const s = await opened(kind, doc);
  for (const k of ['["pages"]', `["${f}"]`]) shut.add(`tray ${s.file}:${k} talk`); // a page's shut parts
  for (const p of ['is', 'often', 'rules']) shut.add(`tray ${s.file}:["${p}","","${f}"] talk`);
  if (kind === 'cartridge') turn(s, 'Beginning', '', f); // the one a sentence says whole: its value's box
  sent();
  if (op === 'delete') {
    if (await s.press(`remove ${s.file}:${JSON.stringify([f])}`)) return sent();
    const entry = (await edit(s, [f]), sent()).find((o) => o.path.length === 2); // a required map: one entry
    if (!entry) return [];
    const t = await opened(kind, { ...doc, [f]: { [entry.path[1]]: entry.value } });
    await edit(t, entry.path, () => {}); // its Remove is in it
    sent();
    return (await t.press(`remove ${t.file}:${JSON.stringify(entry.path)}`), sent());
  }
  if (op === 'create') {
    button(s, WORDS.add)?.props.onPress();
    await settle();
    // the Add… Settings or Mechanics entry for f, not a union branch titled f (an objective's `patrol`)
    const offer = () =>
      s
        .shown()
        .find(
          (x) =>
            x.props?.onPress &&
            [`add ${f} `, `mechanic ${f} `].some((k) => String(x.key).startsWith(k)),
        );
    if (!offer()) await adding(s); // the first Add… was a nested one: the root's opens it
    const b = offer();
    // a field only a union branch requires (a scene's name): picking that branch writes it
    // a rule's `when` needs no Add…: it stands there, Always
    if (!b) return (await edit(s, [f]), posts.length) ? sent() : switched(s, f);
    b.props.onPress();
    await settle();
    const got = sent();
    if (got.length) return got;
  }
  const got = (await edit(s, [f]), sent());
  const other = got.length ? got : await switched(s, f); // a branch's tag (a scene's control): its picker writes it
  if (other.length || op !== 'edit') return other;
  await s.press(`add ${s.file}:${JSON.stringify([f, '+'])}`); // every shape as it stands (a goal): a part of it
  const part = s.shown().find((x) => /^add \w+ .*"\+"\]$/.test(String(x.key)));
  part?.props.onPress();
  return (await settle(), sent());
}

/** The branch picks in turn, until one writes `f`: those writes of `f`. */
async function switched(s: { press: (key: string) => Promise<boolean> }, f: string) {
  for (let j = 0; await s.press(`branch ${j}`); j++) {
    const mine = sent().filter((o) => o.path[0] === f);
    if (mine.length) return mine;
  }
  return [];
}

/** One edit inside the block at `path`: typed into its input, else a pick, an Add item or an Add… field. */
async function edit(s: { file: string; shown: () => any[] }, path: unknown[], then?: () => void) {
  const key = `${s.file}:${JSON.stringify(path)}`;
  const inside = () => within(s, path);
  const hit = (pred: (x: any) => boolean) =>
    inside().find((x) => x.props?.accessibilityRole === 'button' && pred(x));
  const press = async (x: any) => x && (x.props.onPress(), await settle(), true);
  const isShut = (x: any) => !x.props.accessibilityState?.expanded && !x.props['aria-expanded'];
  await press(hit((x) => String(x.key) === `fold ${key}` && isShut(x)));
  if (then) return then();
  // a sentence (sentence.tsx): its verb, or Add condition, opens the picker; another branch is the edit
  if (await press(hit((x) => /^say .* (\+\w+.*)?$|^say .*\+all"\] $/.test(String(x.key)))))
    return void (await press(
      hit((x) => String(x.key).startsWith('branch ') && !x.props.accessibilityState?.selected),
    ));
  const typed = inside().find((x) => x.props?.onBlur);
  const now = typed?.props.value ?? typed?.props.defaultValue;
  const t = (SHAPED[String(path[0])] ?? ['7', '8']).find((x) => x !== now)!; // a change (same words write nothing)
  if (await press(hit((x) => x.props.accessibilityState?.selected === false))) return; // a pick before typed words (a world file's currency)
  if (typed) return (typed.props.onChangeText(t), typed.props.onBlur(), await settle());
  const named = inside().find((x) => x.props?.accessibilityLabel === 'Key');
  if (named) named.props.onChangeText(hit((x) => String(x.key).endsWith(',"k"]')) ? 'm' : 'k'); // a new one beside it
  if (named && (await press(hit((x) => String(x.key).startsWith('entry '))))) return;
  if (await press(hit((x) => String(x.key).startsWith('item ')))) {
    if (!posts.length) await press(hit((x) => String(x.key).startsWith('branch '))); // a step is picked first
    return; // a list's Add <one>
  }
  if (await press(hit((x) => words(x) === HOURS.add))) return;
  if (!(await press(hit((x) => words(x) === WORDS.add)))) return;
  await press(hit((x) => String(x.key).startsWith('add ') && words(x) !== WORDS.add));
  if (!posts.length) await press(hit((x) => x.props.accessibilityState?.selected === false)); // drawn empty: pick its value
  const empty = !posts.length && inside().find((x) => x.props?.onBlur); // revealed empty: type a word
  if (empty) (empty.props.onChangeText('a'), empty.props.onBlur(), await settle()); // a riddle's answer: letters only
}

/** The root field's value after write `o`, which may be inside it: what a change of `p` starts from. */
const from = (p: string, o?: { path: unknown[]; value?: unknown }) =>
  /^(liquids.resource|services.currency)$/.test(p) ? 'hp' : o ? o.path.slice(1).reduceRight((v, k) => (typeof k === 'number' ? [v] : { [String(k)]: v }), o.value) : '7'; // prettier-ignore

const rows = Object.entries(read('kernel/ts/play/registry.json') as Record<string, any>).flatMap(
  ([p, r]) =>
    Object.keys(r.book ?? {})
      .filter((op) =>
        /^(generic|(generic|combat|schedule|rules|world|field)\.tsx)$/.test(r.book[op]),
      ) // the blocks claim a root field (generic.tsx)
      .map((op) => [p, op])
      .filter(([p]) => p !== 'cartridge.world'), // a part of the settings for each of its fields: settings.test.ts
);
assert.ok(rows.length > 0);
// Breaks: a name kept under a text key in an area's one file shown as the key, so new words are written over it; or a box
// for it while text.json is unread, whose words would be. First here: no case has read text.json yet.
test("a thing in an area's one file keeps its text key; its words are written under it", async () => {
  const s = await opened('areas', { statuses: { fed: { name: 'k.fed', kind: 'buff' } } });
  const at = ['statuses', 'fed', 'name'];
  const box = () => within(s, at).find((x) => x.props?.onBlur);
  if (!box()) await s.press(`fold ${s.file}:${JSON.stringify(['statuses', 'fed'])}`);
  assert.deepEqual([!!box(), within(s, at).map(words).includes('k.fed')], [false, true], 'unread');
  files.set('text.json', { 'k.fed': 'Well fed' });
  (load(), await settle(), s.shown(), await settle(), s.shown(), await settle());
  assert.equal(box()?.props.defaultValue, 'Well fed');
  assert.deepEqual(await typeIn(s, at, 'Full'), [{ path: ['k.fed'], value: 'Full' }]);
  files.delete('text.json');
});

for (const [p, op] of rows) {
  const [kind, f] = p.split('.');
  test(`${p}.book.${op}`, async () => {
    let ops: any[] = [];
    if (!f) return assert.deepEqual(await catalog(kind, op), [kind === 'text' ? 'k' : '?']); // a root map: its typed key
    for (const v of ROOTS.includes(kind) ? [{}] : [...VARIANTS, ...[FIRST[kind] ?? {}].flat()]) {
      const mine = (o: any) => f === o.path[0] || !TURNED.test(String(o.path[0]));
      const its = async (g: string, d: object) => (await gesture(kind, f, g, d)).filter(mine);
      ops = await its('create', { ...v });
      if (op !== 'create') ops = await its(op, { ...v, [f]: from(p, ops[0]) });
      if (ops.length) break;
    }
    assert.deepEqual([...new Set(ops.map((o) => o.path[0]))], [f]);
    if (op === 'delete') assert.equal(ops[0].delete, true);
    if (kind === 'cartridge') (files.set('cartridge.json', CART), load(), await settle()); // the later rows' capabilities
  });
}

// Breaks: a modal scene's Add offering no treatment, or adding it with a value other than its one enum.
test('treatment:reverie: Add on a modal scene writes treatment reverie', async () => {
  const ops = await gesture('scenes', 'treatment', 'create', { control: 'modal' });
  assert.deepEqual(
    ops.map((o) => [o.path, o.value]),
    [[['treatment'], 'reverie']],
  );
});

/** `op` on a root map's entry `k` (the text catalog): the paths it writes. */
async function catalog(kind: string, op: string) {
  const s = await opened(kind, op === 'create' ? {} : { k: 'a' });
  sent();
  if (op === 'edit') return (await typeIn(s, ['k'], 'b')).map((o) => o.path[0]);
  const key = () => s.shown().find((x) => x.props?.accessibilityLabel === WORDS.key);
  if (op === 'delete') await s.press(`remove ${s.file}:["k"]`);
  else (key().props.onChangeText('k'), await s.press('entry '));
  return sent().map((o) => o.path[0]);
}

// Breaks: a number written as text, or rewritten unchanged; an optional constant's On or Off, a
// list's Move up or Copy, a text's words, a text key or a definition key writing the wrong value
// or path; a boolean not shown as two picks; a field's name, label, Off or Remove words, a
// required constant's value, a list's folding or Move up on its first item shown wrongly; a
// union's picker marking the wrong branch; a map's Add over an existing key.
test('each gesture writes the exact value at the exact path', async () => {
  const s = await opened('statuses', {
    fear: true,
    tick_every: 5,
    allows: ['a', 'b', 'c'],
    duration: 'permanent',
    name: { prose: 'x' },
    resource: 'hp',
    narration: { applied: 'k.a' },
  });
  sent();
  turn(s, 'tick', '', 'tick_every');
  const tick = within(s, ['tick_every']);
  assert.ok(tick.some((x) => words(x).startsWith('Takes effect every'))); // its name
  assert.ok(tick.some((x) => x.props?.accessibilityLabel === 'Takes effect every')); // its input
  turn(s, 'expired', '', 'duration');
  assert.ok(within(s, ['duration']).some((x) => words(x) === 'Until cured')); // a required constant, said once
  assert.ok(!within(s, ['duration']).some((x) => words(x) === 'permanent'));
  turn(s, 'is', '', 'fear');
  assert.equal(words(button(s, WORDS.off)), WORDS.off);
  assert.equal(
    words(s.shown().find((x) => x.key === `remove ${s.file}:["resource"]`)),
    'Remove pool it changes',
  );
  turn(s, 'tick', '', 'tick_every');
  assert.deepEqual(await typeIn(s, ['tick_every'], '5'), []);
  assert.deepEqual(await typeIn(s, ['tick_every'], 'six'), []);
  assert.deepEqual(await typeIn(s, ['tick_every'], '6'), [{ path: ['tick_every'], value: 6 }]);
  turn(s, 'is', '', 'name');
  assert.deepEqual(await typeIn(s, ['name'], 'y'), [{ path: ['name'], value: { prose: 'y' } }]);
  // a reference names a pool or a resource of resources.json
  assert.deepEqual(await typeIn(s, ['resource'], 'mp'), []);
  assert.deepEqual(await typeIn(s, ['resource'], 'ma'), [{ path: ['resource'], value: 'ma' }]);
  files.set('resources.json', { resources: { gold: {} } });
  (load(), await settle(), s.shown(), await settle()); // the sheet reads it again
  assert.deepEqual(await typeIn(s, ['resource'], 'gold'), [{ path: ['resource'], value: 'gold' }]);
  // stands open; words kept under a text key are written there, the key left as it is
  turn(s, 'narration', 'applied');
  assert.deepEqual(await typeIn(s, ['narration', 'applied'], 'b'), [{ path: ['k.a'], value: 'b' }]);
  turn(s, 'is', '', 'fear');
  await s.press(`on ${s.file}:["fear"]`); // it stands: nothing written
  await s.press(`remove ${s.file}:["fear"]`);
  assert.deepEqual(sent(), [{ path: ['fear'], delete: true }]);
  turn(s, 'expired', '', 'duration');
  const selected = within(s, ['duration']).filter((x) => x.props?.accessibilityState?.selected);
  assert.deepEqual(
    selected.map((x) => String(x.key)),
    ['branch 1'],
  );
  const list = () => within(s, ['allows']);
  turn(s, 'is', '', 'allows'); // unfolded
  assert.deepEqual(
    list()
      .map((x) => String(x.key))
      .filter((k) => k.startsWith('up ')),
    ['up 1', 'up 2'],
  ); // every item but the first moves up
  for (const k of ['up 2', 'copy 0']) {
    list()
      .find((x) => x.key === k)
      .props.onPress();
    await settle();
    await settle();
  }
  assert.deepEqual(sent(), [
    { path: ['allows'], value: ['a', 'c', 'b'] },
    { path: ['allows'], value: ['a', 'a', 'b', 'c'] },
  ]);
  const d = await opened('dialogues', { entry: true }); // a boolean field: two picks
  within(d, ['entry'])
    .find((x) => x.key === 'false')
    .props.onPress();
  await settle();
  assert.deepEqual(sent(), [{ path: ['entry'], value: false }]);
  const f = await opened('facts', { facts: { lit: { type: 'boolean', initial: false } } });
  await edit(f, ['facts'], () => {}); // unfolded
  sent();
  for (const k of ['lit', 'new']) {
    within(f, ['facts'])
      .find((x) => x.props?.accessibilityLabel === 'Key')
      .props.onChangeText(k);
    within(f, ['facts'])
      .find((x) => String(x.key).startsWith('entry '))
      .props.onPress();
    await settle();
  }
  assert.deepEqual(
    sent().map((o) => o.path),
    [['facts', 'new']],
  );
});

// Breaks: a fact's owner drawn with what the engine refuses, or what the file has left out when it is one of those; or how
// a conversation opens drawn as a plain yes or no.
test('a choice is drawn in plain words: what the engine takes, and what the file has', async () => {
  const facts = { lit: { scopes: ['realm'] }, dim: { scopes: ['player'] } };
  const f = await opened('facts', { facts });
  for (const p of [[], ['lit'], ['dim'], ['lit', 'scopes'], ['dim', 'scopes']])
    await f.unfold(['facts', ...p]);
  const picks = (s: { file: string; shown: () => any[] }, path: unknown[]) =>
    within(s, path)
      .filter((x) => x.props?.accessibilityState?.selected !== undefined)
      .map((x) => `${words(x)}${x.props.accessibilityState.selected ? ' ✓' : ''}`);
  const owner = (k: string) => picks(f, ['facts', k, 'scopes', 0]);
  assert.deepEqual(owner('dim'), ['each player ✓', 'the whole world']);
  assert.deepEqual(owner('lit'), ['each player', 'the whole world', 'realm ✓']);
  const d = await opened('dialogues', { entry: true });
  assert.deepEqual(picks(d, ['entry']), ['before any other ✓', 'only from another conversation']);
});

// Breaks: a refused write (write.ts's 409: its file changed behind the sheet) silent once read.
test('a write refused after the file is read shows in the sheet', async () => {
  const s = await opened('statuses', { tick_every: 5 });
  turn(s, 'tick', '', 'tick_every');
  hash = 'T'; // the file changed on disk since the sheet read it
  assert.deepEqual(await typeIn(s, ['tick_every'], '6'), []);
  const alert = s.shown().find((x) => x.props?.accessibilityRole === 'alert');
  assert.equal(words(alert), 'a file changed since the map read it');
  hash = 'S';
});

// Breaks (loka-x1frg): a field left while another gesture (the strip's Undo, Build.tsx) writes is
// dropped with nothing said and its typed words (or a map's typed key) forgotten, so leaving it
// again (or a second Add) writes nothing; a double-tap told something; or a write sent under the
// hash the Undo replaced before the sheet reads the file again.
test('a field left while an Undo writes says it was not written; leaving it again writes it', async (ctx) => {
  const s = await opened('statuses', { tick_every: 5 });
  turn(s, 'tick', '', 'tick_every');
  let release = () => {};
  ctx.after(() => release()); // a failed assert leaves no gesture held for the next test
  void run(() => new Promise<void>((r) => (release = r))); // an Undo still putting back
  const alert = () => words(s.shown().find((x) => x.props?.accessibilityRole === 'alert'));
  const before = alert();
  const at = { file: 'statuses.json', was: 'S', defs: {}, seen: [] };
  assert.equal(await send(at, [{ path: ['x'], value: 1 }]), false, 'a press ran mid-gesture');
  assert.equal(alert(), before, 'a double-tap was told something');
  assert.deepEqual(await typeIn(s, ['tick_every'], '6'), [], 'a write went out mid-gesture');
  assert.match(alert(), /Not written/, 'the dropped write said nothing');
  hash = 'U'; // the Undo rewrote the file
  release();
  await settle(); // the Undo's new /story; the sheet still holds the old hash
  const blur = () =>
    within(s, ['tick_every'])
      .find((x) => x.props?.onBlur)
      .props.onBlur();
  const field = within(s, ['tick_every']).find((x) => x.props?.onBlur);
  assert.equal(field.props.defaultValue, '6 seconds', 'drawn again, the kept draft was hidden');
  blur();
  await settle();
  assert.deepEqual(sent(), [], 'a stale write went out');
  s.shown(); // the sheet reads the file again under the new /story
  await settle();
  blur();
  await settle();
  assert.deepEqual(sent(), [{ path: ['tick_every'], value: 6 }], 'the typed words were forgotten');
  hash = 'S';
  const t = await opened('text', {}); // a map's typed key, pressed Add mid-gesture, the same
  void run(() => new Promise<void>((r) => (release = r)));
  t.shown()
    .find((x) => x.props?.accessibilityLabel === WORDS.key)
    .props.onChangeText('k');
  await t.press('entry ');
  assert.match(alert(), /Not written/, 'the dropped Add said nothing');
  release();
  await settle();
  assert.deepEqual(sent(), [], 'an Add went out mid-gesture');
  await t.press('entry ');
  assert.deepEqual(
    sent().map((o) => o.path),
    [['k']],
    'the typed key was forgotten',
  );
});

/** `doc` of `kind` opened under a cartridge whose capabilities are only speech, Add… open. */
async function narrow(kind: string, doc: object) {
  files.set('cartridge.json', { requires: { capabilities: { speech: 1 } }, world: {} });
  (load(), await settle()); // a new /story reads cartridge.json again
  const s = await opened(kind, doc);
  await adding(s);
  return (sent(), s);
}

// Breaks: a refused row pressable with no turn-on, showing no reason, or listed above a live one; the
// turn-on missing the capability write, writing it after the field, at the wrong path or version, or into
// the sheet's file; a field with no least value revealed only in memory, so web's reload drops it (a second
// press); Remove on such a field writing a delete of nothing and leaving it revealed.
test('a greyed mechanic turns its capability on in cartridge.json, then adds the field', async (t) => {
  const s = await narrow('actions', {});
  const row = s.shown().find((x) => String(x.key).startsWith('mechanic policy '));
  assert.ok(words(row).includes('needs conditions in this game. Turn on'));
  const g = s.shown().flatMap((x) => (/^mechanic /.test(x.key) ? [/needs/.test(words(x))] : []));
  assert.deepEqual([g.includes(false), g], [true, [...g].sort()]); // live rows, then greyed
  await s.press('mechanic policy ');
  assert.deepEqual(
    posts.splice(0).map((p) => [p.file, p.ops.map((o) => o.path)]),
    [
      ['cartridge.json', [['requires', 'capabilities', 'policy']]],
      [s.file, [['policy']]],
    ],
  );
  const l = await narrow('items', {}); // capacity needs container first: no write turns it on
  const a = l.shown().find((x) => x.props?.accessibilityRole && /^mechanic capacity /.test(x.key));
  assert.deepEqual([a.props.disabled, a.props.accessibilityState.disabled], [true, true]);
  assert.ok(words(a).includes('needs Holds items'));
  // slot has no least value: revealed empty once equipment is on, and kept where web's reload
  // after the cartridge.json write (App.tsx) finds it: the page's sessionStorage
  const kept = new Map<string, string>();
  Object.assign(globalThis, {
    sessionStorage: { getItem: (k: string) => kept.get(k) ?? null, setItem: kept.set.bind(kept) },
  });
  t.after(() => delete (globalThis as { sessionStorage?: unknown }).sessionStorage);
  const i = await narrow('items', {});
  (await i.press('mechanic slot '), await settle());
  assert.deepEqual(
    posts.splice(0).map((p) => p.file),
    ['cartridge.json'],
  );
  assert.ok(i.shown().some((x) => String(x.key).includes('"slot"')));
  const slot = `${i.file}:${JSON.stringify(['slot'])}`;
  assert.ok(JSON.parse(kept.get('loka-build-revealed')!).includes(slot)); // a reload keeps this
  assert.ok(await i.press(`remove ${slot}`));
  assert.deepEqual(posts.splice(0), []);
  assert.ok(!i.shown().some((x) => String(x.key).includes('"slot"')));
});

// Breaks: Add…'s Settings listing a mechanic field too; a Mechanics group drawn with no mechanic to add, or
// from a stale or missing cartridge's menu.
test('Add… lists a mechanic only under Mechanics; no mechanic to add, or an unread cartridge.json, draws no Mechanics', async () => {
  const has = (s: { shown: () => any[] }, re: RegExp) =>
    s.shown().some((x) => re.test(String(x.key)));
  const s = await opened('items', {});
  await s.press(`add ${s.file}:["+"]`);
  assert.ok(has(s, /^mechanic slot /) && !has(s, /^add slot /));
  const x = await opened('text', {}); // text has no mechanic to add
  await x.press(`add ${x.file}:["+"]`);
  assert.ok(!has(x, /^(mechanic|Mechanics) /));
  files.delete('cartridge.json');
  (load(), await settle());
  const t = await opened('items', {});
  await t.press(`add ${t.file}:["+"]`);
  assert.ok(!has(t, /^(mechanic|Mechanics) /));
  (files.set('cartridge.json', CART), load(), await settle());
});

// Breaks: the field written when the cartridge.json write is refused (two gestures, not one), or the
// refusal silent; a refused field with no least value left revealed as if added.
test('a turn-on refused as stale writes nothing and shows the refusal', async () => {
  const s = await narrow('actions', {});
  stale.add('cartridge.json');
  await s.press('mechanic policy ');
  assert.deepEqual(posts.splice(0), []);
  assert.ok(s.shown().some((x) => x.props?.accessibilityRole === 'alert'));
  const i = await narrow('items', {});
  (await i.press('mechanic slot '), await settle());
  stale.clear();
  assert.ok(!i.shown().some((x) => String(x.key).includes('"slot"')));
});

// Breaks: an attack asking with ?wield or a weapon without it, or its key not the file's name; an
// NPC shown another's rows or a weapon only one target's; hp with Simulate fights; rows kept after a
// write's new /story (stale numbers beside the new values).
test('Combat: Simulate fights asks GET /fights and shows the rows it answers, until the next /story', async () => {
  const at = (key: string, wins: number) => ({
    target: `c:npc/${key}`,
    rating: { first_win_level: null, first_win_build: null },
    cells: [{ level: 1, build: 'none', n: 4, wins, deaths: 4 - wins, fleds: 0, timeouts: 0 }],
  });
  const row = (pct: string, death: string) =>
    `level 1 · ${pct} · ${death} · 0.00% · 0 · no win · no win`;
  const texts = (s: { shown: () => any[] }) =>
    s
      .shown()
      .filter((x) => typeof x.props?.children === 'string')
      .map(words);
  const npc = await opened('npcs', { hp: 5, attack: { hit_chance: 50, damage: [1, 2] } });
  const key = npc.file.replace(/^npcs\/|\.json$/g, '');
  fights = { report: { seeds: 4, rounds: 9, targets: [at(key, 1)] } };
  assert.equal(
    (await opened('npcs', { hp: 5 })).shown().filter((x) => words(x) === 'Simulate fights').length,
    0,
  ); // hp alone
  asked.length = 0;
  assert.ok(await npc.press(`fights ${npc.file}`));
  await settle();
  assert.deepEqual(asked, [`/fights?target=${key}`]); // its own fights alone
  assert.ok(texts(npc).includes(row('25.00%', '75.00%')));
  const sword = await opened('items', {
    slot: 'wield',
    weapon: { skill: 's', attack: { hit_chance: 1, damage: [1, 1] } },
  });
  fights = { report: { seeds: 4, rounds: 9, targets: [at('other', 2), at(key, 1)] } };
  assert.ok(await sword.press(`fights ${sword.file}`));
  await settle();
  assert.deepEqual(asked.slice(1), [
    `/fights?wield=${sword.file.replace(/^items\/|\.json$/g, '')}`,
  ]);
  assert.ok(
    texts(sword).includes(row('25.00%', '75.00%')) &&
      texts(sword).includes(row('50.00%', '50.00%')),
  );
  (load(), await settle(), await settle());
  assert.ok(!texts(npc).includes(row('25.00%', '75.00%')));
  // An answer from before the /story changed never overwrites a later run still running.
  held = [];
  assert.ok(await npc.press(`fights ${npc.file}`));
  (load(), await settle(), await settle());
  assert.ok(await npc.press(`fights ${npc.file}`));
  (held[0](), await settle());
  assert.ok(texts(npc).includes(COMBAT.running));
  (held[1](), (held = undefined), await settle());
  assert.ok(texts(npc).includes(row('25.00%', '75.00%')));
  fights = { why: 'none yet' };
});

// Breaks: a refused hour written, or its refusal not shown; the cartridge's hours_per_day not
// reaching the block (24 assumed); a moved hour losing its room; Add hour offered with no room,
// or writing anything but the first free hour to the NPC's room; an hour's list adding by `Add 6` (F4.8).
test('Schedule: an hour moves within the day, a refusal writes nothing, Add hour needs a room', async () => {
  const s = await opened('npcs', { room: 'inn', daily_schedule: { 0: 'inn', 3: 'yard' } });
  sent();
  (await s.press(`fold ${s.file}:${JSON.stringify(['daily_schedule', '3', '#'])}`), await settle());
  const hour = (h: string) => s.shown().find((x) => x.props?.accessibilityLabel === HOURS.hour(h));
  const move = async (h: string, t: string) => (
    hour(h).props.onChangeText(t),
    hour(h).props.onBlur(),
    await settle()
  );
  assert.ok(s.shown().some((x) => words(x) === 'It depends')); // each hour drawn by the schedule's own shape
  await move('3', '21');
  assert.deepEqual(sent(), []);
  assert.ok(s.shown().some((x) => words(x) === 'an hour is below 20'));
  (hour('3').props.onBlur(), await settle()); // the field still shows 21: leaving it again refuses again
  assert.deepEqual(sent(), []);
  assert.ok(s.shown().some((x) => words(x) === 'an hour is below 20'));
  await move('3', '5');
  const five = { path: ['daily_schedule', '5'], value: 'yard' };
  assert.deepEqual(sent(), [{ path: ['daily_schedule', '3'], delete: true }, five]);
  assert.ok(button(s, HOURS.add)?.props.onPress);
  button(s, HOURS.add).props.onPress();
  await settle();
  assert.deepEqual(sent(), [{ path: ['daily_schedule', '1'], value: 'inn' }]);
  const lost = await opened('npcs', { daily_schedule: {} });
  assert.ok(lost.shown().some((x) => words(x) === HOURS.add && !x.props?.onPress));
  const cases = await opened('npcs', { room: 'inn', daily_schedule: { 6: [] } }); // Add case, not Add 6
  (await cases.press(`fold ${cases.file}:${JSON.stringify(['daily_schedule', '6', '#'])}`),
    await settle());
  assert.ok(cases.shown().some((x) => words(x) === WORDS.item('case')));
});

// Breaks (loka-x1frg review finding 3): an hour left during another gesture's write kept but unsaid, shown as if written.
test('Schedule: an hour left while another gesture writes says so; leaving it again writes it', async (t) => {
  const s = await opened('npcs', { room: 'inn', daily_schedule: { 0: 'inn', 3: 'yard' } });
  (await s.press(`fold ${s.file}:${JSON.stringify(['daily_schedule', '3', '#'])}`), await settle());
  const hour = () => s.shown().find((x) => x.props?.accessibilityLabel === HOURS.hour('3'));
  sent();
  let release = () => {};
  t.after(() => release());
  void run(() => new Promise<void>((r) => (release = r)));
  (hour().props.onChangeText('5'), hour().props.onBlur(), await settle());
  assert.deepEqual([sent(), refused()], [[], BUSY], 'written mid-gesture, or kept unsaid');
  (release(), await settle());
  assert.equal(hour().props.defaultValue, '5', 'drawn again, the kept hour was hidden');
  (hour().props.onBlur(), await settle());
  const five = { path: ['daily_schedule', '5'], value: 'yard' };
  assert.deepEqual(sent(), [{ path: ['daily_schedule', '3'], delete: true }, five]);
});

// Breaks: a check with no key (held, asking for one no page shows), or without its failure (or a second /change), or a
// removed one leaving failure behind (paired() not applied to the write).
test("adding an action's check writes its failure in the same /change; removing it drops both", async () => {
  const doc = { outcomes: { success: {} } };
  const s = await opened('actions', doc);
  await adding(s);
  sent();
  await s.press('mechanic check '); // revealed: a check has no least value
  await s.press('branch 0'); // luck
  assert.equal(posts.length, 1);
  const ops = sent();
  assert.deepEqual(
    ops.map((o) => o.path),
    [['check'], ['outcomes']],
  );
  assert.equal((ops[0].value as any).key, s.file.slice('actions/'.length, -'.json'.length)); // no page asks it
  assert.deepEqual(Object.keys(ops[1].value as any).sort(), ['failure', 'success']);
  const t = await opened('actions', { check: ops[0].value, outcomes: ops[1].value });
  turn(t, 'is', '', 'check');
  sent();
  assert.ok(await t.press(`remove ${t.file}:${JSON.stringify(['check'])}`));
  assert.equal(posts.length, 1);
  assert.deepEqual(sent(), [
    { path: ['check'], delete: true },
    { path: ['outcomes'], value: { success: {} } },
  ]);
});

// Breaks: a definition's sheet with no Delete or no count from the server's gate (/users), or a root file's (a bundle's too) with one.
test("a definition's sheet ends in Delete <key> with how many places use it", async () => {
  const s = await opened('npcs', {});
  const key = s.file.slice('npcs/'.length, -'.json'.length);
  s.shown(); // asks /users
  await settle();
  assert.ok(s.shown().some((x) => words(x) === `Delete ${key}used in 1 place`));
  const root = await opened('layout', {}); // write.ts refuses a root file's delete: it offers none
  assert.ok(!root.shown().some((x) => words(x).startsWith('Delete')));
  const bundle = await opened('areas', {}); // areas/<a>.json, a root file too (guard.ts rootFile)
  assert.ok(bundle.shown().length && !bundle.shown().some((x) => words(x).startsWith('Delete')));
});

// Breaks (loka-hcnlh.184.36): Undo naming a field by its schema key where the sheet labels it, one in an area's one file
// by the file's kind, a list's element by its place, or a key with no label read with its underscores; an hour removed
// named by where it no longer sends them (`From 6: …`), or a rule's part by its key, or a word inside it by its own.
test('a write is named for Undo as the sheet labels its field', async () => {
  const { fieldName } = await import('./build/formwrite.ts');
  const name = (path: (string | number)[], at = {}) =>
    fieldName({ kind: 'npcs', ...at } as never, path);
  assert.equal(name(['disposition', 'attacks_on_arrival']), 'Attacks when they walk in');
  assert.equal(name(['npcs', 'hen', 'shop'], { entry: 2 }), 'Shop');
  assert.equal(name(['shop', 'offers', 2]), name(['shop', 'offers']));
  assert.equal(name(['daily_schedule', '6']), 'From 6');
  const rule = (...path: (string | number)[]) => name(path, { kind: 'reactions' });
  const said = [rule('on'), rule('when', 'all', 0, 'fact'), rule('steps', 1, 'steps', 0, 'text')];
  assert.deepEqual(said, ['When', 'Only if', 'Then']);
  assert.equal(rule('cooldown'), 'Not again for');
  assert.equal(name(['no_such_field']), 'no such field');
  assert.equal(name([]), undefined);
});
