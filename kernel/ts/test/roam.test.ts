// roam (docs/design/story-tooling.md §2b W1): a random player over the real authority reports what no
// run reached, and a run that breaks writes a checkpoint `bin/loka check` then guards.
// scene_sampler keeps the arithmetic hand-checkable: two reactions (one behind a take, one behind a
// dialogue answer only available while the lantern is held), one quest, two scenes.
import assert from 'node:assert/strict';
import { cpSync, mkdirSync, readFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { basename, join, resolve } from 'node:path';
import { after, test } from 'node:test';
import { opened, shrinkSteps, stuck } from '../play/breaks.ts';
import { REOPEN_EVERY, walk } from '../play/walk.ts';
import { roam, roamArtifact, writeBreaks } from '../play/roam.ts';
import type { ActionInput, GameView, Key } from '../src/contracts.gen.ts';
import { encode, hash } from '../src/foundation/canonical.ts';
import type { Step } from '../../../mobile/app/author/place.ts';
import type { Bundled } from '../../../mobile/authority/local-story/session.ts';
import { compiled } from '../play/compiled.ts';
import { replayed } from '../play/checkpoints.ts';

const root = resolve(import.meta.dirname, '../../..');
const dir = mkdtempSync(join(tmpdir(), 'loka-roam-'));
after(() => rmSync(dir, { recursive: true, force: true }));
const src = join(dir, 'src');
cpSync(join(root, 'cartridges/scene_sampler'), src, { recursive: true });

test('random play of this cartridge reaches everything, so nothing is reported never', () => {
  // 40 runs: `carry` and `leave` are an even split at the dialogue, and only `carry` runs the scene.
  const report = roam(src, { runs: 40, steps: 40, seed: 3 });
  assert.deepEqual(report.broke, [], 'a random player of a valid cartridge breaks nothing');
  assert.deepEqual(report.never.reactions, [], 'both reactions are reachable');
  assert.deepEqual(report.never.quests, [], 'the quest is activated and resolved');
  assert.deepEqual(report.never.scenes, [], 'both scenes run');
  assert.deepEqual(report.never.choices, [], 'the held-lantern answer is reached');
  // Every kind is tallied, and a tally only counts what was reached: a report that lists a ref as
  // never reached and also gives it a hit count contradicts itself.
  assert.ok(Object.keys(report.reached.choices).length > 0, 'reached choices are tallied');
  for (const missed of report.never.choices)
    assert.equal(report.reached.choices[missed], undefined, `${missed} is never reached`);
  for (const counts of Object.values(report.reached))
    assert.ok(
      Object.values(counts).every((n) => n > 0),
      'a hit count is positive',
    );
});

test('a reaction no step can reach is reported by name, not passed over', () => {
  // `search_plan` changes only when Bram's dialogue resolves, and `bell_heard` only becomes true when
  // the scene that resolution starts has ended — so this rule can never fire.
  writeFileSync(
    join(src, 'reactions/unreachable.json'),
    JSON.stringify({
      on: { event: 'fact_changed', fact: 'search_plan' },
      when: { op: 'fact_compare', fact: 'bell_heard', equals: true },
      steps: [{ op: 'fact.assign', fact: 'bell_heard', value: true }],
    }),
  );
  const report = roam(src, { runs: 40, steps: 40, seed: 3 });
  assert.ok(
    report.never.reactions.map((r) => r.split('/').pop()).includes('unreachable'),
    'the unreachable rule is named',
  );
});

// scene_sampler where coming back to the landing runs a rule that writes more than one proposal may
// hold, at once or `after` a while on a clock that runs: no compiler can see it, only play faults on it.
function flooded(after?: number): Bundled {
  const c = JSON.parse((compiled(src) as Bundled).canonical);
  const { id: cartridge_id, version: cartridge_version } = c.manifest;
  const ref = (kind: string, key: string) => ({ cartridge_id, cartridge_version, kind, key });
  const fact = ref('fact', 'bell_heard');
  if (after)
    c.manifest.time_policy = { profile: 'real_elapsed', rate: 50, recap_after_minutes: 30 };
  c.reactions[`${cartridge_id}@${cartridge_version}:reaction/flood`] = {
    key: 'flood',
    on: { event: 'entity_entered_room', room: ref('room', 'ferry_landing') },
    ...(after && { after }),
    steps: Array.from({ length: 5000 }, (_, i) => ({ op: 'fact.assign', fact, value: !(i % 2) })),
  };
  return { canonical: encode(c), sha256: hash(c) };
}

// Breaks: a press on offer that faults, or time that stops, is passed over as ordinary play; or the
// checkpoint loses the steps the break needs, and then guards nothing.
for (const [what, after, needed] of [
  ['a press that faults', undefined, ['move north', 'move south']],
  ['a tick that faults', 1, ['move north', 'move south', 'time']],
] as const)
  test(`${what} ends the run, and its checkpoint is the steps that lead to it`, () => {
    const out = roamArtifact(flooded(after), { runs: 1, steps: 60, seed: 2 });
    const [broke] = out.broke;
    assert.ok(broke, 'the run breaks');
    const steps = shrinkSteps(out.bytes, broke.steps)!;
    const words = steps.map((s) =>
      'intent' in s ? `${s.intent.action_key} ${s.intent.input.direction ?? ''}` : 'time',
    );
    assert.deepEqual(words, needed);
    assert.match(replayed(out.bytes, steps) ?? 'accepted', /fault/, 'bin/loka check sees it too');
  });

// Breaks: a page with no button left passes for a run that ended; or one with a button waits, or is stuck.
test('a page with nothing to press, however long the wait, is a break', () => {
  const none = { ...opened(compiled(src) as Bundled), offered: () => [] };
  const { broke } = walk(none, 1, 10);
  assert.deepEqual(broke, { at: 0, why: 'nothing to press, and time changes nothing' });
  const one = opened(compiled(src) as Bundled);
  const waited = () => ({ why: 'waited' });
  assert.equal(stuck({ ...one, offered: () => one.offered().slice(0, 1) }, waited), undefined);
  // Break: the wait is not made, and a page whose button comes with time is called stuck.
  let late = false;
  const wait = () => ((late = true), {});
  assert.equal(stuck({ ...one, offered: () => (late ? one.offered() : []) }, wait), undefined);
  one.close();
});

// Break: a story that ends while time passes gets one more press, which nothing may accept.
test('a story that ends while time passes ends the run', () => {
  const game = opened(compiled(src) as Bundled);
  let ended = false;
  const view = (): GameView => ({ ...game.view(), ...(ended && { closed: { afterword: [] } }) });
  const send = () => ((ended = true), {});
  const run = walk({ ...game, view, send }, 1, 10);
  assert.deepEqual([run.presses, run.broke], [0, undefined]);
});

// Breaks: a save that no longer opens, or opens as another game, passes for play; or the walk never
// reopens it.
test('a save that does not reopen as it was is a break', () => {
  const bytes = { ...(compiled(src) as Bundled) };
  const open = opened(bytes);
  const entities = open.game().world().entities as Record<string, unknown>;
  const [first] = Object.keys(entities);
  const moved = entities[first!];
  delete entities[first!];
  entities[first!] = moved;
  assert.match(open.reopen() ?? 'the same', /^the reopened game differs in .*entity_order$/);
  assert.equal(open.reopen(), undefined, 'an untouched game reopens as it was');
  bytes.sha256 = '0'.repeat(64);
  assert.match(open.reopen() ?? 'opened', /^the save does not reopen: /);
  open.close();
  const other = { ...opened(compiled(src) as Bundled), reopen: () => 'another game' };
  assert.equal(walk(other, 2, REOPEN_EVERY).broke?.why, 'another game');
});

// Breaks: a throw is no break to the shrinker, so its checkpoint is never written; or a press that is
// not on its page is judged as one that was.
test('a step that throws is kept, and one that is not on offer is no break', () => {
  const bytes = compiled(src) as Bundled;
  const move = (input: ActionInput): Step => ({
    intent: { action_key: 'move' as Key, target_ids: [], input },
  });
  const throws = move({ cursor: NaN }); // no canonical text
  assert.deepEqual(shrinkSteps(bytes, [{ advance: 1 }, throws]), [throws]);
  assert.equal(shrinkSteps(bytes, [move({ direction: 'nowhere' as Key })]), undefined);
});

// Breaks: a path that does not break when replayed is written as a checkpoint that guards nothing; or
// every run that broke for one reason is shrunk and written.
test('a break writes one checkpoint for its reason, and none when its steps do not break', () => {
  const out = roamArtifact(flooded(), { runs: 1, steps: 60, seed: 2 });
  const [broke] = out.broke;
  const broken = (seed: number, more = {}) => ({ ...broke!, seed, ...more });
  const unbroken = broken(903, { why: 'another reason', steps: [{ advance: 1 }] });
  const written = writeBreaks(src, { ...out, broke: [broken(901), broken(902), unbroken] });
  assert.deepEqual(
    written.map((path) => basename(path)),
    ['roam-901.json'],
  );
});

test('a break of a seed an author already checkpointed does not overwrite that file', () => {
  // The author may keep a checkpoint of the same seed on purpose; roam must leave it alone.
  const report = roam(src, { runs: 1, steps: 20, seed: 7 });
  mkdirSync(join(src, 'checkpoints'), { recursive: true });
  const authored = join(src, 'checkpoints', 'roam-4242.json');
  writeFileSync(authored, JSON.stringify({ steps: [{ note: 'authored' }] }));
  const breaking = {
    seed: 4242,
    at: 3,
    why: 'fault state_corrupt',
    steps: report.runsWalked[0]!.steps,
  };
  assert.deepEqual(writeBreaks(src, { ...report, broke: [breaking] }), [], 'nothing is written');
  assert.match(readFileSync(authored, 'utf8'), /authored/, 'the author file is untouched');
});

test('a choice gated on a fact random play never sets is reported under never.choices', () => {
  // The spec's sensitivity case, as a content change and not a kernel fault: adding a choice behind a
  // fact the walk cannot set is a real authoring mistake, and the report must name the ref.
  const bram = JSON.parse(readFileSync(join(src, 'dialogues', 'bram.json'), 'utf8')) as {
    choices: Record<string, unknown>;
  };
  bram.choices.gated = {
    label: 'dialogue.bram.carry',
    narration: 'narration.bram.carry',
    policy: { op: 'fact_compare', fact: 'bell_heard', equals: true },
  };
  writeFileSync(join(src, 'dialogues', 'bram.json'), JSON.stringify(bram));
  const report = roam(src, { runs: 3, steps: 20, seed: 1 });
  assert.ok(
    report.never.choices.some((c) => c.endsWith('dialogue/bram#gated')),
    'a choice no press reaches is named by its ref, not passed over',
  );
});

test('a report names the cartridge, run count and seed it measured', () => {
  const report = roam(src, { runs: 2, steps: 15, seed: 11 });
  assert.match(report.cartridge, /^scene_sampler@/);
  assert.equal(report.runs, 2);
  assert.equal(report.seed, 11);
});

test('the steps a run records replay through the same check `bin/loka check` uses', () => {
  // A written checkpoint is only worth writing if its steps are the shape replay reads: this is the
  // property the break path depends on, and it fails if a run records anything replay cannot follow.
  const report = roam(src, { runs: 1, steps: 30, seed: 7 });
  const raw = compiled(resolve(src));
  if (typeof raw === 'string') assert.fail(raw);
  const bundled = { canonical: raw.canonical, sha256: raw.sha256 };
  assert.equal(
    replayed(bundled, report.runsWalked[0]!.steps),
    undefined,
    'the recorded path is accepted',
  );
});
