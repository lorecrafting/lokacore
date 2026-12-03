// The Checks refusal rows and the strip's last-good line in builder words (loka-hcnlh.126; build.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checks, playsLastGood, standing } from './build/build.ts';

// Breaks (the audit's lint, F8.2, F8.3, F12.1): a refusal row citing a schema file, a `.json` name or a
// cartridge-qualified ref, or not naming the field at fault and the key it holds; the strip's last-good
// line shown with no refusal. The words are the compiler's (explain.ex). Red control: the old join.
test('a refusal row names the file, field and key in builder words, never a schema or json path', () => {
  const rows = checks({
    diagnostics: [
      {
        rel: 'npcs/smith.json',
        path: 'npcs/smith.shop.offers[0].items[1]',
        words: 'This reference names nothing that exists. Create it or fix the spelling.',
        value: 'iron_nail',
      },
      {
        rel: 'npcs/ada.json',
        path: 'npcs/ada.hp',
        words:
          '`hp` must be an object with fields: gain, maximum, minimum, start. The full shape is in schemas/source/defs.schema.json.',
      },
      {
        rel: 'rooms/room_4.json',
        path: 'rooms/room_4.exits.north',
        words:
          "Nothing is called `prologue@0.0.1:room/room_9`. Add it to text.json (or under this file's roles), or change the name.",
      },
    ],
  });
  assert.deepEqual(
    rows.map((r) => r.label),
    [
      'npcs/smith: shop › offers › 1 › items › 2 `iron_nail`: This reference names nothing that exists. Create it or fix the spelling.',
      'npcs/ada: hp: `hp` must be an object with fields: gain, maximum, minimum, start.',
      "rooms/room_4: exits › north: Nothing is called `room/room_9`. Add it to text (or under this file's roles), or change the name.",
    ],
  );
  assert.equal(rows[0]!.file, 'npcs/smith.json', 'the row still goes to its file');
  assert.deepEqual(rows[0]!.at, ['shop', 'offers', 0, 'items', 1], 'and to the field at fault');
  const whole = checks({ diagnostics: [{ rel: 'npcs/ada.json', path: 'npcs/ada' }] });
  assert.equal(whole[0]!.at, undefined, 'the whole file: no field to aim at');
  assert.equal(
    checks({ diagnostics: [{ path: 'items.nail', words: 'No.' }] })[0]!.label,
    'cartridge: items.nail: No.',
  );
  assert.equal(standing({ diagnostics: [{}] }), true);
  assert.equal(standing({ diagnostics: [{ severity: 'warning' }] }), false); // a warning compiles
  assert.equal(standing({ diagnostics: [] }), false);
  assert.equal(standing({}), false);
  assert.equal(playsLastGood({ diagnostics: [{}], kept: true }), true);
  assert.equal(playsLastGood({ diagnostics: [{}] }), false); // no good build yet: nothing to keep
});
