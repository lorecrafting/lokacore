// The guard over Build's Adds (tests/adding.ts): a person.
// Ten files, so that they run at the same time.
import { guard } from '../tests/adding.ts';

guard('peopled', ['npc:npc_1', 'def:npcs/npc_1.json'], {
  'npcs: Attack, needs hit points, and fights in this game':
    'greyed: its page says what comes first',
  'npcs: Can be ridden, needs Riding in World settings': 'greyed: its page says what comes first',
  'npcs: Drops, needs fights in this game, and hit points that do not come back':
    'greyed: its page says what comes first',
  'npcs: Who can take what they hold, needs Stealing in World settings':
    'greyed: its page says what comes first',
  'npcs: Shop, needs the commerce module. Turn on':
    'it says that it needs an item the person holds and a pool that does not refill',
});
