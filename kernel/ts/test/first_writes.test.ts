// What Build's writes do to files that are not there yet (docs/system/book-ui.md "Author mode"): New for a field to
// name, whose writes may be to a file nobody has written, and a new world's first words.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { serve } from '../play/live.ts';
import { sha256 } from '../play/guard.ts';
import { editor } from '../play/mapedit.ts';

// Breaks: New for a field reading a file that is not there to write it (a world with no words refused its first New), or
// writing over one New itself just made from the hash it had before; a file New did not write taken as it is now, not as
// the page read it (its edit from elsewhere written over); or cartridge.json handed on as the thing made; or a page's
// own write reading a file it knows is not there.
test('what New for a field writes makes the file that is not there, and reads again the one New made', async () => {
  const sent: [string, any][] = [];
  const files = ['cartridge.json', 'npcs/wolf_npc.json', 'text.json'];
  const edits = editor({
    post: async (route, body) => {
      sent.push([route, body]);
      return { ok: true, told: { id: sent.length, files: route === 'new' ? files : [] } };
    },
    source: async (file) => {
      assert.ok([...files, 'npcs/hob.json'].includes(file), `${file} is read, and is not there`);
      return { bytes: '{}', sha256: `now ${file}` };
    },
    side: async (room) => ({ room }),
  });
  const ops = [{ path: ['a'], value: 1 }];
  let made = '';
  await edits.naming('npcs', [], [], async (_, file, write) => {
    made = file;
    await write([
      ['resources.json', null, ops],
      ['npcs/wolf_npc.json', null, ops],
      ['text.json', 'then', ops],
      ['npcs/hob.json', 'then', ops],
      ['empty.json', null, []],
    ]);
  });
  assert.equal(made, 'npcs/wolf_npc.json');
  assert.deepEqual(sent.slice(1), [
    ['change', { file: 'resources.json', was: null, ops }],
    ['change', { file: 'npcs/wolf_npc.json', was: 'now npcs/wolf_npc.json', ops }],
    ['change', { file: 'text.json', was: 'now text.json', ops }],
    ['change', { file: 'npcs/hob.json', was: 'then', ops }],
  ]);
  await edits.change(['facts.json', null, ops]);
  assert.deepEqual(sent.at(-1), ['change', { file: 'facts.json', was: null, ops }]);
});

// Breaks: the first words of a new world refused (it has no text.json), its undo leaving an empty file, words written
// blind over a text.json that is there, or any other missing file made by a change.
test('a new world takes its first words, and nothing else is made by a change', async (t) => {
  const src = mkdtempSync(join(tmpdir(), 'loka-first-'));
  mkdirSync(join(src, 'rooms'));
  const live = serve(0, src, join(src, 'none.json'), {});
  t.after(() => (live.close(), rmSync(src, { recursive: true, force: true })));
  const at = `http://localhost:${await live.port}`;
  const post = async (route: string, body: object) => {
    const r = await fetch(`${at}/${route}`, { method: 'POST', body: JSON.stringify(body) });
    return { ok: r.ok, id: r.ok ? ((await r.json()) as { id: number }).id : 0 };
  };
  const words = (file: string, value: string, was: string | null = null) =>
    post('change', { file, was, ops: [{ path: ['combat.miss'], value }] });
  const first = await words('text.json', '~');
  const text = () => readFileSync(join(src, 'text.json'), 'utf8');
  assert.deepEqual([first.ok, JSON.parse(text())], [true, { 'combat.miss': '~' }]);
  assert.equal((await words('text.json', 'blind')).ok, false);
  assert.equal((await words('text.json', 'x', sha256(text()))).ok, true);
  assert.equal((await words('rooms/b.json', '~')).ok, false);
  assert.equal(existsSync(join(src, 'rooms/b.json')), false);
  rmSync(join(src, 'text.json'));
  const again = await words('text.json', '~');
  assert.equal((await post('undo', { id: again.id })).ok, true);
  assert.equal(existsSync(join(src, 'text.json')), false);
});
