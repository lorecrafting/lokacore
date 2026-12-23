// The line an action tells may be any of its wordings (`alternates`, toolbox row W7), so what reads it back takes the
// one its command picks, and no other (loka-kgd.225). Each is ordinary play on a release: told, then the save opened again.
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { sampler } from '../../../kernel/ts/test/c5_bleed_fixture.ts';
import { fragment } from '../../../kernel/ts/test/fragment.ts';
import * as sphinx from '../../../kernel/ts/test/riddle_fixture.ts';
import { sqliteHost } from './__tests__/elapsed-host.test.ts';
import { openGame } from './session.ts';

const showcase = fragment('protocol/fixtures/toolbox_showcase_hash.json');
type Fixture = Pick<typeof showcase, 'bundle' | 'prefix' | 'ref'>;
type Play = {
  run: (action_key: string, target_ids?: string[], input?: object) => string;
  id: (ref: string) => string;
  view: () => any;
  wait: (seconds: number) => void;
};
/** Plays `play` where `key` has sixty wordings more, one of which its last command tells: the story shows it, opens again and
 * shows it, and refuses any other line there, the key's own among them. */
function varied(
  f: Fixture,
  key: string,
  change: (c: any) => void,
  play: (p: Play) => string,
  { lines = 1, alone = false } = {}, // how many it tells; whether no rule can add one
) {
  let others: string[] = [];
  const b = f.bundle((c) => {
    change(c);
    others = Object.keys(c.text)
      .filter((k) => k !== key)
      .slice(0, 60);
    c.alternates = { ...c.alternates, [key]: others };
    for (const at of [c.manifest.requires, c.lock]) at.capabilities.alternates = 1;
  });
  const clock = { wall: 10000, mono: 0 };
  const a = sqliteHost(undefined, clock);
  const game = openGame(a.db, b, a.host);
  const view = () => game.view().view as any;
  const run: Play['run'] = (action_key, target_ids = [], input = {}) => {
    const { token } = game.view();
    const r = game.invoke({ action_key, target_ids, input, view_freshness_token: token } as never);
    assert.ok(r.kind === 'saved' && r.decision.kind === 'accepted', JSON.stringify(r));
    const last = 'SELECT command_id FROM receipt ORDER BY revision DESC LIMIT 1';
    return a.db.getFirstSync<{ command_id: string }>(last)!.command_id;
  };
  const wait = (seconds: number) => {
    clock.wall += seconds * 1000;
    clock.mono += seconds * 1000;
    game.pulse('active');
    while (game.pulse('drain').kind === 'catching_up');
  };
  const command = play({ run, id: (r) => game.entityIds()[`${f.prefix}:${r}`]!, view, wait });
  const told = () => {
    const at = 'SELECT response FROM receipt WHERE command_id=?';
    return JSON.parse(a.db.getFirstSync<{ response: string }>(at, command)!.response).narration;
  };
  assert.equal(told().length, lines);
  assert.ok(others.includes(told()[0].key), `${told()[0].key} is another wording`);
  assert.ok(game.lastNarration(command as never), 'told as it is played');
  assert.ok(openGame(a.db, b, a.host).lastNarration(command as never), 'and once opened again');
  const forged = (change: string, ...values: string[]) => {
    const [{ response }] = [
      a.db.getFirstSync<{ response: string }>(
        'SELECT response FROM receipt WHERE command_id=?',
        command,
      )!,
    ];
    const at = 'WHERE command_id=?';
    a.db.runSync(`UPDATE receipt SET response=${change} ${at}`, ...values, command);
    assert.throws(() => game.lastNarration(command as never), /malformed JSON/, values.join());
    a.db.runSync(`UPDATE receipt SET response=? ${at}`, response, command);
  };
  const unpicked = others.find((k) => k !== told()[0].key)!;
  for (const other of [key, unpicked]) forged("json_set(response,'$.narration[0].key',?)", other);
  if (alone) forged("json_insert(response,'$.narration[#]',json_object('key',?))", key);
}

/** Person `who` of `f` offers `choice` in talk `talk`, opening on it. */
const offers = (f: Fixture, c: any, talk: string, who: string, choice: object) => {
  const text = Object.keys(c.text)[0];
  c.dialogues = {
    ...c.dialogues,
    [`${f.prefix}:dialogue/${talk}`]: {
      key: talk,
      npc: f.ref('npc', who),
      name: text,
      prompt: text,
      roles: { [who]: { role: 'npc', npc: f.ref('npc', who) } },
      choices: { yes: { label: text, narration: text, ...choice } },
    },
  };
};
/** A rule that says a line more on `on`. */
const adds = (f: Fixture, c: any, on: object) => {
  const steps = [{ op: 'narrate', text: Object.keys(c.text)[0] }];
  c.reactions = { ...c.reactions, [`${f.prefix}:reaction/more`]: { key: 'more', on, steps } };
  for (const at of [c.manifest.requires, c.lock]) at.capabilities.reaction = 1;
};
const choose = ({ run, view }: Play, choice_id: string, more: object = {}) =>
  run('choose', [], { continuation_id: view().choice.continuation_id, choice_id, ...more });

// Breaks: an eaten thing's line in another wording read as no meal's, or a rule's line after it.
test('eaten', () =>
  varied(
    showcase,
    'narration.eat_loaf',
    (c) =>
      adds(showcase, c, { event: 'status_applied', status: showcase.ref('status', 'well_fed') }),
    ({ run, id }) => {
      run('take', [id('item/loaf')]);
      return run('consume', [id('item/loaf')]);
    },
    { lines: 3 }, // its own, the status's, the rule's
  ));

/** To the sphinx's riddle, answered `answer`. */
const riddled = (p: Play, answer: string) => {
  p.run('lantern');
  p.run('take', [p.id('item/lantern')]);
  p.run('riddle', [p.id('npc/sphinx')]);
  return choose(p, 'answer', { answer });
};
// Breaks: an answer's reply in another wording read as no answer's, or a rule's line after it.
test('answered', () =>
  varied(
    sphinx as unknown as Fixture,
    'narration.riddle.answer',
    (c) =>
      adds(sphinx as unknown as Fixture, c, {
        event: 'fact_changed',
        fact: sphinx.ref('fact', 'riddle_solved'),
      }),
    (p) => riddled(p, 'tide'),
    { lines: 2 },
  ));

// Breaks: a reply that varies by a condition too, told in another wording, read as no answer's.
test('answered with a reply of its own', () =>
  varied(
    sphinx as unknown as Fixture,
    'npc.sphinx.room',
    (c) => {
      const met = { op: 'quest_state', quest: sphinx.ref('quest', 'lantern'), state: 'active' };
      c.dialogues[`${sphinx.prefix}:dialogue/riddle`].choices.answer.narration_variants = [
        { when: met, description: 'npc.sphinx.room' },
      ];
      for (const at of [c.manifest.requires, c.lock]) at.capabilities.description_variant = 1;
    },
    (p) => riddled(p, 'tide'),
  ));

// Breaks: a wrong answer's line in another wording read as no riddle's.
test('answered wrong', () =>
  varied(
    sphinx as unknown as Fixture,
    'narration.riddle.wrong',
    () => {},
    (p) => riddled(p, 'diet'),
    { alone: true },
  ));

// Breaks: a bandage's line in another wording read as no bandage's.
test('bandaged', () =>
  varied(
    sampler,
    'narration.bandaged',
    (c) => {
      const [den, skill] = [sampler.ref('room', 'den'), sampler.ref('skill', 'bandage')];
      const text = Object.keys(c.text)[0];
      for (const at of [c.manifest.requires, c.lock]) at.capabilities.dialogue = 1;
      c.items[`${sampler.prefix}:item/bandage`].location = { in: 'room', room: den };
      c.npcs[`${sampler.prefix}:npc/teacher`] = {
        key: 'teacher',
        keywords: ['teacher'],
        name: text,
        description: text,
        room_line: text,
        room: den,
      };
      offers(sampler, c, 'learn', 'teacher', { steps: [{ op: 'skill.acquire', skill }] });
      const taught = {
        op: 'fact_compare',
        fact: sampler.ref('fact', 'skill_bandage'),
        equals: false,
      };
      c.dialogues[`${sampler.prefix}:dialogue/learn`].policy = taught;
      for (const npc of Object.values(c.npcs) as any[])
        if (npc.key === 'hound') npc.attack.chance = 100;
      c.world.combat.player_attack.chance = 0;
    },
    (p) => {
      p.run('learn', [p.id('npc/teacher')]);
      choose(p, 'yes');
      p.run('take', [p.id('item/bandage')]);
      const hound = p
        .view()
        .entities.find((e: any) => e.actions?.some((a: any) => a.action_key === 'attack'));
      p.run('attack', [hound.id]);
      p.wait(3);
      return p.run('bandage', [p.id('item/bandage')], {
        effect_generation: p.view().bleeding.generation,
      });
    },
    { alone: true },
  ));
