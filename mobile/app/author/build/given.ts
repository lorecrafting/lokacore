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

/** The room line of entity `id`, its key and words; none for one the files give none. */
export function roomLine(id: string) {
  const ref = Object.entries(given?.game.entityIds() ?? {}).find(([, of]) => of === id)?.[0] ?? '';
  const c = given?.canon() as
    { [k in 'npcs' | 'items']?: Record<string, { room_line?: string }> } | undefined;
  const key = (c?.npcs?.[ref] ?? c?.items?.[ref])?.room_line;
  return key ? { key, words: said(key) } : undefined;
}
