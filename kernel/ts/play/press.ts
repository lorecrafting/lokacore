// What `bin/loka roam` may press (docs/design/story-tooling.md §2b W1): the Book's own buttons, so the
// sampler cannot drift from what a page offers.
import type { GameView } from '../src/contracts.gen.ts';
import { castWords, WORDS } from '../../../mobile/app/book/buttons.ts';
import { buttonsOf, intentOf } from '../../../mobile/app/book/model.ts';
import { sayers } from '../../../mobile/app/book/words.ts';
import type { Replayable } from '../../../mobile/app/author/place.ts';
import type { Intent } from '../../../mobile/packages/game-view/session.ts';

/**
 * Every button a page draws as one that can be pressed. Left out: a row drawn as unavailable, with its
 * reason, and Say, Shout, Whisper and Cast with no word yet, which are the word field and no press.
 * Each known phrase and castable spell stands in for that field, as the field's own chips do.
 */
export function presses(view: GameView, game: Replayable): Intent[] {
  const { text, label } = sayers(game as never);
  const all = buttonsOf(view, label, text);
  const field = (key: string) => all.find((b) => b.action_key === key && !b.target_ids.length);
  const words = [
    ...(view.phrases ?? []).map((word) => ({ b: field('say'), word })),
    ...castWords(view)
      .filter((s) => s.available)
      .map(({ word }) => ({ b: field('cast'), word })),
  ];
  return [
    ...all.filter(
      (b) => !b.refused && !b.pick?.reason && !(WORDS.includes(b.action_key) && !b.pick),
    ),
    ...words.flatMap(({ b, word }) => (b ? [{ ...b, input: { word } }] : [])),
  ].map(intentOf);
}
