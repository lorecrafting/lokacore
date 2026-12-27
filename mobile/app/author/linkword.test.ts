// `Link a word` in Checks (loka-mgcff.21, F32): the compiler's own warning, the press that ends it, and the server's write.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { peopled } from '../tests/adding.ts';
import { api, buttons, compiles, files, label, nodes, open, press, warned, words } from '../tests/blankworld.ts'; // prettier-ignore

const { checked } = await import('./build/checks.tsx');
const { refused } = await import('./build/checksaid.ts');
const { attach } = await import('./build/field.tsx');
const none = () => {};
const wrote: { id: number; words: string }[] = [];
attach({ api: api, redraw: none, wrote: (w: never) => void wrote.push(w) } as never);
const drawn = () => nodes(checked({ text: {}, said: [], diagnostics: warned() }, api, none, none));
const row = () => drawn().filter((n: any) => n?.key === 'said').map(words).join(' '); // prettier-ignore
const go = (name: string) =>
  press(buttons(drawn()).find((n) => label(n) === name) ?? assert.fail(`no ${name}: ${row()}`));

const world = new Map(await peopled());
const cartridge = JSON.parse(world.get('cartridge.json')!);
cartridge.requires.capabilities.inspectable_detail = 1;
world.set('cartridge.json', JSON.stringify(cartridge, null, 2) + '\n');
const seen = { description: { prose: 'It is there.' } };
const details = {
  iron_stove: { title: { prose: 'iron stove' }, aliases: ['stove'], ...seen },
  door: { title: { prose: 'door' }, aliases: ['door'], ...seen },
};
// Breaks: the row still asking for `[words](key)`; a press that writes no link, one of another word, or one the compiler
// still warns of; more than one Undo. Red controls: `unlinked` answering nothing; the link always at the first such word.
for (const { at, field, more, text, word, nth, now, told } of [
  {
    at: 'rooms/room_1.json',
    field: 'description',
    more: { details },
    text: 'A stove. The stove is by a [door](door).',
    word: 'stove',
    nth: 1,
    now: 'A stove. The [stove](iron_stove) is by a [door](door).',
    told: 'No word of its description leads to “iron stove”, so the player cannot press it.',
  },
  {
    at: 'npcs/npc_1.json',
    field: 'room_line',
    more: {},
    text: 'An old man waits.',
    word: 'man',
    nth: 0,
    now: 'An old [man](npc_1) waits.',
    told: 'No word of its line in the room leads to it, so the player cannot press it.',
  },
])
  test(`a ${field} that leads nowhere is linked by the word pressed`, async () => {
    const doc = { ...JSON.parse(world.get(at)!), ...more, [field]: { prose: text } };
    assert.equal(await open(new Map(world).set(at, JSON.stringify(doc, null, 2) + '\n')), '');
    assert.ok(row().includes(`: ${told}`), `${row()} ${JSON.stringify(warned())}`);
    assert.doesNotMatch(row(), /\[words\]|key|link|\w\.\w/);
    await go('Link a word');
    const choices = buttons(drawn()).filter((n) => label(n) === word);
    await press(choices[nth]);
    assert.equal(JSON.parse(files().get(at)!)[field].prose, now);
    assert.equal(await compiles(), '');
    assert.deepEqual(warned(), []);
    assert.deepEqual(
      wrote.splice(0).map((w) => w.words),
      [text],
    );
  });
// Breaks: a line quoting a text's key, which no page shows, before its words or in them. Red controls: the value told all the
// same; `named` spacing the key alone. Nor a step's name or a field's place read as such a key.
test('a line of Checks never quotes the key of a text', () => {
  const line = (words: string, value: string) =>
    refused({ diagnostics: [{ rel: 'npcs/npc_1.json', path: 'npcs/npc_1.room_line', words, value }] } as never)[0]!.said; // prettier-ignore
  const key = 'npc.npc_1.room_line';
  assert.equal(
    line('Words here are still `~`.', key),
    'line in the room: Words here are still “~”.',
  );
  assert.match(line(`Nothing is called \`${key}\`.`, key), /^line in the room: Nothing is called “[^.]+ › room line”\.$/); // prettier-ignore
  for (const own of ['status.apply', 'on.room'])
    // a step, a field
    assert.equal(line(`\`${own}\` is not valid.`, own), `line in the room: “${own}” is not valid.`);
});
