// The built-in action an action runs (fits.ts `runs`; loka-mgcff.21), pressed in a blank world the compiler reads.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { peopled } from '../tests/adding.ts';
import { buttons, compiles, draw, files, label, open, page, press } from '../tests/blankworld.ts'; // prettier-ignore

const FILE = 'actions/hum.json';
const world = new Map(await peopled());
const cartridge = JSON.parse(world.get('cartridge.json')!);
cartridge.requires.capabilities.transport = 1;
world.set('cartridge.json', JSON.stringify(cartridge));
const action = (command: string) =>
  open(
    new Map(world).set(
      FILE,
      JSON.stringify({ name: { prose: 'hum' }, command, target: { kind: 'none' }, input: [], priority: 0, accessibility: { prose: 'hum' } }), // prettier-ignore
    ),
  );
const now = () => JSON.parse(files().get(FILE)!).command;
const names = async () => buttons(await draw()).map(label);
/** What the page offers once the action's word for `command` is pressed. */
async function offered(command: string) {
  assert.equal(await action(command), '');
  page.at = `def:${FILE}`;
  await press(buttons(await draw()).find((n) => label(n) === 'Edit what it is')!);
  const before = await names();
  await press(
    buttons(await draw()).find((n) => / talk$/.test(n.key ?? '') && /command/.test(n.key))!,
  );
  return (await names()).filter((n, i, all) => !before.includes(n) || all.indexOf(n) !== i);
}
// Breaks: offering an action of a module the game does not have, which the compiler refuses. Red control: `runs` without
// `hasCommand`.
test('an action offers the built-in actions the game has', async () => {
  const all = await offered('look');
  assert.ok(all.length > 3 && !all.includes('attack'), all.join());
  const other = all.find((n) => n !== 'look')!;
  await press(buttons(await draw()).find((n) => label(n) === other)!);
  assert.equal(now(), other);
  assert.equal(await compiles(), '');
});
// Breaks: a way to travel left with an action that travels nowhere. Red control: `runs` without `ASKED`.
test('the action a way to travel runs is offered no other', async () => {
  assert.deepEqual(await offered('use_transport'), ['use_transport']);
});
