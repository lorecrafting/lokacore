// The guard over Build's Adds (tests/adding.ts): an item.
// Ten files, so that they run at the same time.
import { guard } from '../tests/adding.ts';

guard('peopled', ['item:item_1', 'def:items/item_1.json'], {
  'items: Block chance (%), needs Worn on set to off_hand, and fights that can block':
    'greyed: its page says what comes first',
  'items: Bonuses while worn, needs Worn on': 'greyed: its page says what comes first',
  'items: Identified if, needs Bonuses while worn': 'greyed: its page says what comes first',
  'items: Intended level, needs Bonuses while worn': 'greyed: its page says what comes first',
  'items: Lid, needs Holds items': 'greyed: its page says what comes first',
  'items: Most items, needs Holds items': 'greyed: its page says what comes first',
  'items: Weapon, needs Worn on set to wield': 'greyed: its page says what comes first',
  'items: Words for wearing it, needs Worn on': 'greyed: its page says what comes first',
  'item: Weapon, add Equipment first, worn on “”': 'greyed: its page says what comes first',
});
