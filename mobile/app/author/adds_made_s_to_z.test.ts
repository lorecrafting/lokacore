// The guard over Build's Adds (tests/adding.ts): New … from s to z, and what each page then adds.
// Ten files, so that they run at the same time.
import { guard } from '../tests/adding.ts';

guard(
  'peopled',
  ['contents'],
  {
    'contents: New spell > actions: Pattern': 'no other pattern of its sort is there',
    'contents: New spawn > populations: Pattern':
      'a second spawn finds its exit taken, says so and writes nothing',
    'contents: New spawn > populations: Picks things up':
      'known: its rooms must join and end at the nest, and the spawn drops its item; Build does not check that yet',
  },
  /New [s-z]/,
  2,
);
