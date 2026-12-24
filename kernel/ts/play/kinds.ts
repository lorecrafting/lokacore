// The Project panel's groups (docs/design/build-open-page.md, Project; slice 10): every kind of thing a world holds, by
// what the author is making, each with its plain name. A kind is a folder New writes in (new.json) and the graph's kind.
import { nodeOf } from './keys.ts';
import NEW from './new.json' with { type: 'json' };

/** `dir` New's name for it; `node` the graph's; `one` and `many` the author's. */
export type Kind = { dir: string; node: string; one: string; many: string };
const kind = (dir: string, one: string, many = `${one}s`, node = nodeOf(dir)): Kind => ({
  dir,
  node,
  one,
  many,
});
export const GROUPS: [string, Kind[]][] = [
  ['Story', [kind('outline', 'outline')]],
  [
    'Places',
    [
      kind('rooms', 'room'),
      kind('areas', 'area', 'areas', 'area'),
      kind('barriers', 'door'),
      kind('structures', 'building'),
      kind('transports', 'transport'),
      kind('layout', 'map layout'),
    ],
  ],
  ['People', [kind('npcs', 'person', 'people'), kind('populations', 'spawn')]],
  ['Items', [kind('items', 'item'), kind('liquids', 'liquid')]],
  ['Conversations', [kind('dialogues', 'conversation')]],
  [
    'Quests and cutscenes',
    [
      kind('quests', 'quest'),
      kind('cutscene', 'cutscene'),
      kind('story_points', 'story point'), // a quest's own: no New
    ],
  ],
  [
    'Rules',
    [
      kind('reactions', 'rule'),
      kind('behaviours', 'behaviour'),
      kind('services', 'service'),
      kind('replenish', 'restock'),
      kind('conditions', 'named condition'), // no New makes one
    ],
  ],
  [
    'Actions',
    [
      kind('actions', 'action'),
      kind('spell', 'spell', 'spells', 'spell'), // an action cast by a word (things.ts tells them apart)
      kind('skills', 'skill'),
      kind('emotes', 'emote'),
    ],
  ],
  ['Effects', [kind('statuses', 'status', 'statuses'), kind('bleeds', 'bleed')]],
  ['Facts and topics', [kind('facts', 'fact'), kind('topics', 'topic')]],
  [
    'World',
    [kind('attributes', 'attribute'), kind('resources', 'pool'), kind('text', 'text', 'texts')],
  ],
];
export const KINDS = GROUPS.flatMap(([, kinds]) => kinds);
/** Whether New makes `kind`. */
export const makes = (k: Kind) => NEW.includes(k.dir);
