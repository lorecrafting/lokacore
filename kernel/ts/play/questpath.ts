// How a quest is lived (docs/design/build-open-page.md, The editors: Quest; slice 9): what starts it, what brings about each
// of its endings, what fails it and what answers it, read from the compiled game. Each is a thing with a home of its own.
import type { Obj } from '../src/content/cartridge_refs.ts';
import { refString } from '../src/runtime/decision.ts';

/** A thing that acts on the quest: its ref; the answer, where it is a conversation's; the rule's event, where a rule's. */
export type Way = { ref: string; answer?: string };
/** `own`: the engine brings it about itself: the time limit, or a patrol's or expedition's last step. */
export type Ending = { outcome: string; by: Way[]; own?: true };
export type QuestPath = {
  offer?: string; // who or what the quest's own offer stands on: a person's ref, or a room's detail's room
  starts: Way[];
  endings: Ending[]; // by the engine's order of what ends it, each outcome once
  failures: Ending[];
  after: Way[]; // the rules that answer its start, end or failure
};
type Made = Record<string, Obj>;
type Ref = Parameters<typeof refString>[0];

const made = (c: Obj, section: string) => Object.entries((c[section] ?? {}) as Made);
const is = (v: unknown, ref: string) =>
  !!v && typeof v === 'object' && 'cartridge_id' in v && refString(v as Ref) === ref;

/** Adds way `by` to `outcome` in `to`; none: the engine's own. */
function add(to: Ending[], outcome: unknown, by?: Way) {
  const key = String(outcome);
  let at = to.find((e) => e.outcome === key);
  if (!at) to.push((at = { outcome: key, by: [] }));
  if (!by) at.own = true;
  else if (!at.by.some((w) => w.ref === by.ref && w.answer === by.answer)) at.by.push(by);
}

/** The conversations: an answer that accepts the quest starts it; in the quest's own, each answer's key is an ending. */
function talks(c: Obj, ref: string, path: QuestPath) {
  for (const [talk, d] of made(c, 'dialogues'))
    for (const [answer, o] of Object.entries((d.choices ?? {}) as Made)) {
      if (is(o.accept, ref)) path.starts.push({ ref: talk, answer });
      if (is(d.quest, ref)) add(path.endings, answer, { ref: talk, answer });
    }
}
const EVENTS = ['quest_activated', 'quest_resolved', 'quest_failed'];
/** The steps of rules and actions, and what a rule waits for. */
function steps(c: Obj, ref: string, path: QuestPath) {
  const acts = made(c, 'scripted_actions').flatMap(([by, a]) =>
    Object.values((a.outcomes ?? {}) as Made).map((o) => [by, (o.steps ?? []) as Obj[]] as const),
  );
  const rules = made(c, 'reactions').map(([by, r]) => [by, (r.steps ?? []) as Obj[]] as const);
  for (const [by, all] of [...rules, ...acts])
    for (const s of all) {
      if (!is(s.quest, ref)) continue;
      if (s.op === 'quest.activate') path.starts.push({ ref: by });
      if (s.op === 'quest.resolve') add(path.endings, s.outcome, { ref: by });
      if (s.op === 'quest.fail') add(path.failures, s.outcome, { ref: by });
    }
  for (const [by, r] of made(c, 'reactions')) {
    const on = (r.on ?? {}) as Obj;
    if (EVENTS.includes(on.event as string) && is(on.quest, ref)) path.after.push({ ref: by });
  }
}
/** A dream starts its quest at the rest that brings it and ends it at its own end. */
function scenes(c: Obj, ref: string, path: QuestPath) {
  for (const [by, s] of made(c, 'scenes')) {
    const rest = ((s.on ?? {}) as Obj).rest as Obj | undefined;
    if (is(rest?.quest, ref)) path.starts.push({ ref: by });
    const end = (s.on_end ?? {}) as Obj;
    if (is(end.quest, ref)) add(path.endings, end.outcome, { ref: by });
  }
}

/** What starts, ends and fails quest `ref` of compiled game `c`; none for one it does not hold. */
export function questPath(c: Obj, ref: string): QuestPath | undefined {
  const q = ((c.quests ?? {}) as Made)[ref];
  if (!q) return undefined;
  const path: QuestPath = { starts: [], endings: [], failures: [], after: [] };
  const target = ((q.offer as Obj | undefined)?.target ?? {}) as Obj;
  const on = target.npc ?? target.room;
  if (on) path.offer = refString(on as Ref);
  talks(c, ref, path);
  steps(c, ref, path);
  scenes(c, ref, path);
  const late = (q.deadline as Obj | undefined)?.outcome;
  if (late !== undefined) add(path.failures, late);
  const begin = ((q.expedition as Obj | undefined)?.actions as Obj | undefined)?.start;
  for (const [by] of made(c, 'actions'))
    if (begin && by.endsWith(`/${begin}`)) path.starts.push({ ref: by });
  if (q.patrol || q.expedition) add(path.endings, 'completed'); // patrol/sequence.ts, expedition/sequence.ts
  return path;
}
