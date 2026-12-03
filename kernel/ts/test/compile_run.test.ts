// compile_run.ts `valued`: the dev server names the key a refusal's field holds (loka-hcnlh.126).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { valued } from '../play/compile_run.ts';

// Breaks (audit F8.3): a refusal of a reference not naming the key its field holds, a number or an object
// or prose, a qualified ref or a file name named as one, or an unreadable file or a path outside it throwing instead of leaving the row as it was.
test('a refusal carries the text its field holds', () => {
  const smith = {
    shop: {
      offers: [{ items: ['nail', 'iron_nail'] }],
      wage: 3,
      line: 'Nails, cheap.',
      title: 'Nails.',
      owner: 'prologue@0.0.1:npc/npc_2',
      file: 'x.json',
    },
  };
  const read = (rel: string) => (rel === 'npcs/smith.json' ? JSON.stringify(smith) : '{ broken');
  const rel = 'npcs/smith.json';
  const at = (path: string, r: string | null = rel) => valued([{ rel: r, path }], read)[0]!.value;
  assert.equal(at('npcs/smith.shop.offers[0].items[1]'), 'iron_nail');
  assert.equal(at('npcs/smith.shop.wage'), undefined);
  assert.equal(at('npcs/smith.shop.title'), undefined); // one word of prose is no key
  assert.equal(at('npcs/smith.shop.line'), undefined); // prose, not a key
  assert.equal(at('npcs/smith.shop.owner'), undefined); // a qualified ref the row strips (review N1)
  assert.equal(at('npcs/smith.shop.file'), undefined); // a file name
  assert.equal(at('npcs/smith.shop.offers[0]'), undefined);
  assert.equal(at('npcs/smith.shop.nothing[4]'), undefined);
  assert.equal(at('rooms/hall.exits.north', 'rooms/hall.json'), undefined);
  assert.equal(at('npcs/bram.shop', rel), undefined);
  assert.equal(at('cartridge', null), undefined);
});
