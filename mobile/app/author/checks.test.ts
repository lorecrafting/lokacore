// The Checks refusal rows and the strip's last-good line in builder words (loka-hcnlh.126; build.ts).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { checks, playsLastGood, standing } from './build/build.ts';

// Breaks (Checks rows only, F8.2, F8.3, F12.1; the label lint is loka-hcnlh.131): a refusal row
// citing a schema file, a `.json` name or a cartridge-qualified ref, or not naming the field at
// fault and the key it holds; the strip's last-good line shown with no refusal. The words are the
// compiler's (explain.ex). Red control: the old join.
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
    'world: items.nail: No.',
  );
  assert.equal(standing({ diagnostics: [{}] }), true);
  assert.equal(standing({ diagnostics: [{ severity: 'warning' }] }), false); // a warning compiles
  assert.equal(standing({ diagnostics: [] }), false);
  assert.equal(standing({}), false);
  assert.equal(playsLastGood({ diagnostics: [{}], kept: true }), true);
  assert.equal(playsLastGood({ diagnostics: [{}] }), false); // no good build yet: nothing to keep
});

// Breaks (review S2): the outline outliving its refusal, as after an Undo (it ended only on a write of
// that exact field), or ending while a row still refuses the field. Red control: `reheard` as `unrefuse`.
test('a heard compile keeps the outline while a row refuses its field, and ends it after', async () => {
  await import('../book/__tests__/combat-book.test.ts'); // registers the .tsx loader
  const { reheard } = await import('./build/checks.tsx');
  const { aim, aimAt } = await import('./build/formwrite.ts');
  const refused = { diagnostics: [{ rel: 'items/cup.json', path: 'items/cup.mass_grams' }] };
  const cup = 'items/cup.json:["mass_grams"]';
  aimAt('items/cup.json', ['mass_grams']);
  reheard({ diagnostics: [] });
  assert.equal(aim.key, cup, 'not scrolled to yet (a new shop, drawn after the reload): kept');
  aim.due = false; // the sheet drew it
  reheard(refused);
  assert.equal(aim.key, cup, 'still refused: still outlined');
  reheard({ diagnostics: [{ rel: 'items/cup.json', path: 'items/cup.name' }] });
  assert.equal(aim.key, '', 'the refusal gone (an Undo): no outline');
});

// Breaks: a report's finding said by a key, said with nothing to mend, or its name opening the wrong page or field
// (one in an area's one file is under its kind and key there).
test('what the reports find to mend is a sentence each, its names the way to the line', async () => {
  const { nodes } = await import('../book/__tests__/combat-book.test.ts');
  const { checked, mends } = await import('./build/checks.tsx');
  const { aim } = await import('./build/formwrite.ts');
  const { known } = await import('./build/known.ts');
  const called = { 'room/attic': 'Attic', 'room/cellar': 'Cellar', 'room/loft': 'Loft', 'service/tomb': 'Tomb', 'npc/pell': 'Pell', 'item/rope': 'a rope', 'resource/oboli': 'oboli' }; // prettier-ignore
  const from = (ref: string) => (/tomb/.test(ref) ? 'areas/town.json' : `areas/town/${ref}.json`);
  const refs = Object.entries(called).map(([k, name]) => [`w@1:${k}`, k, name] as const);
  known.story = {
    map: [],
    names: Object.fromEntries(refs.map(([ref, , name]) => [ref, name])),
    homes: Object.fromEntries(refs.map(([ref, k]) => [ref, { from: from(k) }])),
  } as never;
  const opens: string[] = [];
  known.open = (id) => void opens.push(id);
  type Drawn = { props?: any; key?: string };
  const said = (mend: object): [string[], Drawn[]] => {
    Object.assign(known.story!, { mend });
    const none = () => {};
    const all: Drawn[] = nodes(checked({ text: {}, said: [] }, async () => [200, []], none, none));
    const words = (c: any): string =>
      Array.isArray(c) ? c.map(words).join('') : (c?.props ? words(c.props.children) : (c ?? '')); // prettier-ignore
    const lines = all.filter((n) => n.key === 'said' || n.props?.children === 'Nothing to check.');
    return [lines.map(words), all.filter((n) => n.props?.accessibilityRole === 'link')];
  };
  const none = { rooms: [], dear: [], ungiven: [], loss: [], unsaid: [] };
  assert.deepEqual(said(none)[0], ['Nothing to check.']);
  const [lines, links] = said({
    rooms: ['w@1:room/attic', 'w@1:room/cellar', 'w@1:room/loft'],
    dear: [{ at: 'w@1:service/tomb', path: ['price'] }],
    ungiven: ['w@1:resource/oboli'],
    loss: [{ at: 'w@1:npc/pell', path: ['shop', 'offers', 0, 'sell'], of: 'w@1:item/rope' }],
    unsaid: ['An old line that nobody in the world says now.'], // the test's text is its key
  });
  assert.deepEqual(lines, [
    'The player cannot reach Attic, Cellar or Loft.',
    'The player can never hold enough to pay for Tomb.',
    'Some things cost oboli, and nothing gives the player any.',
    'The player makes money by selling a rope back to Pell.',
    'Nothing says “An old line that nobody in the world…”.',
  ]);
  // Breaks: Checks counting none of them, or them beside a refusal, which alone it then tells
  assert.equal(mends({}), 7);
  assert.equal(mends({ diagnostics: [{ words: 'no link', severity: 'warning' }] }), 7);
  assert.equal(mends({ diagnostics: [{ words: 'no such room' }] }), 0);
  const aimed = links.map((l) => (l.props.onPress(), aim.key));
  assert.deepEqual(opens, ['def:areas/town.json', 'def:areas/town/npc/pell.json', 'def:text.json']);
  assert.deepEqual(aimed, [
    'areas/town.json:["services","tomb","price"]',
    'areas/town/npc/pell.json:["shop","offers",0,"sell"]',
    'text.json:["An old line that nobody in the world says now."]',
  ]);
});
