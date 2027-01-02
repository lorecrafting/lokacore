// Aimed spells in the Book (loka-x6t.109.5, book-ui.md Word bar): a Cast a spell… list on each
// target's page, a Cast on… list per spell on Skills, and one per live foe among the Combat cards.
import assert from 'node:assert/strict';
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { compiled } from '../../authority/local-story/__tests__/compiled.ts';
import { book, nodes } from './__tests__/polish-book.test.ts';

const { SkillsPage } = await import('./skills.tsx');
const { LABEL } = await import('./labels.ts');

// The showcase with flamma and lux known from the start, the game starting in a lit crypt beside the wight (8 hp,
// one flamma kills it) and the lantern, with `ash` ash for lux. `den` starts in the goblin den
// instead, with flamma's wight-only policy negated so each goblin offers it, in a world without moves (no dock).
function cartridge(ash = 0, den = false, luxCooldown = 0) {
  const dir = mkdtempSync(join(tmpdir(), 'loka-cast-pick-'));
  const source = new URL('../../../cartridges/toolbox_showcase', import.meta.url);
  const edit = (file: string, change: (json: any) => void) => {
    const json = JSON.parse(readFileSync(join(dir, file), 'utf8'));
    change(json);
    writeFileSync(join(dir, file), JSON.stringify(json));
  };
  try {
    cpSync(fileURLToPath(source), dir, { recursive: true });
    edit('facts.json', (j) => {
      j.facts.known_here = { ...j.facts.lux_known, value_type: { type: 'bool', default: true } };
    });
    for (const spell of ['areas/magic/actions/flamma', 'actions/lux'])
      edit(`${spell}.json`, (j) => (j.target.learned = 'known_here'));
    edit('cartridge.json', (j) => (j.entry = den ? 'chief_den' : 'crypt'));
    if (den) {
      edit('areas/magic/actions/flamma.json', (j) => (j.policy = { op: 'not', item: j.policy }));
      for (const move of ['guard', 'strong_blow', 'break'])
        rmSync(join(dir, `areas/combat/actions/${move}.json`));
    }
    if (luxCooldown) edit('actions/lux.json', (j) => (j.cooldown = luxCooldown));
    edit('resources.json', (j) => (j.resources.ash.start = ash));
    edit('areas/magic/rooms/crypt.json', (j) => delete j.dark_description);
    edit('areas/magic/items/lantern.json', (j) => (j.location.room = 'crypt'));
    return compiled(dir);
  } finally {
    rmSync(dir, { recursive: true });
  }
}

const FLAMMA = 'You speak flamma and a bolt of fire leaps from your hand and burns the wight.';

// Breaks: the aimed spell drawn as a generic card or a chip, or a pick that names no target.
test("the wight's Cast a spell… lists Flamma alone; the pick opens the fight", (t) => {
  const b = book(cartridge() as never);
  t.after(() => b.sql.close());
  assert.ok(!b.labels().some((l) => /flamma|lux/i.test(l)), 'no aimed spell card on World');
  b.tap('wight, open');
  assert.ok(!b.labels().some((l) => /^Flamma/.test(l)), 'no card before the list opens');
  b.tap('Cast a spell…');
  assert.deepEqual(
    b.labels().filter((l) => / on /.test(l)),
    ['Flamma, cast flamma on a wight'],
  );
  const sent: any[] = [];
  const invoke = b.game.invoke.bind(b.game);
  b.game.invoke = (...a: any[]) => (sent.push(a[0]), invoke(...(a as [any])));
  b.tap('Flamma, cast flamma on a wight');
  const wight = b.game.view().view.combat!.opponent_id;
  assert.deepEqual([sent[0].action_key, sent[0].target_ids], ['flamma', [wight]]);
  assert.ok(b.p.screen().combatLog.includes(FLAMMA));
});

// Breaks: a live foe with no list, a fight cast that turns to World or logs on World (book-ui.md,
// Live combat response), another target's spell in the foe's list, or a dead foe that keeps its list.
test("a foe's list casts on the Combat page, into its log, until the foe dies", (t) => {
  const b = book(cartridge(1) as never);
  t.after(() => b.sql.close());
  b.tap('lantern, open');
  b.tap('Take the lantern'); // lux is offered on the held lantern, never on the foe
  b.tap('wight, open');
  b.tap('Attack a wight');
  b.tap(LABEL.hotbarOpener); // the dock's list holds the foe's spells
  assert.ok(!b.labels().includes('Lux, cast on…'), "only the foe's own spells in its list");
  b.tap('Cast a spell on the wight…'); // named by the foe, with no foe line above it
  b.tap('Flamma, cast flamma on a wight'); // the wight lives: the fight goes on
  assert.ok(
    b.game.view().view.combat && b.text().includes('You attack a wight!'),
    'still the Combat page, titled by its opener',
  );
  assert.ok(b.p.screen().combatLog.includes(FLAMMA));
  assert.ok(b.p.screen().log.includes(FLAMMA), 'the room log is the full record, combat too');
  b.tap(LABEL.hotbarOpener);
  b.tap('Cast a spell on the wight…');
  b.tap('Flamma, cast flamma on a wight');
  assert.ok(b.labels().includes('Back to World'), 'the closed fight keeps its page');
  assert.ok(!b.labels().includes('Cast a spell on the wight…'), 'the dead wight has no list');
});

// Breaks: no Cast on… on Skills, a pick that stays on Skills or loses its line, a refused
// row without its reason, or a Spells-section line for an aimed spell.
test("Skills' Cast on… lists a spell's targets; the pick turns to World with its line", (t) => {
  const b = book(cartridge(1) as never);
  t.after(() => b.sql.close());
  b.tap('lantern, open');
  b.tap('Take the lantern');
  const skills = () => (b.tap(/opens Contents/), b.tap('Skills, open'));
  skills();
  assert.ok(!b.text().some((l) => /, cast:/.test(l)), 'no Spells-section line');
  b.tap('Lux, cast on…');
  b.tap('The lantern, cast lux on the lantern');
  assert.ok(b.labels().includes('The crypt, look'), 'back on World');
  assert.ok(b.text().includes('You speak lux and the ash flares.'));
  skills();
  b.tap('Lux, cast on…');
  b.refuse('The lantern');
  assert.match(b.text().join('\n'), /The lantern\s+You can't do that—need 1 ash\./);
  b.tap('Back to Contents');
  b.tap('Inventory, open');
  b.tap(/lantern/);
  b.tap('Cast a spell…');
  b.refuse('Lux');
  assert.match(b.text().join('\n'), /Lux\s+You can't do that—need 1 ash\./);
});

// Breaks (loka-v1wne.3): a learned aimed spell leaves Skills with its last target, comes back in
// another place, or is pressable with nothing to cast it on.
test('Skills keeps an aimed spell with nothing to cast it on, unavailable and in its place', (t) => {
  const b = book(cartridge(1) as never);
  t.after(() => b.sql.close());
  const spells = () => {
    b.tap(/opens Contents/);
    b.tap('Skills, open');
    return b.text().filter((l) => /, cast on…$/.test(l));
  };
  const both = ['Flamma, cast on…', 'Lux, cast on…'];
  assert.deepEqual(spells(), both);
  b.refuse('Lux, cast on…'); // the lantern lies on the floor
  assert.match(b.text().join('\n'), /Lux, cast on…\s+You can't do that here\./);
  b.tap('Back to Contents');
  b.tap('Back to World');
  b.tap('lantern, open');
  b.tap('Take the lantern');
  assert.deepEqual(spells(), both);
  b.tap('Lux, cast on…');
  assert.ok(b.labels().includes('The lantern, cast lux on the lantern'));
});

// Breaks (loka-v1wne.3): a learned word dropped or moved when it can or cannot be cast here, or one
// offered with no Cast here to send it; or the room blamed for what an open conversation bars.
test('Spells keeps every learned word, in one order, whatever can be cast', () => {
  const open = (word: string) => ({ word, available: true });
  const shut = (word: string, code: string) => ({ word, available: false, reason: { code } });
  const lux = { ...shut('lux', 'invalid_target'), aimed: { action_key: 'lux', label: 'Lux' } };
  const drawn = (spell_words: object[], buttons?: object[], more = {}) =>
    nodes(
      SkillsPage({
        view: { spell_words, entities: [], inventory: [], ...more } as any,
        text: (k) => k,
        world: () => {},
        buttons: buttons as any,
        press: () => {},
      }),
    );
  const cast = { action_key: 'cast', label: 'Cast', input: {}, available: true };
  const cards = (d: any[]) =>
    d
      .filter((n) => /, cast/.test(n.props?.accessibilityLabel ?? ''))
      .map((n) => [n.props.accessibilityLabel, !n.props.accessibilityState?.disabled]);
  const here = (a: object, b: object) => cards(drawn([a, lux, b], [cast]));
  assert.deepEqual(here(shut('ember', 'invalid_state'), open('mend')), [
    ['ember, cast', false],
    ['Lux, cast on…', false],
    ['mend, cast', true],
  ]);
  assert.deepEqual(here(open('ember'), shut('mend', 'invalid_state')), [
    ['ember, cast', true],
    ['Lux, cast on…', false],
    ['mend, cast', false],
  ]);
  const look = { ...cast, action_key: 'look', label: 'Look' }; // no Cast in this room
  const barred = drawn([open('ember'), shut('mend', 'unsupported_capability'), lux], [look]);
  assert.deepEqual(cards(barred), [
    ['ember, cast', false],
    ['mend, cast', false],
    ['Lux, cast on…', false],
  ]);
  const reasons = (d: any[]) => d.map((n) => n.props?.accessibilityHint).filter(Boolean);
  const elsewhere = "You can't do that here.";
  assert.deepEqual(reasons(barred), [elsewhere, elsewhere, elsewhere]);
  const talking = drawn([open('ember'), lux], [], { choice: {} });
  const now = "You can't do that—not now.";
  assert.deepEqual(reasons(talking), [now, now]);
  const fighting = drawn([open('ember'), lux], [cast], { combat: {} }); // the hotbar's Cast twin
  assert.deepEqual(reasons(fighting), [now, now]);
});

// Breaks: one list per foe each with its own open state, so two lists open at once
// (book-ui.md Pick list: one list open at a time; the dock's are the exception, CombatDock.stories.tsx).
test("opening a second foe's Cast a spell… closes the first", (t) => {
  const b = book(cartridge(0, true) as never);
  t.after(() => b.sql.close());
  b.tap('Two goblins, open');
  b.tap(/^Attack/);
  const options = () =>
    b.draw().filter((n) => n.props?.accessibilityLabel === 'Cast a spell on the goblin…');
  assert.equal(options().length, 2, b.labels().join(' | '));
  options()[0].props.onPress();
  options()[1].props.onPress();
  const rows = b.labels().filter((l) => l === 'Flamma, cast flamma on a goblin');
  assert.equal(rows.length, 1, b.labels().join(' | '));
});

// Breaks: a resting aimed spell drawn twice on its target's page, as a refusal note and as its row.
test('a resting spell is its Cast a spell… row alone, no refusal note', (t) => {
  const b = book(cartridge(2, false, 600) as never);
  t.after(() => b.sql.close());
  b.tap('lantern, open');
  b.tap('Take the lantern');
  const lantern = () => (b.tap(/opens Contents/), b.tap('Inventory, open'), b.tap(/lantern/));
  lantern();
  b.tap('Cast a spell…');
  b.tap('Lux, cast lux on the lantern');
  lantern();
  b.tap('Cast a spell…');
  assert.deepEqual(
    b.text().filter((l) => l.startsWith('Lux')),
    ['Lux'],
    b.text().join(' | '),
  );
});
