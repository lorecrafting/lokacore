// The Flow walk's lanes and filters (docs/design/editor-map-and-story-rulings.md S3): which kinds are
// nodes and which nodes a filter keeps. No React; tested from kernel/ts/test/author_flowwalk.test.ts.
import { fromRef, type Story } from './storylist.ts';

/** Design 5a's lanes in order. */
const LANES = [
  { lane: 'story', kinds: ['story_point', 'chapter'] },
  { lane: 'quest', kinds: ['quest'] },
  { lane: 'dialogue', kinds: ['dialogue', 'scene'] },
  { lane: 'reaction', kinds: ['reaction', 'action'] },
  { lane: 'fact', kinds: ['fact', 'topic'] },
  { lane: 'condition', kinds: ['condition'] },
];
const LANE = new Map(LANES.flatMap((l) => l.kinds.map((k) => [k, l])));
export const laneOf = (ref: string) => LANE.get(fromRef(ref)?.kind ?? '');

export type FlowState = { filters?: string[] };

/** The filter popover's toggles: a lane id hides its lane; the other two keep only their nodes. */
export const FILTERS = [...LANES.map((l) => l.lane), 'needs words', 'potential problems'];
const todoOf = (s: Story, ref: string) =>
  (s.todo[ref] ?? []).reduce((n, t) => n + t.placeholders.length, 0);
const problem = (s: Story, off: Set<string>, ref: string) => {
  const o = s.report.orphan_facts;
  const orphan = [o.unused, o.write_only, o.read_only].some((f) => f.includes(ref));
  return !!s.diagnostics[ref]?.length || off.has(ref) || orphan;
};

// The nodes the filters keep, among the lane kinds.
export function shownOf(s: Story, st: FlowState, all: string[]) {
  const off = new Set(Object.values(s.report.unreachable).flat());
  const f = new Set(st.filters ?? []);
  return all.filter(
    (r) =>
      !f.has(laneOf(r)!.lane) &&
      (!f.has('needs words') || todoOf(s, r) > 0) &&
      (!f.has('potential problems') || problem(s, off, r)),
  );
}
