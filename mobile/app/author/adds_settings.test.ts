// The guard over Build's Adds (tests/adding.ts): World settings.
// Ten files, so that they run at the same time.
import { guard } from '../tests/adding.ts';

guard('blank', ['def:cartridge.json']);
