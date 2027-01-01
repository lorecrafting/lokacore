// What the foot offers when a rule of ours failed (docs/system/book-ui.md, "nothing is wrong with the save").
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { view } from './__tests__/combat-book.test.ts';
import { mounted } from './__tests__/mounted.ts';

// Breaks (loka-oehox): a rule that fails on the clock in a fight, a scene or the ancestry choice, where the status line opens
// no Settings, leaves no way to start over; or in a room, where Settings has it, the foot still offers to delete a sound save.
test('a rule that failed on the clock offers Start over at the foot only where Settings is out of reach', () => {
  const h = mounted(view({ combat: undefined }));
  const fault = { kind: 'fault', code: 'budget_exceeded' };
  const offered = () => {
    const said = h.texts();
    assert.ok(said.includes("Your save is kept. Please don't delete the app."));
    return said.includes('Start over');
  };
  try {
    h.texts(); // the first draw subscribes
    h.publish(view({ combat: undefined }), undefined, undefined, fault);
    assert.equal(offered(), false);
    const alone = { combat: undefined };
    const choice = [{ key: 'hill', label: 'hill', modifier: 1, description: 'room.description' }];
    for (const shut of [
      view(),
      view({ ...alone, scene: { index: 1, line: 'road.crows' } }),
      view({ ...alone, ancestry_choices: choice } as never),
    ]) {
      h.publish(shut, undefined, undefined, fault);
      assert.equal(offered(), true);
    }
  } finally {
    h.close();
  }
});
