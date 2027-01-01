// What Build holds back in a list whose rows come and go meanwhile (held.ts; docs/system/build/README.md).
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { change } from '../../../kernel/ts/play/edit_model.ts';
import type { Ops, Step } from './build/formwrite.ts';
import '../book/__tests__/combat-book.test.ts'; // reads .tsx
const { gone } = await import('./build/ahead.ts');
const { drafts, holding, opened } = await import('./build/formwrite.ts');
const { overlaid, settle, waits, full, whole } = await import('./build/held.ts');

const row = { type: 'object', required: ['to'], properties: { to: {}, by: {}, tags: { type: 'array', items: { type: 'string' }, minItems: 1 }, both: { type: 'array', minItems: 2 } } }; // prettier-ignore
const FILE = 'a/b.json';
const ROOT = { type: 'object', properties: { rows: { type: 'array', items: row } } };
let disk: { rows: object[] };
/** The file as it is after a write, an Undo or an edit made elsewhere. */
const now = (rows: object[]) => settle(FILE, (disk = { rows: structuredClone(rows) }));
const write = (path: Step[], value: unknown) => sent([{ path, value }]);
const remove = (...path: Step[]) => sent([{ path, delete: true }]);
/** Writes `o` as Build does: what goes to the disk, or undefined when it is held. */
function sent(o: Ops) {
  const ops = whole(FILE, disk, ROOT, {}, o);
  const next = structuredClone(disk);
  if (ops) (change(next, ops as never), now(next.rows));
  return ops?.map((x) => x.path.join('.'));
}
const seen = () => (overlaid(FILE, { doc: disk }).doc as typeof disk).rows;
const [x, y, z] = [{ to: 'x' }, { to: 'y' }, { to: 'z' }];
beforeEach(() => {
  holding.length = 0;
  (drafts.clear(), opened.clear());
  now([x, y]);
});

// Breaks: a new row still short of something written over a row that stands, or written before it is whole.
test('a new row is written at the end of its list once it is whole, and not before', () => {
  assert.equal(write(['rows', 2], { by: 'first' }), undefined);
  assert.equal(write(['rows', 2, 'by'], 'one'), undefined);
  assert.deepEqual(
    [seen(), disk.rows],
    [
      [x, y, { by: 'one' }],
      [x, y],
    ],
  );
  assert.deepEqual(write(['rows', 0, 'by'], 'me'), ['rows.0.by'], 'a write beside it goes alone');
  assert.deepEqual(write(['rows', 2, 'to'], 'z'), ['rows.2', 'rows.2.by', 'rows.2.to']);
  assert.deepEqual(disk.rows, [{ to: 'x', by: 'me' }, y, { by: 'one', to: 'z' }]);
});

// Breaks (B2): a row that was changed to one short of something written as one more at the end, the first left standing.
test('a change held in a row is written in that row', () => {
  assert.equal(write(['rows', 0], { by: 'new' }), undefined);
  write(['rows', 0, 'to'], 'w');
  assert.deepEqual(disk.rows, [{ by: 'new', to: 'w' }, y]);
});

// Breaks (B1, S3): the whole list written as the page draws it, or rows moved from under one held: the words typed next go
// into another row, or with their row away.
test('while a row is held its list keeps its places, and says why', () => {
  const NEW = 'Finish or remove the new row first.';
  write(['rows', 2], { by: 'new' });
  const drawn = seen();
  for (const act of [
    () => write(['rows'], [drawn[0], drawn[2], drawn[1]]),
    () => write(['rows'], [drawn[0], ...drawn]),
    () => remove('rows', 0),
    () => write(['rows', 3], z),
  ])
    assert.throws(act, { message: NEW });
  assert.deepEqual([seen(), disk.rows], [drawn, [x, y]]);
  assert.deepEqual(
    [waits(FILE, ['rows']), waits(FILE, ['rows'], 2), full(FILE, ['rows'])],
    [NEW, undefined, NEW],
  );
  assert.equal(remove('rows', 2), undefined);
  assert.deepEqual([seen(), waits(FILE, ['rows'])], [[x, y], undefined]);
  write(['rows', 1, 'tags'], []);
  assert.equal(waits(FILE, ['rows'], 0), NEW.replace('new', 'changed'));
  assert.equal(full(FILE, ['rows']), undefined, 'one more may still come');
  assert.deepEqual(
    remove('rows', 1),
    ['rows.1'],
    'the held one goes, as it stands on the disk too',
  );
  assert.deepEqual([seen(), holding], [[x], []]);
});

// Breaks (S3): an Undo or an edit made elsewhere leaves what is held at its old number, over another row; what was typed
// there and not taken stays behind.
test('a held change goes with its row when the rows move under it, a new one to the end', () => {
  write(['rows', 1, 'tags'], []);
  drafts.set(`${FILE}:["rows",1,"by"]`, 'typed');
  write(['rows', 0, 'tags'], []);
  opened.add(`tray ${FILE}:["rows",1] talk`);
  now([z, x, y]);
  assert.deepEqual([...opened], [`tray ${FILE}:["rows",2] talk`]);
  assert.deepEqual(seen(), [z, { to: 'x', tags: [] }, { to: 'y', tags: [] }]);
  assert.deepEqual([...drafts], [[`${FILE}:["rows",2,"by"]`, 'typed']]);
  remove('rows', 1, 'tags');
  now([z, x, { to: 'y', by: 'more' }]); // its own row written beside it
  assert.deepEqual(write(['rows', 2, 'tags', 0], 'a'), ['rows.2.tags', 'rows.2.tags.0']);
  assert.deepEqual(disk.rows, [z, x, { to: 'y', by: 'more', tags: ['a'] }]);
  write(['rows', 3], { by: 'new' });
  now([x]);
  write(['rows', 1, 'to'], 'w');
  assert.deepEqual(disk.rows, [x, { by: 'new', to: 'w' }]);
});

// Breaks (S3): what is held in a row that is gone, or that is one of two alike, written into another or dropped unsaid.
for (const [why, was, then] of [
  ['gone', [x, y], [x]],
  ['one of two alike', [x, y], [y, x, y]],
  ['in a list that is gone', [x, y], undefined],
] as const)
  test(`what is held in a row ${why} is written nowhere, and kept`, () => {
    now([...was]);
    write(['rows', 1, 'tags'], []);
    drafts.set(`${FILE}:["rows",1,"by"]`, 'typed');
    settle(FILE, (disk = structuredClone(then ? { rows: [...then] } : {}) as typeof disk));
    assert.deepEqual([seen(), waits(FILE, ['rows'])], [then, undefined]);
    assert.deepEqual(
      holding.map((h) => [h.lost, h.ops]),
      [[true, [{ path: ['rows', 1, 'tags'], value: [] }, { path: ['rows', 1, 'by'], value: 'typed' }]]], // prettier-ignore
    );
    assert.equal(drafts.size, 0);
  });

// Breaks: a read of a file shuts the pencil open in it, or leaves behind one open in a file that went to an area.
test('an open pencil stays open when its file is read, and goes with it to an area', () => {
  const open = (file: string) => [`tray ${file}:["rows",0] talk`, `${file} adds`];
  opened.add(open(FILE)[0]!).add(open(FILE)[1]!);
  for (const file of [FILE, `areas/x/${FILE}`]) {
    settle(file, disk);
    assert.deepEqual([...opened], open(file));
  }
});

// Breaks: what is held for a file that was deleted goes into another one made under its name.
test('what is held for a file deleted meanwhile stands again when the same file is back, and only then', () => {
  for (const [rows, lost] of [
    [[x, y], undefined],
    [[x, y, z], true],
  ] as const) {
    holding.length = 0;
    now([x, y]);
    write(['rows', 0, 'tags'], []);
    gone([FILE]);
    now([...rows]);
    assert.equal(holding[0]!.lost, lost);
  }
});

// Breaks: the last of a list that needs one taken out alone, so the file holds an empty list and is refused.
test('the last of a list that needs one goes with the list', () => {
  now([{ to: 'x', tags: ['a', 'b'] }]);
  assert.deepEqual(remove('rows', 0, 'tags', 0), ['rows.0.tags.0']);
  assert.deepEqual(remove('rows', 0, 'tags', 0), ['rows.0.tags']);
  assert.deepEqual(disk.rows, [x]);
});

// Breaks (B8): one taken out of a list that needs two takes the other with it, unsaid.
test('what is left in a list that needs two does not go with the one taken out', () => {
  now([{ to: 'x', both: ['a', 'b', 'c'] }]);
  assert.deepEqual(remove('rows', 0, 'both', 0), ['rows.0.both.0']);
  for (const n of [0, 1])
    assert.throws(() => remove('rows', 0, 'both', n), /^Error: At least 2 are needed here\.$/);
  assert.deepEqual(disk.rows, [{ to: 'x', both: ['b', 'c'] }]);
});

// Breaks: two rows begun in a list the file does not have yet are one, and go together.
test('of two rows begun in a new list, one goes and the other stays', () => {
  settle(FILE, (disk = {} as typeof disk));
  write(['rows', 0], { by: 'one' });
  write(['rows', 1], { by: 'two' });
  remove('rows', 0);
  assert.deepEqual(seen(), [{ by: 'two' }]);
  write(['rows', 0, 'to'], 'z');
  assert.deepEqual(disk.rows, [{ by: 'two', to: 'z' }]);
});
