// Toolbox row FD7 (speech@1 with topic@1; mechanics.md "Ask about a topic"): ask an NPC in the
// actor's room about a topic the actor knows; its first answer that holds, else its unknown line.
import type {
  CharacterId,
  Command,
  CommandPayload,
  DefinitionRef,
  EntityId,
  ErrorCode,
} from '../../contracts.gen.ts';
import {
  accepted,
  bodyOf,
  event,
  refString,
  rejected,
  type Mint,
  type Steps,
  type World,
  type NpcEntity,
} from '../../runtime/decision.ts';
import { npcsIn } from '../death/shared.ts';
import { pending } from '../dialogue/shared.ts';
import { disposition } from '../disposition.ts';
import { grant, knownTopics } from '../topics/shared.ts';
import { answerTo } from './shared.ts';

/** Why `actor` may not ask `target` now, whatever the topic (the GameView's check too). */
export function askRefused(
  world: World,
  actor: CharacterId,
  target: EntityId,
  steps: Steps,
): ErrorCode | undefined {
  const body = bodyOf(world, actor);
  const room = body && world.state.containers[body];
  if (!room || pending(world, actor)) return 'invalid_state';
  if (world.knownEntities[target]?.kind !== 'npc') return 'not_found';
  if (!npcsIn(world, [room]).includes(target)) return 'not_present';
  if (!(world.entities[target] as NpcEntity | undefined)?.ask) return 'invalid_target';
  if (disposition(world, actor, target, steps) === 'hostile') return 'invalid_state';
}

export function ask(
  world: World,
  command: Omit<Command, 'payload'> & {
    readonly payload: Extract<CommandPayload, { type: 'ask' }>;
  },
  mint: Mint,
  steps: Steps,
) {
  const { actor_id, target_id, topic } = command.payload;
  const code =
    askRefused(world, actor_id, target_id, steps) ??
    (knownTopics(world, actor_id, steps).some((t) => refString(t.topic) === refString(topic))
      ? undefined
      : 'invalid_state');
  if (code) return rejected(code);
  const answer = answerTo(world, actor_id, target_id, topic, steps);
  const run = { ops: [], facts: {}, position: 1 }; // the asked event holds position 1
  const ops = answer?.grants ? grant(world, actor_id, run, answer.grants).ops : [];
  const asked = { type: 'asked', entity_id: target_id, topic, answered: !!answer } as const;
  const text = answer?.text ?? (world.entities[target_id] as NpcEntity).ask!.unknown;
  return accepted(
    world,
    'asked',
    ops,
    [event(world, command, mint, 1, asked)],
    [{ key: text, participants: { speaker: target_id } }],
  );
}
