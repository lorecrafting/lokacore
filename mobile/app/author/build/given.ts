// The game Build reads, handed in per game (seeas.tsx's seeWith): seeas.tsx's ghosts and Preview as, and
// field.tsx's room lines. Apart from seeas.tsx so field.tsx reads it without the sheets seeas.tsx draws.
import type { GameView } from '../../../packages/game-view/session.ts';
import type { Cartridge } from '../../../../kernel/ts/play/ghosts.ts';
import type { DefinitionRef, World } from '../../../../kernel/ts/play/now.ts';
import type { Cheat } from '../cheat.ts';
import type { Obj } from './formwrite.ts';
import { overlay } from '../live.ts';

/** The game and compiled cartridge a ghost reads; panel.tsx hands them in per game. */
export type Game = {
  game: {
    view: () => { view: GameView };
    text: (key: string) => string | undefined;
    entityIds: () => Readonly<Record<string, string>>;
    world?: () => World; // none for a test's
  };
  canon: () => Cartridge;
  here: () => string | undefined; // the Book's room key
  cheat?: (cheat: Cheat) => string; // why it was refused, '' when it was not
  advance?: (minutes: number) => string; // as `cheat`
};
export let given: Game | undefined;
export const give = (game: Game) => void (given = game);
/** The fact that says spell `ref` is learned; none for any other thing. */
export const learnedBy = (ref: string) => {
  const c = given?.canon?.() as { scripted_actions?: Record<string, Obj> } | undefined;
  return (c?.scripted_actions?.[ref]?.target as { learned?: DefinitionRef } | undefined)?.learned;
};
/** A key's words as the Book draws them: a live edit's, else the game's. */
export const said = (key: string) => overlay[key] ?? given?.game.text(key) ?? key;

/** Build's line under a name link (F5.3): the room line of the thing in this room whose drawn name
 * is `name` (its name's text key, a mood's or its bare word's), its key and words; none for a name
 * not in the room (a carried thing's), nor one a held or worn thing also draws (a Look page's
 * "Bram carries a rope." beside a rope on the floor). Found by entity: a mood's name is not the file's. */
export function roomLine(name: string) {
  const { view } = given?.game.view() ?? {};
  const is = (o: { name: string; words?: { bare?: string } }) =>
    o.name === name || o.words?.bare === name;
  const e = view?.entities.find(is);
  const held = view?.entities.flatMap((o) => [
    ...(o.contents ?? []),
    ...('worn' in o ? (o.worn ?? []) : []),
  ]);
  if (!e || held?.some(is)) return undefined;
  const ref = Object.entries(given!.game.entityIds()).find(([, id]) => id === e.id)?.[0] ?? '';
  const c = given!.canon() as { [k in 'npcs' | 'items']?: Record<string, { room_line?: string }> };
  const key = (c.npcs?.[ref] ?? c.items?.[ref])?.room_line;
  return key ? { key, words: said(key) } : undefined;
}
