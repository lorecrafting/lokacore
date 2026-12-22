// A Story model from refs and edges, for the Flow walk (kernel/ts/test/author_flowwalk.test.ts).
import type { Edge, Story } from '../play/storylist.ts';

export const ref = (kind: string, key: string) => `demo@1:${kind}/${key}`;
export const model = (refs: string[], edges: Edge[]): Story => ({
  hash: 'h',
  graph: { nodes: refs.map((r) => ({ ref: r, kind: r.split(':')[1]!.split('/')[0]! })), edges },
  report: {
    unreachable: {},
    behind_lock: { rooms: [] },
    orphan_facts: { unused: [], write_only: [], read_only: [] },
  },
  outline: null,
  todo: {},
  diagnostics: {},
  map: [],
  facts: [],
  words: {},
  names: {},
  choices: {},
  hidden: [],
  unlinkable: {},
  files: {},
  bundled: {},
  shorts: [],
  triggers: { points: {}, actions: {}, taken: {}, named: {}, areas: {}, beds: [] },
});
