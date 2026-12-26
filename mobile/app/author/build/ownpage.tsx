// Which files have a page of their own that reads as it plays, and what draws it (generic.tsx's sheet).
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { space } from '../../book/tokens.ts';
import { actionPage, skillPage, statusPage } from './abilitypage.tsx';
import { behaviourPage } from './behaviourpage.tsx';
import { load } from './generic.tsx'; // a cycle: read at render time only
import { known } from './known.ts';
import { madeOf, type Made } from './madepage.tsx';
import { patternSaid } from './patterns.tsx';
import { refOf } from './refs.ts';
import { rulePage } from './rulepage.tsx';
import { barrierPage, servicePage, topicPage } from './servicepage.tsx';
import { bleedPage, buildingPage, liquidPage, spawnPage, transportPage } from './worldpage.tsx';

/** What draws `file`'s own page as it plays (rulepage.tsx, abilitypage.tsx); undefined while it is read, null for one drawn as a
 * form: another kind's, and an area's one file. A pattern's says it is one, over what its kind's page says. */
export function quietly(file: string) {
  const g = load(file);
  if (!g || !Object.hasOwn(PAGES, g.kind)) return null;
  const [section, draw] = PAGES[g.kind]!;
  const made = madeOf(file, section, refOf(file, known.files));
  if (!made || made.f.doc.abstract !== true)
    return made && ((drop: ReactNode, kind: ReactNode) => draw(made, drop, kind));
  const own = g.kind === 'reactions'; // a rule's title is its page's, and this stands under it, as wide as the page
  return (drop: ReactNode, kind: ReactNode) => [
    !own && patternSaid(file),
    draw(made, drop, [
      kind,
      own && (
        <View key="wide" style={OUT}>
          {patternSaid(file)}
        </View>
      ),
    ]),
  ];
}
const OUT = { marginHorizontal: -space.md } as const; // mutate-skip: layout
type Drawn = (m: Made, drop: ReactNode, kind: ReactNode) => ReactNode; // `kind`: the line under a title it draws itself
const PAGES: Record<string, [section: string, draw: Drawn]> = {
  reactions: ['reactions', rulePage],
  actions: ['scripted_actions', actionPage],
  skills: ['skills', skillPage],
  statuses: ['statuses', statusPage],
  populations: ['populations', spawnPage],
  transports: ['transports', transportPage],
  structures: ['structures', buildingPage],
  liquids: ['liquids', liquidPage],
  bleeds: ['bleeds', bleedPage],
  services: ['services', servicePage],
  barriers: ['barriers', barrierPage],
  topics: ['topics', topicPage],
  behaviours: ['behaviours', behaviourPage],
};
/** Whether `file`'s page draws its own title: a rule's, which is when it happens. */
export const heads = (file: string) => load(file)?.kind === 'reactions' && !!quietly(file);
