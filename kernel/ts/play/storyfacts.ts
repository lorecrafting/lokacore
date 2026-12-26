// A fact's reachable range (docs/design/story-tooling.md W4). Tested from
// kernel/ts/test/author_facts.test.ts.
import type { FactUsage } from './fact_usage.ts';

/** W4's reachable range, as `min..max`. The ceiling is L2a's sum (`lib/loka/content/lint_facts.ex`:
 * the default plus every positive `fact.adjust`); L2a computes **no floor**, so the floor is the
 * fact's declared `minimum` and nothing is invented from negative adjusts. A fact lacking either
 * side renders empty, which is honest: an unbounded int has no range to show. */
export const range = (f: FactUsage): string =>
  f.value_type.type === 'int' && f.value_type.minimum !== undefined
    ? `${f.value_type.minimum}..${f.reach}`
    : '';
