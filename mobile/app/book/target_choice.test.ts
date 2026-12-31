// Choosing another foe in a pack fight (mechanics.md, Target choice in the same room).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { compiled } from '../../authority/local-story/__tests__/compiled.ts';
import { book } from './__tests__/polish-book.test.ts';

// Breaks: no Attack for the pack's other foe, one for the foe already fought, a press that leaves the
// Combat page or hits the wrong foe, or a card that outlives its foe.
test("the fight's other foe has an Attack card until one foe is left", (t) => {
  const b = book(compiled('cartridges/targets_sampler') as never);
  t.after(() => b.sql.close());
  const attacks = () => b.labels().filter((l) => /^Attack/.test(l));
  const foe = () => b.game.view().view.combat?.opponent_id;
  b.go('east');
  b.tap(/^A goblin, open/);
  b.tap('Attack a goblin');
  const first = foe();
  assert.deepEqual(attacks(), ['Attack a goblin'], 'the other goblin alone');
  b.tap('Attack a goblin');
  assert.notEqual(foe(), first, 'the fight turned to the other');
  assert.ok(b.text().includes('You turn on the other goblin.'), 'still the Combat page');
  assert.deepEqual(attacks(), ['Attack a goblin'], 'and now the first may be chosen');
  b.tap('Attack a goblin');
  assert.equal(foe(), first);
  for (let i = 0; i < 9 && b.game.view().view.combat?.active_opponents?.length === 2; i++) {
    b.clock.wall += 3000;
    b.clock.mono += 3000;
    (b.game as unknown as { pulse(): void }).pulse();
  }
  assert.ok(foe(), 'one goblin fights on');
  assert.deepEqual(attacks(), []);
});
