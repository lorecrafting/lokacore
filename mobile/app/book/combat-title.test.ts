// The Combat page's title names who opened the fight, in the cartridge's words (book-ui.md, Live
// combat response; loka-kgd.207).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { combatTitle } from './combat-title.ts';
import { view } from './__tests__/combat-book.test.ts';
import { mounted } from './__tests__/mounted.ts';
const { authorSeam } = await import('./Text.tsx'); // after the .tsx loader

const TITLE = 'You attack a marsh rat!';

const words: Record<string, string> = {
  'combat.title_you_attack': 'You attack {target}!',
  'combat.title_attacks_you': '{attacker} attacks you!',
  'npc.goblin': 'goblin',
  'npc.goblin.short': 'a goblin',
  'npc.rat': 'a marsh rat',
};
const text = (key: string) => words[key] ?? key;
const goblin = { id: 'g', name: 'npc.goblin.short', words: { bare: 'npc.goblin', article: 'the' } };
const fight = (encounter_id: string) => ({
  encounter_id,
  interval: 150,
  opponent_id: 'g',
  name: 'npc.goblin.short',
  active_opponents: [goblin, { id: 'r', name: 'npc.rat' }],
});
const by = { one: { npc_id: 'g', player: true }, two: { npc_id: 'g', player: false } };
const opener = (id: string) => by[id as keyof typeof by];

test('the title names who opened each fight, and nothing when that is not known', () => {
  // Breaks: the player's own attack titled as the foe's, or the foe named other than as the engage
  // line binds it (its short name, indefinite: "You attack a goblin!", loka-kgd.202).
  assert.equal(combatTitle(fight('one') as never, text, opener), 'You attack a goblin!');
  // Breaks: a second fight reuses the first fight's opener, or the attacker slot is left lower case.
  assert.equal(combatTitle(fight('two') as never, text, opener), 'A goblin attacks you!');
  // Breaks: an old save with no opening receipt guesses a title (the Book names no opener it cannot read).
  assert.equal(combatTitle(fight('three') as never, text, opener), undefined);
  assert.equal(combatTitle(fight('one') as never, text, undefined), undefined);
  // Breaks: a foe with no words for its name is titled "You attack undefined!" or by its raw key.
  const nameless = (k: string) => (k === 'npc.goblin.short' ? undefined : text(k)) as string;
  assert.equal(combatTitle(fight('one') as never, nameless, opener), undefined);
  const raw = (k: string) => (k === 'npc.goblin.short' ? k : text(k));
  assert.equal(combatTitle(fight('one') as never, raw, opener), undefined);
  // Breaks: a cartridge with no words for the key (the prologue) shows the raw key as its title.
  assert.equal(
    combatTitle(fight('one') as never, (k) => (k.startsWith('combat') ? k : text(k)), opener),
    undefined,
  );
});

// Breaks: the title blanks while the opener cannot be read (a save in flight, the opener fallen),
// or a new fight with no known opener keeps the last fight's title.
test('a fight keeps its title while its opener is unread; the next fight has its own', () => {
  const rat = { encounter_id: 'fight', opponent_id: 'rat', name: 'npc.rat', interval: 150 };
  const h = mounted(
    view({ combat: { ...rat, active_opponents: [{ id: 'rat', name: 'npc.rat' }] } }),
  );
  // The page scrolls to its newest line when its content grows, and only once it has one.
  const scrolled = () => {
    const view = h.node((n) => n.props?.onContentSizeChange);
    let to = false;
    view.ref.current = { scrollToEnd: () => (to = true) };
    view.props.onContentSizeChange(0, 1000);
    return to;
  };
  try {
    assert.ok(h.texts().includes(TITLE));
    assert.equal(scrolled(), false); // no line yet: nothing to scroll to
    let reads = 0; // a kept title reads no receipt again (each read scans the save)
    h.game.opener = () => void reads++;
    h.publish(
      view({ combat: { ...rat, active_opponents: [{ id: 'rat', name: 'npc.rat' }] } }),
      'combat.hit',
    );
    assert.ok(h.texts().includes(TITLE));
    assert.equal(reads, 0);
    assert.equal(scrolled(), true); // the page opens at its newest line
    h.publish(
      view({
        combat: {
          ...rat,
          encounter_id: 'next',
          active_opponents: [{ id: 'rat', name: 'npc.rat' }],
        },
      }),
      'combat.hit',
    );
    assert.equal(h.texts().includes(TITLE), false);
    // Breaks: a fight with no known opener loses the page's header and its screen-reader focus.
    assert.ok(h.texts().includes('Combat'));
  } finally {
    h.close();
  }
});

// Breaks: a pencil or a press in what it opened, which grows the page above the log, throwing the page to its
// last line; or the page no longer following its own result after an ordinary press.
test('a page follows its end for a press on it, not for one on what the builder draws', (t) => {
  const rat = { encounter_id: 'fight', opponent_id: 'rat', name: 'npc.rat', interval: 150 };
  const fighting = view({
    combat: { ...rat, active_opponents: [{ id: 'rat', name: 'npc.rat' }] },
  });
  const h = mounted(fighting);
  t.after(() => (delete authorSeam.still, h.close()));
  h.publish(fighting, 'combat.hit'); // a line: something to follow
  const moved = (pressed: string) => {
    h.node((n) => n.props?.onStartShouldSetResponderCapture).props.onStartShouldSetResponderCapture(
      {
        target: pressed,
      },
    );
    const list = h.node((n) => n.props?.onContentSizeChange);
    let to = false;
    list.ref.current = { scrollToEnd: () => (to = true) };
    list.props.onContentSizeChange(0, 1000);
    return to;
  };
  authorSeam.still = (pressed) => pressed === 'pencil';
  assert.deepEqual([moved('pencil'), moved('page')], [false, true]);
});

// Breaks: the foot takes room from the page, a late scroll sample sees the newest line under it
// before the new layout is told, and the page stops following; or it pulls a reader who scrolled up.
test('a page that gets shorter keeps its newest line, and a reader scrolled up their place', (t) => {
  const rat = { encounter_id: 'fight', opponent_id: 'rat', name: 'npc.rat', interval: 150 };
  const fighting = view({
    combat: { ...rat, active_opponents: [{ id: 'rat', name: 'npc.rat' }] },
  });
  const h = mounted(fighting);
  t.after(() => h.close());
  h.publish(fighting, 'combat.hit');
  const list = () => h.node((n) => n.props?.onContentSizeChange);
  let ends = 0;
  list().ref.current = { scrollToEnd: () => ends++ };
  const sample = (y: number, height: number) =>
    list().props.onScroll({
      nativeEvent: {
        contentOffset: { y },
        layoutMeasurement: { height },
        contentSize: { height: 1000 },
      },
    });
  const laid = (height: number) => {
    ends = 0;
    list().props.onLayout({ nativeEvent: { layout: { height } } });
    return ends;
  };
  laid(600);
  sample(400, 600); // at the end
  sample(400, 540); // 60 shorter, not yet told
  assert.equal(laid(540), 1);
  sample(100, 540); // the reader scrolls up
  assert.equal(laid(500), 0);
});
