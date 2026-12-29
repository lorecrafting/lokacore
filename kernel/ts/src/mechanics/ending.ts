// The end of the story (docs/system/mechanics.md, The story's end): the engine's `story_ended` fact.
import type { CharacterId, DefinitionRef, ReactionRule } from '../contracts.gen.ts';
import type { World } from '../runtime/decision.ts';
import { value } from './fact.ts';

/** The fact a rule's end_story step sets; the compiler adds it with `world.ending`. */
export const endedRef = (world: World): DefinitionRef => ({
  cartridge_id: world.cartridge.manifest.id,
  cartridge_version: world.cartridge.manifest.version,
  kind: 'fact',
  key: 'story_ended' as DefinitionRef['key'],
});

/** An end_story step as the write it makes; any other step as it is. */
export const lowered = (world: World, step: ReactionRule['steps'][number]) =>
  step.op === 'end_story'
    ? ({ op: 'fact.assign', fact: endedRef(world), value: true } as const)
    : step;

/** Whether the story has ended in this save: no action, no time, for good. */
export const closed = (world: World, actor: CharacterId): boolean =>
  !!world.cartridge.world?.ending && value(world, actor, endedRef(world)) === true;
