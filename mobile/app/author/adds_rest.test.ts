// The guard over Build's Adds (tests/adding.ts): a room, an area, a pool, a topic, the facts and Project.
// Ten files, so that they run at the same time.
import { guard } from '../tests/adding.ts';

guard('peopled', [
  'room:room_1',
  'def:resources.json',
  'def:topics/topic_1.json',
  'def:areas/area_1/rooms/area_1.json',
  'facts',
  'contents',
]);
