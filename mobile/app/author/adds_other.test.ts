// The guard over Build's Adds (tests/adding.ts): worlds not begun by New world, with a day of their own or no module
// for holding things, where a starter's own day or a death would be refused. A file of its own, to run beside the rest.
import { guard } from '../tests/adding.ts';

const pages = ['contents', 'room:start', 'def:cartridge.json'];
const only = /spawn|Fights|Death|Calendar|How time|Person|Item|action|person|item/; // what a starter or a module's part writes
guard('ten hours a day', pages, {}, only);
guard('nothing can be held', pages, {}, only);
