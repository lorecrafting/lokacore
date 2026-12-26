// The guard over Build's Adds (tests/adding.ts): a blank world's own pages.
// Ten files, so that they run at the same time.
import { guard } from '../tests/adding.ts';

guard('blank', ['contents', 'add', 'room:start', 'facts', 'story'], {
  'contents: New transport': 'none of what it needs is there yet, and it says so',
  'contents: New conversation': 'none of what it needs is there yet, and it says so',
  'contents: New quest': 'none of what it needs is there yet, and it says so',
  'contents: New service': 'none of what it needs is there yet, and it says so',
  'contents: New restock': 'none of what it needs is there yet, and it says so',
  'contents: New status': 'none of what it needs is there yet, and it says so',
  'contents: New bleed': 'none of what it needs is there yet, and it says so',
});
