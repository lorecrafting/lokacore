// The story as Build reads it (`Story`), and Trace (docs/design/editor-map-and-story-rulings.md S2): a
// trace's rows. No React here: tested from kernel/ts/test/author_story.test.ts.
import { reads } from './reads.ts';
import type { Edge } from './consequences.ts';
import type { FactUsage } from './fact_usage.ts';
import type { Triggers } from './scene_trigger.ts';
import type { MapRoom } from './map.ts';

export type { Edge };
/** The editor's one selection. */
export type Selection = { file?: string; kind: string; key: string };
const REF = /^[^@]+@[^:]+:([a-z_]+)\/(.+)$/; // a DefinitionRefString, kernel/ts/play/reach.ts
/** The selection of a /story node (`id@ver:kind/key`). */
export const fromRef = (ref: string): Selection | undefined => {
  const m = REF.exec(ref);
  return m ? { kind: m[1], key: m[2] } : undefined;
};
export type { FactUsage };
export type Todo = { file: string; words: number; placeholders: string[] };
export type Beat = {
  part: number;
  n: number;
  title?: string;
  status: string; // built, ~, missing or unreached
  missing?: string[];
  nodes: string[];
};
export type Outline = {
  parts: (string | null)[];
  beats: Beat[];
  unpaid: { seed: string; n: number }[];
  unseeded: { pays: string; n: number }[];
};
/** `at`: the ref of the thing it lives with, `area:<a>`, or '' (the Project panel). `from`: the file it is written in
 * when that is not its own (a behaviour's rule, a rule for every room of an area); `room`: the room such a copy is for. */
export type Home = { at: string; from?: string; room?: string; rule?: string; by?: string }; // home.ts `original`
/** A line to mend (mend.ts): in definition `at`, at `path`; `of`: what it is about, when that is not `at`. */
export type MendLine = { at: string; path: (string | number)[]; of?: string };
export type Mend = {
  rooms: string[]; // no way leads there, and nothing works from there out of sight
  dear: MendLine[]; // a price over the most anybody can hold
  ungiven: string[]; // a money the player starts without, that things cost and nothing gives
  loss: MendLine[]; // a thing a shop buys back for more than it asks
  endless: string[]; // the world's ending, that no rule brings
  unended: string[]; // the rules that end the story, where the player can get to what none of them waits for
  unsaid: string[]; // text keys nothing names
};
export type Story = {
  homes?: Record<string, Home>; // where each rule, action… lives (home.ts)
  hash: string;
  graph: { nodes: { ref: string; kind: string }[]; edges: Edge[] };
  report: {
    unreachable: Record<string, string[]>;
    behind_lock: { rooms: string[] };
    orphan_facts: { unused: string[]; write_only: string[]; read_only: string[] };
  };
  mend?: Mend; // what the reports find to mend (mend.ts)
  outline: Outline | { refused: string } | null;
  facts: FactUsage[]; // every declared fact and how it is used (fact_usage.ts)
  todo: Record<string, Todo[]>;
  diagnostics: Record<string, { code?: string; path?: string }[]>;
  files: Record<string, string>;
  bundled: Record<string, string>; // a bundle member's ref => its areas/<a>.json
  behaviours?: string[]; // each behaviour's file: no node of the graph holds one
  map: MapRoom[];
  words: Record<string, number>; // written words by node (Pacing)
  names: Record<string, string>; // written name by node, none for `~`
  choices: Record<string, number>; // choice count by dialogue (Knowledge)
  hidden: string[]; // hidden skills' keys
  unlinkable: Record<string, string>; // dialogue key => the keyword, quest or riddle no then enters
  shorts: string[]; // the short refs a beat may bind (story.ts resolve)
  triggers: Triggers; // what a modal scene may start on (scene_trigger.ts)
};

/** The kinds of the story (design section 4.1); Trace opens on the fact, quest and story point. */
export const KINDS =
  'quest story_point scene dialogue reaction action fact topic npc condition'.split(' ');
export const TRACED = new Set(['fact', 'quest', 'story_point', 'condition']);
/** The kinds Consequences opens on (C1): the nodes whose steps and choices write something. */
export const CONSEQUENCES = new Set(['dialogue', 'scene', 'reaction', 'story_point']);
const DASHED = new Set(['time_since']); // a read the clock settles, a hint (design 4.3)

export const outlineOf = (s: Story) => (s.outline && 'beats' in s.outline ? s.outline : undefined);
export type TraceRow = {
  label: string;
  ref?: string;
  key?: string;
  beat?: number;
  dashed?: boolean;
};
/** Trace (design 5d, lean): a fact's writers and readers with their beat and what nothing does; another kind's inbound links by op. */
export function trace(s: Story, ref: string): TraceRow[] {
  const beats = outlineOf(s)?.beats ?? [];
  const row = (label: string, e: Edge): TraceRow => ({
    label,
    ref: e.from,
    key: fromRef(e.from)?.key ?? e.from,
    beat: beats.find((b) => b.nodes.includes(e.from))?.n,
    ...(DASHED.has(e.op ?? '') && { dashed: true }),
  });
  // one row per node and role: a dialogue that sets the fact in two choices is one writer
  const into = s.graph.edges.filter(
    (e, i, all) =>
      e.to === ref &&
      all.findIndex(
        (x) => x.to === ref && x.from === e.from && x.op === e.op && x.set === e.set,
      ) === i,
  );
  if (fromRef(ref)?.kind !== 'fact') return into.map((e) => row(e.op ?? 'used at', e));
  const o = s.report.orphan_facts;
  const never = (
    [
      [o.read_only, 'never set'],
      [o.write_only, 'never read'],
      [o.unused, 'unused'],
    ] as const
  ).flatMap(([facts, label]) => (facts.includes(ref) ? [{ label }] : []));
  const read = (e: Edge) => reads(!!e.set, fromRef(e.from)?.kind);
  return [
    ...never,
    ...into.filter((e) => e.set).map((e) => row('set at', e)),
    ...into.filter(read).map((e) => row('read at', e)),
  ];
}
