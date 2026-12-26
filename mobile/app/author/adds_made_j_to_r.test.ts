// The guard over Build's Adds (tests/adding.ts): New … from j to r, and what each page then adds.
// Ten files, so that they run at the same time.
import { guard } from '../tests/adding.ts';

guard(
  'peopled',
  ['contents'],
  {
    'contents: New rule > reactions: Pattern': 'no other pattern of its sort is there',
  },
  /New ([j-n]|p[^e]|[q-r])/,
  2,
);
