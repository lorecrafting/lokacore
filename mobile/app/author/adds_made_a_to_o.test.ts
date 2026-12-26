// The guard over Build's Adds (tests/adding.ts): New … from a to o, and what each page then adds.
// Ten files, so that they run at the same time.
import { guard } from '../tests/adding.ts';

guard(
  'peopled',
  ['contents'],
  {
    'contents: New cutscene > scenes: Then': 'it needs a story point, and none is there to name',
  },
  /New [a-ho]/,
  2,
);
