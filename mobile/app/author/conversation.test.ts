// The list of a person's conversations (author/build/conversation.tsx): what each line says of itself, and which stand
// open. What a conversation is, and their order, is script.ts's (kernel/ts/test/author_script.test.ts).
import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import { nodes, words } from '../book/__tests__/combat-book.test.ts';

Object.assign(globalThis, {
  localStorage: { getItem: () => null, setItem() {} },
  addEventListener() {},
});
const { known } = await import('./build/room.tsx');
const { give } = await import('./build/given.ts');
const { opened } = await import('./build/formwrite.ts');
await import('./build/generic.tsx'); // the import cycle's root
const { beside, conversations, stand } = await import('./build/conversation.tsx');

const at = (key: string) => `w@1:dialogue/${key}`;
const NELL = 'w@1:npc/nell';
const npc = { cartridge_id: 'w', cartridge_version: '1', kind: 'npc', key: 'nell' };
const talk = (key: string, choices: object, more = {}) => ({
  [at(key)]: { key, npc, choices, ...more },
});
const dialogues = {
  ...talk('a_ale', { bye: {} }, { keyword: 'ale' }),
  ...talk('b_talk', { on: { then: 'b_more' }, bye: {} }),
  ...talk('b_more', { bye: {} }, { entry: false }),
  ...talk('c_talk', { on: { then: 'c_more' }, bye: {} }),
  ...talk('c_more', { bye: {} }, { entry: false }),
  ...talk('lost', { bye: {} }, { entry: false }),
};
let asked: [string, string[], string[]][] = []; // each line drawn whole: its file, its fields, those drawn while empty
beforeEach(() => {
  opened.clear();
  asked = [];
  give({ canon: () => ({ dialogues }) } as never);
  Object.assign(known, {
    redraw() {},
    files: Object.fromEntries(
      Object.keys(dialogues).map((r) => [r, `dialogues/${r.split('/')[1]}.json`]),
    ),
    first: (file: string, fields: string[], _: string, empty: string[]) => (
      asked.push([file, fields, empty]),
      []
    ),
  });
});
const list = () => nodes(conversations(NELL));
const lines = () =>
  list().flatMap((n) => (/^line /.test(String(n.key)) ? [String(n.key).split('/')[1]] : []));

// Breaks: a talk that opens on a word, or that nothing opens, listed as any other.
test('a conversation says what opens it when that is not a talk', () => {
  const said = list()
    .filter((n) => n.type === 'Text')
    .map(words);
  assert.ok(said.includes('opens on the word “ale”'));
  assert.equal(said.filter((w) => w === 'nothing opens it').length, 1, 'the lost one alone');
  assert.equal(said.filter((w) => /^always|opens/.test(w)).length, 2, 'a plain talk says nothing');
});

// Breaks: one that opens before any other said to open like the rest.
test('a conversation that always opens first says so', () => {
  const first = { ...dialogues, ...talk('b_talk', { bye: {} }, { entry: true }) };
  give({ canon: () => ({ dialogues: first }) } as never);
  const said = list().map(words);
  assert.ok(said.includes('always opens first'));
});

// Breaks: every conversation's lines drawn at once, or those of the one open left shut.
test('only the open conversation shows its lines', () => {
  assert.deepEqual(lines(), ['a_ale', 'b_talk', 'c_talk', 'lost']);
  stand(at('c_more'));
  assert.deepEqual(lines(), ['a_ale', 'b_talk', 'c_talk', 'c_more', 'lost']);
});

// Breaks: `Goes to` offering another conversation's lines as this one's.
test("a line's own conversation is its opener and the lines beside it", () => {
  assert.deepEqual(
    beside(at('c_more')).map((l) => l.ref),
    [at('c_talk'), at('c_more')],
  );
});

// Breaks: `Always opens first` offered on a line only an answer opens, or an opener's `Only if` missing while empty.
test('a line an answer opens has no way to open by itself', () => {
  stand(at('c_talk'));
  list();
  stand(at('c_more'));
  list();
  const [opener, inner] = asked;
  assert.deepEqual([opener![1].includes('entry'), opener![2]], [true, ['policy']]);
  assert.deepEqual([inner![1].includes('entry'), inner![2]], [false, []]);
});
