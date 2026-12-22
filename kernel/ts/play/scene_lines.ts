// A scene file's value lines (docs/rnd/gui-editor-design-2026-11-04.md §4.4) and what each may
// pick (POST /set, scene_card.ts); no node:fs, Build reads it.
import { choices } from './card.ts';

// the trimmed line scene_files.ex reads as `npc: `, `with: ` or `then: `; its indent and end kept
export const VALUE = /^(\s*(npc|with|then): )([a-z0-9_]+)(\s*)$/;
export type Verb = 'npc' | 'with' | 'then';
type Nodes = { ref: string; kind: string }[];

/** The keys a value line's verb picks, the card's and POST /set's alike, from the last good compile:
 * its NPCs; or each dialogue a then can enter (not `unlinkable`, dialogue_links.ex:387-394) and `end`. */
export const picks = (verb: Verb, nodes: Nodes, unlinkable: Record<string, string> = {}) =>
  verb === 'then'
    ? [...choices('dialogue', nodes).filter((k) => !Object.hasOwn(unlinkable, k)), 'end']
    : choices('npc', nodes);
