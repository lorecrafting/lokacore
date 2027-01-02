// A press whose result shows where it was made turns no page (interaction-patterns.md, Page turns).
import type { GameView } from '../../packages/game-view/session.ts';
import { npcPage, type Page } from './model.ts';
import { POSITION_ACTIONS } from './positions.ts';
import type { Button } from './presenter.ts';

// In a fight's dock a turn would also lose its places, and what has just replaced what.
export const inPlace = (page: Page | undefined, b: Button, before: GameView, after: GameView) =>
  npcPage(page, before) ||
  ['shelf', 'sale'].includes(page?.kind ?? '') ||
  POSITION_ACTIONS.includes(b.command ?? b.action_key) ||
  !!after.combat?.moves;
