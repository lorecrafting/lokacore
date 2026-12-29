// The words for what a rule waits for, a whole sentence for every event (play/say.ts; loka-mgcff.26).
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ruleSaid } from '../play/say.ts';

const schema = new URL('../../../schemas/source/defs.schema.json', import.meta.url);
const waits = JSON.parse(readFileSync(schema, 'utf8')).$defs['source.ReactionRule'].properties.on;
const w = { witness: 'may' }; // who saw it

type On = Record<string, unknown>;
/** Each event a rule waits for: its title with no filter, or with those it must have; then every filter, and its title. */
const RULES: Record<string, [string, On?, string?]> = {
  fact_changed: ['When bell changes', { fact: 'bell' }, 'When bell changes'],
  entity_entered_room: ['When anyone enters any room', { npc: 'hob', room: 'inn' }, 'When hob enters inn'], // prettier-ignore
  spoken: ['When the player says anything near anyone', { word: 'hush', npc: 'hob', loudness: 'whisper' }, 'When the player says hush near hob, in a whisper'], // prettier-ignore
  level_reached: ['When the player reaches any level', { level: 3 }, 'When the player reaches level 3'], // prettier-ignore
  asked: ['When the player asks anyone about anything', { npc: 'hob', topic: 'ale', answered: false }, 'When the player asks hob about ale, and is not answered'], // prettier-ignore
  quest_resolved: ['When key ends with won', { quest: 'key', outcome: 'won' }, 'When key ends with won'], // prettier-ignore
  rested: ['When the player rests in any room', { room: 'inn' }, 'When the player rests in inn'], // prettier-ignore
  item_acquired: ['When someone takes anything', { item: 'cup', ...w }, 'When someone takes cup and may sees it'], // prettier-ignore
  item_dropped: ['When the player drops anything in any room', { item: 'cup', room: 'inn', ...w }, 'When the player drops cup in inn and may sees it'], // prettier-ignore
  shooed: ['When the player shoos off the one carrying anything in any room', { item: 'cup', room: 'inn' }, 'When the player shoos off the one carrying cup in inn'], // prettier-ignore
  quest_activated: ['When any quest starts', { quest: 'key' }, 'When key starts'],
  choice_opened: ['When the player is given a choice'],
  choice_resolved: ['When the player picks any answer', { choice: 'yes' }, 'When the player picks yes'], // prettier-ignore
  story_point_reached: ['When any story point is reached with any outcome', { story_point: 'fate', outcome: 'burn' }, 'When fate is reached with burn'], // prettier-ignore
  custom_event: ['When any custom event happens', { custom: 'theft_seen' }, 'When “theft seen” happens'], // prettier-ignore
  action_completed: ['When the player does anything', { action: 'dig', ...w }, 'When the player does dig and may sees it'], // prettier-ignore
  check_passed: ['When the player passes any check', { check: 'pick', ...w }, 'When the player passes pick and may sees it'], // prettier-ignore
  check_failed: ['When the player fails any check', { check: 'pick', ...w }, 'When the player fails pick and may sees it'], // prettier-ignore
  barrier_changed: ['When any door becomes open, closed or locked', { barrier: 'gate', to: 'open' }, 'When gate becomes open'], // prettier-ignore
  scene_ended: ['When any scene ends', { scene: 'dawn' }, 'When dawn ends'],
  entity_died: ['When anyone dies in any room', { victim: 'hob', room: 'inn', ...w }, 'When hob dies in inn and may sees it'], // prettier-ignore
  attack_result: ['When anyone attacks anyone', { attacker: 'hob', target: 'may', hit: false, ...w }, 'When hob attacks may and misses and may sees it'], // prettier-ignore
  filled: ['When the player fills something with any liquid', { kind: 'ale' }, 'When the player fills something with ale'], // prettier-ignore
  poured: ['When the player pours out any liquid', { kind: 'ale' }, 'When the player pours out ale'], // prettier-ignore
  drank: ['When the player drinks any liquid', { kind: 'ale' }, 'When the player drinks ale'],
  clock_hour: ['Every hour'],
  status_ticked: ['When any status ticks', { status: 'cold' }, 'When cold ticks'],
  player_woke: ['When the player wakes after dying'],
  status_applied: ['When any status starts', { status: 'cold' }, 'When cold starts'],
  status_expired: ['When any status ends', { status: 'cold' }, 'When cold ends'],
  quest_failed: ['When any quest fails with any outcome', { quest: 'key', outcome: 'lost' }, 'When key fails with lost'], // prettier-ignore
};

// Breaks: an event the title cannot say as a sentence (`When every hour`), or a new one nobody read
test('every event a rule waits for is a whole sentence as its title, with and without its filters', () => {
  const unnamed = () => undefined;
  const got: typeof RULES = {};
  for (const { properties, required } of waits.anyOf) {
    const { event, ...filters } = properties;
    const all = RULES[event.const]?.[1];
    const must = Object.entries(all ?? {}).filter(([k]) => required.includes(k));
    const bare = ruleSaid({ event: event.const, ...Object.fromEntries(must) }, unnamed);
    delete filters.player; // in the place of `npc`: one or the other
    assert.deepEqual(Object.keys(all ?? {}).sort(), Object.keys(filters).sort(), event.const);
    got[event.const] = all ? [bare, all, ruleSaid({ event: event.const, ...all }, unnamed)] : [bare]; // prettier-ignore
  }
  assert.deepEqual(got, RULES);
});
