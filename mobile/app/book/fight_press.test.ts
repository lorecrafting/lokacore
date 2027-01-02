// A fight's buttons across a round (book-ui.md, Live action freshness), on a real session: a press
// made as the round lands still acts; once the fight has closed it does nothing.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { den, fight, goblins, hound } from './__tests__/fights.ts';
import type { Button } from './presenter.ts';

const { slotsOf } = await import('./Hotbar.tsx');

type Fight = ReturnType<typeof fight>;
const logged = (text: string) => (f: Fight) => f.lines().includes(text);

// Breaks: a button drawn before a round is refused after it, for the foe's condition or the queue
// the round changed; or the hotbar's spell is drawn with nothing to carry it over a round.
const KEPT: [string, () => unknown, (f: Fight) => Button, (f: Fight) => boolean][] = [
  ['Flee', den, (f) => f.button('flee'), (f) => !f.combat()],
  ['a move', den, (f) => f.button('guard'), (f) => f.combat()!.queue?.at(-1) === 'guard'],
  ['an aimed spell', den, (f) => f.button('flamma'), logged('You speak flamma')],
  [
    "the hotbar's spell",
    den,
    (f) => {
      const { view, buttons } = f.b.p.screen();
      return slotsOf(view, buttons, f.b.game.text).find((s) => s.key === 'ward')!.b!;
    },
    logged('You speak the word of warding.'),
  ],
  ["another foe's Attack", goblins, (f) => f.button('attack'), logged('You turn on the other')],
  ['Stand', hound, (f) => f.button('stand'), logged('You stand up.')],
];
for (const [name, cartridge, drawn, did] of KEPT)
  test(`${name}, drawn before a round, acts after it`, (t) => {
    const f = fight(t, cartridge);
    const old = drawn(f);
    f.changed();
    assert.ok(!did(f));
    f.b.p.press(old);
    assert.ok(did(f), f.lines());
  });

// Breaks: a press made as the last round lands adds a refusal to the ended page, whether the round
// settled before the press or inside it.
test('a press made as the fight closes does nothing', (t) => {
  const last = () => {
    const f = fight(t, goblins);
    const dying = () => f.combat()!.active_opponents!.length === 1 && f.combat()!.band === 'dying';
    for (let i = 0; i < 9 && !dying(); i++) f.round();
    assert.ok(dying());
    return { ...f, flee: f.button('flee') };
  };
  const before = last();
  before.round();
  const ended = before.lines();
  before.b.p.press(before.flee);
  const inside = last();
  inside.wait();
  inside.b.p.press(inside.flee);
  for (const f of [before, inside]) {
    assert.ok(!f.combat() && f.b.p.screen().ended);
    assert.equal(f.lines(), ended);
  }
});

// Breaks: the press of a Flee that cannot be used says nothing, or only in the room's log, which the fight hides.
test("a Flee with no way out says so in the fight's log", (t) => {
  const f = fight(t, () => den(40, 100, true));
  const was = f.b.p.screen().log.length;
  f.b.refuse('Flee');
  const line = f.b.p.screen().combatLog.at(-1);
  assert.deepEqual(line, {
    kind: 'refused',
    reason: 'not now',
    text: "You can't do that\u2014not now.",
  });
  assert.equal(f.b.p.screen().log.length, was);
});
