// The guard over Build's Adds (tests/adding.ts): an area in one file, what it holds, and a template.
// Ten files, so that they run at the same time.
import { guard } from '../tests/adding.ts';

guard('bundled', ['def:areas/village.json', 'npc:smith', 'item:mug', 'def:npcs/wild.json'], {
  'npcs: Immunities': 'the world has no status to name',
  'npcs: Which services': 'the world has no service to name',
});
