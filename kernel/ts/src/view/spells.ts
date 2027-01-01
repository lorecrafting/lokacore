// Word bar S2: the GameView's spell_words, one per spell the viewer has learned (its learned fact
// reads true for the viewer; an unlearned spell is never projected), in scripted action key order, absent when
// none; its availability is cast's own admission: step's refusal, then the scripted action's cooldown and
// costs. And the cartridge's static speech.phrases (say's word chips), absent without them, and its emote table
// (G9: the client words an emote.performed line from it), absent when empty.
import type { CharacterId, Key, SpellWord, Word } from '../contracts.gen.ts';
import { admission, cooling, refusalReason, type ActionSet } from '../commands/actions.ts';
import { value as factValue } from '../mechanics/fact.ts';
import { unpaid } from '../mechanics/resource.ts';
import { bodyOf, type Steps, type World } from '../runtime/decision.ts';

export function wordViews(world: World, actor: CharacterId, steps: Steps, set: ActionSet) {
  const words = spellWords(world, actor, steps, set);
  const emotes = Object.values(world.cartridge.emotes ?? {});
  return {
    ...(words.length > 0 && { spell_words: words }),
    ...(world.cartridge.speech && { phrases: world.cartridge.speech.phrases }),
    ...(emotes.length > 0 && { emotes }),
  };
}

function spellWords(world: World, actor: CharacterId, steps: Steps, set: ActionSet): SpellWord[] {
  const body = bodyOf(world, actor);
  return Object.values(world.cartridge.scripted_actions ?? {}).flatMap((r): SpellWord[] => {
    if (r.target.kind !== 'spell') return [];
    if (factValue(world, actor, r.target.learned) !== true) return [];
    const word = r.target.word;
    const cast = { type: 'cast', actor_id: actor, word: word as string as Word } as const;
    const admitted = body ? admission(world, r, actor, body) : 'not_found';
    const reason =
      refusalReason(world, cast, steps, 'cast' as Key, set) ??
      // the unpaid cost names itself, as on action lists (pass-2 R1)
      (typeof admitted === 'string'
        ? { code: admitted, ...(body && unpaid(world, body, admitted, r.costs ?? [])) }
        : undefined);
    const cooled = reason?.code === 'cooldown' && cooling(world, r, actor);
    // An aimed spell's bare word is always refused: its offers are on its targets (loka-v1wne.3).
    const aimed = r.target.aimed && { aimed: { action_key: r.key, label: r.name } };
    return [
      reason ? { word, available: false, reason, ...cooled, ...aimed } : { word, available: true },
    ];
  });
}
