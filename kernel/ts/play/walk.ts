// What one seeded random walk reaches and whether it breaks (docs/design/story-tooling.md §2b W1),
// split from roam.ts to keep both files under the size limit.
import type { Cartridge } from '../src/index.ts';
import { refString } from '../src/runtime/decision.ts';
import { gen, type Gen } from '../test/sim.ts';
import type { Step } from '../../../mobile/app/author/place.ts';
import type { Intent } from '../../../mobile/packages/game-view/session.ts';
import type { Bundled } from '../../../mobile/authority/local-story/session.ts';
import { opened, stuck, thrown, type Opened, type Sent } from './breaks.ts';

const MARK = /^coverage\.m(\d+)$/;

/** What one seeded walk reached, and whether it broke: `at` is the press, counted from 1. */
export type Run = {
  seed: number;
  presses: number;
  steps: Step[];
  reactions: string[];
  choices: string[];
  quests: string[];
  scenes: string[];
  points: string[];
  broke?: { at: number; why: string };
};

/** The host clock between two presses, in real milliseconds: a moment, or once in a while a long wait. */
const MOMENT = 3_000;
const LONG = 600_000;
const LONG_ODDS = 50;
const MOVE_ODDS = 5;
/** The save is closed and opened again after this many presses. */
export const REOPEN_EVERY = 25;

/** One seeded walk of `presses` presses; the marker keys and rows it reached, or the press it broke at. */
export function walk(open: Opened, seed: number, presses: number): Run {
  const g = gen(seed);
  const run: Run = {
    seed,
    presses: 0,
    steps: [],
    reactions: [],
    choices: [],
    quests: [],
    scenes: [],
    points: [],
  };
  const seen = {
    reactions: new Set<string>(),
    choices: new Set<string>(),
    quests: new Set<string>(),
    scenes: new Set<string>(),
    points: new Set<string>(),
  };
  let why: string | undefined;
  try {
    while (!why && run.presses < presses && !open.view().closed) why = oneStep(run, open, seen, g);
  } catch (e) {
    why = thrown(e);
  } finally {
    open.close();
  }
  if (why) run.broke = { at: run.presses, why };
  return done(run, seen);
}

/** One turn of the walk: time passes, one button is pressed, and now and then the save is reopened.
 * Returns why the walk breaks here. */
function oneStep(run: Run, open: Opened, seen: Record<string, Set<string>>, g: Gen) {
  const send = (step: Step) => {
    run.steps.push(step); // before it is sent: a step that throws is the path's last
    return open.send(step);
  };
  const waited = send({ advance: g.int(LONG_ODDS) ? g.int(MOMENT) : LONG });
  if (waited.why) return waited.why;
  const view = open.view();
  if (view.closed) return undefined;
  if (view.scene) seen.scenes!.add(refString(view.scene.scene));
  const offered = open.offered();
  if (!offered.length) return send({ advance: LONG }).why ?? stuck(open);
  run.presses++;
  const { why, decision } = send({ intent: chosen(offered, run, g) });
  if (why) return why;
  record(open, seen, decision, view.choice);
  return run.presses % REOPEN_EVERY ? undefined : open.reopen();
}

/** A button of one kind of action: often a way out, else as often the kind pressed least as any. By
 * kind, because a page has a Look and an Ask where for everyone, and one way to start a quest. */
function chosen(offered: Intent[], run: Run, g: Gen): Intent {
  const times = (kind: string) =>
    run.steps.filter((s) => 'intent' in s && s.intent.action_key === kind).length;
  const all: string[] = [...new Set(offered.map((o) => o.action_key))];
  const least = Math.min(...all.map(times));
  const kind =
    all.includes('move') && !g.int(MOVE_ODDS)
      ? 'move'
      : g.pick(g.int(2) ? all.filter((k) => times(k) === least) : all);
  return g.pick(offered.filter((o) => o.action_key === kind));
}

/** What an accepted step reached, folded into the sets the report counts. */
function record(
  open: Opened,
  seen: Record<string, Set<string>>,
  decision: Sent['decision'],
  row: { continuation_id: string } | undefined,
) {
  for (const said of decision?.narration ?? [])
    if (MARK.test(said.key)) seen.reactions!.add(said.key);
  for (const { payload: p } of decision?.events ?? []) {
    if (p.type === 'quest_resolved') seen.quests!.add(refString(p.quest));
    if (p.type === 'story_point_reached') seen.points!.add(refString(p.story_point));
    if (p.type !== 'choice_resolved' || row === undefined) continue;
    const dialogue = open.game().dialogueOf(row.continuation_id);
    if (dialogue !== undefined) seen.choices!.add(`${dialogue}#${p.choice_id}`);
  }
}

/** The run with what it saw folded in as sorted arrays. */
function done(run: Run, seen: Record<string, Set<string>>) {
  return {
    ...run,
    reactions: [...seen.reactions!],
    choices: [...seen.choices!],
    quests: [...seen.quests!],
    scenes: [...seen.scenes!],
    points: [...seen.points!],
  };
}

/** Every seeded walk of one compiled cartridge, seeded `seed .. seed + runs - 1`. */
export function roamBytes(
  bytes: Bundled,
  content: { cartridge: Cartridge; marked: Cartridge },
  seed: number,
  runs: number,
  steps: number,
) {
  const started = Date.now();
  const walked = Array.from({ length: runs }, (_, i) => walk(opened(bytes), seed + i, steps));
  const { never, choices, everyChoice } = gathered(walked, content);
  return {
    milliseconds: Date.now() - started,
    broke: walked
      .filter((r): r is Run & { broke: { at: number; why: string } } => r.broke !== undefined)
      .map((r) => ({ seed: r.seed, at: r.broke.at, why: r.broke.why, steps: r.steps })),
    never: {
      reactions: never,
      choices: everyChoice.filter((x) => !choices.includes(x)),
      quests: Object.keys(content.cartridge.quests ?? {})
        .filter((q) => !walked.some((r) => r.quests.includes(q)))
        .sort(),
      scenes: Object.keys(content.cartridge.scenes ?? {})
        .filter((sc) => !walked.some((r) => r.scenes.includes(sc)))
        .sort(),
      story_points: Object.keys(content.cartridge.story_points ?? {})
        .filter((sp) => !walked.some((r) => r.points.includes(sp)))
        .sort(),
    },
    reached: {
      reactions: tally(walked.flatMap((r) => r.reactions.map((k) => ruleOf(content, k)))),
      choices: tally(choices),
      quests: tally(walked.flatMap((r) => r.quests)),
      scenes: tally(walked.flatMap((r) => r.scenes)),
      story_points: tally(walked.flatMap((r) => r.points)),
    },
    runsWalked: walked,
  };
}

/** What no walk reached, and every row a walk did, from the walks' own records. */
function gathered(walked: Run[], content: { cartridge: Cartridge; marked: Cartridge }) {
  const hit = new Set(walked.flatMap((r) => r.reactions.map((k) => ruleOf(content, k) ?? '')));
  const never = Object.keys(content.cartridge.reactions ?? {})
    .filter((r) => !hit.has(r))
    .sort();
  const everyChoice = Object.entries(content.cartridge.dialogues ?? {})
    .flatMap(([d, def]) => Object.keys(def.choices).map((ch) => `${d}#${ch}`))
    .sort();
  const bare = new Map(
    Object.keys(content.cartridge.dialogues ?? {}).map((ref) => [ref.split('/').pop()!, ref]),
  );
  const choices = walked.flatMap((r) =>
    r.choices.map((c) => {
      const [d, ch] = c.split('#');
      return `${bare.get(d!) ?? d!}#${ch}`;
    }),
  );
  return { never, choices, everyChoice };
}

/** A marker key back to the reaction it marks, or the marker itself when no rule owns it. */
const ruleOf = (
  content: { cartridge: Cartridge; marked: Cartridge },
  key: string,
): string | undefined => {
  const i = Number(MARK.exec(key)?.[1] ?? NaN);
  return Object.keys(content.cartridge.reactions ?? {})[i];
};

/** How often each key was reached, in key order. */
function tally(keys: (string | undefined)[]) {
  const at: Record<string, number> = {};
  for (const k of keys) if (k !== undefined) at[k] = (at[k] ?? 0) + 1;
  return Object.fromEntries(Object.entries(at).sort(([a], [b]) => (a < b ? -1 : 1)));
}
