// A fight's foes: their names, each one's Attack and Cast a spell on it… list (book-ui.md, Live combat response).
import { victimWords } from '../../packages/game-view/line_words.ts';
import type { GameView } from '../../packages/game-view/session.ts';
import { commandOf } from './buttons.ts';
import { LABEL } from './labels.ts';
import { picks } from './pick.ts';
import type { Button } from './presenter.ts';

type Say = (key: string) => string;
type Foe = { id: string; name: string; words?: { bare: string; article?: string } };

export const foesOf = (c: NonNullable<GameView['combat']>): readonly Foe[] =>
  c.active_opponents ?? [{ ...c, id: c.opponent_id }];

// A foe as its projected name, definite with name words ("the goblin"); a proper name stays bare.
const named = (o: Foe, text: Say) =>
  o.words ? `${o.words.article ? `${LABEL.the} ` : ''}${text(o.words.bare)}` : text(o.name);

// A foe's pick lists, its Cast a spell… option naming it.
export const foeLists = (view: GameView, buttons: Button[], o: Foe, text: Say) =>
  picks(
    view,
    buttons.filter((b) => commandOf(b) === 'cast' && b.detail_id === o.id),
    o.id,
    text,
  ).map((k) =>
    k.label === LABEL.castASpell ? { ...k, label: LABEL.castASpellOn(named(o, text)) } : k,
  );

// A foe's Attack while the view offers it, naming the foe as its lists do, or as `name`.
export const attacks = (buttons: Button[], text: Say, o: Foe, name = named(o, text)) =>
  buttons
    .filter((b) => commandOf(b) === 'attack' && b.target_ids[0] === o.id)
    .map((b) => ({ b, label: b.label.replace(victimWords(text, o, o.name), () => name) }));

/** The dock's one Attack: on the next foe after the one fought, in the fight's own order, told apart from any like it. */
export function nextAttack(c: NonNullable<GameView['combat']>, buttons: Button[], text: Say) {
  const foes = foesOf(c);
  const at = foes.findIndex((o) => o.id === c.opponent_id);
  const open = [...foes.slice(at + 1), ...foes.slice(0, at)].filter(
    (o) => attacks(buttons, text, o).length,
  );
  const next = open[0];
  if (!next) return undefined;
  const like = (o: Foe) => !!next.words?.article && named(o, text) === named(next, text);
  const twins = open.filter(like).length;
  const name = like(foes[at]!)
    ? (twins > 1 ? LABEL.another : LABEL.theOther)(text(next.words!.bare))
    : twins > 1
      ? text(next.name) // "a goblin": one of several, none of them the foe fought
      : undefined;
  return attacks(buttons, text, next, name)[0];
}
