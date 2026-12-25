// Which files have a page of their own that reads as it plays, and what draws it (generic.tsx's sheet).
import type { ReactNode } from 'react';
import { actionPage, skillPage, statusPage } from './abilitypage.tsx';
import type { Obj } from './formwrite.ts';
import { load } from './generic.tsx'; // a cycle: read at render time only
import { known } from './known.ts';
import { madeOf, type Made } from './madepage.tsx';
import { refOf } from './refs.ts';
import { rulePage } from './rulepage.tsx';

/** What draws `file`'s own page as it plays (rulepage.tsx, abilitypage.tsx); undefined while it is read, null for one drawn as a
 * form: another kind's, a pattern's, whose fields name what is still to be given, and an area's one file. */
export function quietly(file: string) {
  const g = load(file);
  if (!g || !Object.hasOwn(PAGES, g.kind) || (g.doc as Obj).abstract === true) return null;
  const [section, draw] = PAGES[g.kind]!;
  const made = madeOf(file, section, refOf(file, known.files));
  return made && ((drop: ReactNode, kind: ReactNode) => draw(made, drop, kind));
}
type Drawn = (m: Made, drop: ReactNode, kind: ReactNode) => ReactNode; // `kind`: the line under a title it draws itself
const PAGES: Record<string, [section: string, draw: Drawn]> = {
  reactions: ['reactions', rulePage],
  actions: ['scripted_actions', actionPage],
  skills: ['skills', skillPage],
  statuses: ['statuses', statusPage],
};
/** Whether `file`'s page draws its own title: a rule's, which is when it happens. */
export const heads = (file: string) => load(file)?.kind === 'reactions' && !!quietly(file);
