// The Step tab's report: what the last step changed and which rules looked at it, per
// docs/design/story-tooling.md §D1. The facts come from the two views Build already
// holds (its last two `state` messages, no engine work); the quest and reaction rows are the explainer's
// (kernel/ts/play/why.ts), worded as Build's pages word them (mobile/app/author/build/reading.tsx).

/** The two views D1 compares: the Book's `state` before and after the step. */
export type Views = {
  facts?: readonly { row: string; key: string; value?: unknown; set?: boolean; start?: unknown }[];
};
/** An event of the rule's type, and whether it was of the room, thing or state the rule names. */
type Cause = { filters: Record<string, boolean> };
/** The explainer's report (why.ts `why`): `fired` and a leaf's `held` are delivery COUNTS, so 0 is
 * "did not" — never a boolean (kernel/ts/test/why.test.ts W1/W3 assert the numbers). */
export type Report = {
  ordinal: number;
  command: string;
  outcome: string;
  quests: { quest: string; state: string; outcome?: string }[]; // those the step moved
  reactions: { rule: string; causes: Cause[]; fired: number; when?: unknown }[];
};

/** A view's fact value: a declared default (`set: false`) is its default value, so setting a fact off
 * its default reads as a change from that default, not from unset. */
const held = (f: { value?: unknown; set?: boolean }) => f.value ?? null;

/** Facts whose value changed, before → after. A fact's row is a new one the first time it is set: it changed from its
 * `start`, its declared default. A new row without one is a new fact, not a change. */
export const changedFacts = (before: Views | undefined, after: Views | undefined) => {
  if (!before) return [];
  const had = new Map((before.facts ?? []).map((f) => [f.row, held(f)]));
  return (after?.facts ?? [])
    .filter((f) => had.has(f.row) || f.start !== undefined)
    .map((f) => ({ key: f.key, from: had.has(f.row) ? had.get(f.row) : f.start, to: held(f) }))
    .filter((f) => JSON.stringify(f.from) !== JSON.stringify(f.to));
};

/** The report's reactions that matched a trigger; the explainer lists every rule, matched or not. One of another
 * room was never asked its `when`, so its leaves' `held` say nothing of why it did not run. */
export const looked = (r: Report | undefined) =>
  (r?.reactions ?? []).filter((x) => x.causes.some((c) => Object.values(c.filters).every(Boolean)));

/** The two views of a step: the state before it and after it, keyed by the step it belongs to. */
export type Paired = { at?: string; before?: Views; after?: Views };

/**
 * Folds one `state` message into the pair. The Book posts on every update, so a message for the same
 * step is the same pair (a later render, not another step); a message at a new step moves after to before.
 */
export const pairViews = (seen: Paired, at: string, state: Views): Paired =>
  seen.at === at ? { ...seen, after: state } : { at, before: seen.after, after: state };
