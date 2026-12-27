// The kinds the world has things of, as Project's rows are (contents.tsx) and as its search finds them (search.tsx).
import { KINDS, type Kind } from '../../../../kernel/ts/play/kinds.ts';
import { seeks } from './focus.ts';
import { opened } from './formwrite.ts';
import { HAS } from './mechanic.tsx';
import { things } from './things.ts';

/** Before a kind's row, by which one is open at a time; the row of those less looked for. */
export const KIND = 'project kind ';
export const REST = `${KIND}rest`;
const SPELLS = 'Actions and spells';
/** The kinds in the order an author looks for them; a kind left out comes after these. The facts and the outline have pages. */
const ORDER = 'rooms npcs items dialogues quests cutscene reactions actions statuses skills populations liquids'; // prettier-ignore
const COMMON = 8; // the first of them stand in sight, the others under one row. mutate-skip: uncalibrated design value
const PAGES = ['facts', 'outline', 'spell']; // a spell is among the actions
const place = (k: Kind) => (ORDER.split(' ').indexOf(k.dir) + 1 || KINDS.length) - 1;
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);

/** The rows of the kinds, in order, each with its things; `rest`, those under one row. */
export function kindList() {
  const all = things();
  const some = KINDS.filter((k) => !PAGES.includes(k.dir))
    .map((k) => ({
      id: KIND + k.dir,
      name: k.dir === 'actions' ? SPELLS : cap(k.many),
      also: HAS[k.node] ?? '', // what World settings calls them
      place: place(k),
      its: all.filter((t) => t.kind === k || (k.dir === 'actions' && t.kind.dir === 'spell')),
    }))
    .filter((k) => k.its.length)
    .sort((a, b) => a.place - b.place);
  const rare = some.filter((k) => k.place >= COMMON);
  const rest = rare.length < 3 ? [] : rare;
  return { first: some.filter((k) => !rest.includes(k)), rest };
}
/** Opens the row `id` of Project, and the row it stands under, and shuts the others. */
export function openKind(id: string) {
  for (const k of [...opened]) if (k.startsWith('project ')) opened.delete(k); // the foot's folds too: they stand in the rows' place
  if (kindList().rest.some((k) => k.id === id)) opened.add(REST);
  opened.add(id);
  seeks(id);
}
