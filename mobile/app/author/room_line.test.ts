// The generic sheet's gate on a room line (docs/design/builder-ux-audit-2026-12-02.md F5.2, loka-hcnlh.138):
// a room line written as words without a link to its own item or person is refused before it is sent,
// instead of compiling with only a TOUCH_LINK_MISSING warning (lib/loka/content/links.ex).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import '../book/__tests__/combat-book.test.ts'; // registers the .tsx loader

const { gate } = await import('./build/generic.tsx');
const { WORDS } = await import('./build/form.tsx');

// Breaks: a linkless room line sent (and only warned at compile), or a linked line, a text key or an
// unwritten `~` refused. The field sends words as {prose} (form.tsx), a text key as a bare string.
test('a room line in words needs a [link]; a key, `~` or a linked line is sent', () => {
  const why = (kind: string, value: unknown) =>
    gate(kind, {}, 'lamp')([{ path: ['room_line'], value }]);
  assert.equal(why('items', { prose: 'A lamp hangs here.' }), WORDS.link);
  assert.equal(why('npcs', { prose: 'A clerk waits here.' }), WORDS.link);
  assert.equal(why('items', { prose: 'lamp' }), WORDS.link, 'one word is words, not a key');
  assert.equal(why('items', { prose: 'A [lamp] hangs here.' }), undefined);
  assert.equal(why('items', { prose: 'A [lamp](lamp) hangs here.' }), undefined);
  assert.equal(why('items', { prose: '~' }), undefined, 'unwritten: its link comes with its words');
  assert.equal(
    why('items', 'item.lamp.room'),
    undefined,
    'a text key: its words live in text.json',
  );
});

// Breaks: a room-line variant's linkless words sent, a link to another thing taken for the line's own
// (links.ex warns unless the line links its own key), or a root write refused for a room line it does
// not change (a linkless line already in the file).
test('a variant needs its link too, to this thing; an unchanged line is not judged', () => {
  const lamp = (doc: object, path: unknown[], value: unknown) =>
    gate('items', doc, 'lamp')([{ path, value }]);
  const words = (prose: string) => ({ prose });
  assert.equal(lamp({}, ['room_line'], words('A [clerk](npc_1) holds it.')), WORDS.link);
  assert.equal(lamp({}, ['room_line'], words('A [clerk](npc_1) holds [it].')), undefined);
  const variant = ['room_line_variants', 0, 'description'];
  assert.equal(lamp({}, variant, words('A lamp glows here.')), WORDS.link);
  assert.equal(lamp({}, ['room_line_variants'], [{ description: words('It glows.') }]), WORDS.link);
  const old = { room_line: words('A lamp.'), name: words('lamp') };
  assert.equal(lamp(old, [], { ...old, name: words('lantern') }), undefined, 'a root write');
  assert.equal(lamp(old, ['room_line'], words('A lantern.')), WORDS.link, 'but a changed line is');
});
