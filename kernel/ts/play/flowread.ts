// What the Flow walk reads for a fact (kernel/ts/play/flowwalk.ts). No React; tested from
// kernel/ts/test/author_flowwalk.test.ts.
import { reads } from './reads.ts';
import { laneOf } from './flow.ts';
import { fromRef, type Story } from './storylist.ts';

/** A followed fact with its setters and its readers (Trace's rule). */
export function followed(s: Story, fact: string) {
  const into = s.graph.edges.filter((e) => e.to === fact && laneOf(e.from));
  const setters = into.filter((e) => e.set).map((e) => e.from);
  const readers = into.filter((e) => reads(!!e.set, fromRef(e.from)?.kind)).map((e) => e.from);
  return new Set([fact, ...setters, ...readers]);
}
