// The guard over Build's Adds (tests/adding.ts): a new person and a new item, and what each page then adds.
// Ten files, so that they run at the same time.
import { guard } from '../tests/adding.ts';

guard(
  'peopled',
  ['contents'],
  {
    'item: Weapon, add Equipment first, worn on “”': 'greyed: its page says what comes first',
  },
  /New (item|person)$/,
  2,
);
