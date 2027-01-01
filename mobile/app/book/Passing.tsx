// What comes and goes at the top of the foot.
import { Text } from './Text.tsx';
import { LABEL } from './labels.ts';
import { Fault } from './lines.tsx';
import { usePalette, useType } from './palette.ts';
import type { presenter } from './presenter.ts';

type Recovery = Pick<
  ReturnType<ReturnType<typeof presenter>['screen']>,
  | 'pending'
  | 'catchingUp'
  | 'fault'
  | 'stopped'
  | 'noSettings'
  | 'dead'
  | 'fell'
  | 'spirit'
  | 'treatment'
>;

// Dead, the page shows only Let go (the dead page and the spirit state, Rise, catching up
// included): no foot at all (owner 2026-11-04). A fault ends both (spirit.ts haunt, fallen).
export const quiet = (s: Recovery) =>
  !s.fault && !!(s.spirit || s.treatment || s.dead || (s.fell && !s.catchingUp));

/**
 * The foot's lines that come and go: a save not confirmed, catching up, a fault.
 * - Use: the top of the foot (Book), above a fight's hotbar or its Back to World (Combat).
 * - Rules: above everything the thumb uses, so no press moves (book-ui.md, World and status entry).
 * - States: fault; pending; catching up; nothing (also while dead, a spirit or under treatment).
 * - Story: FootPages.stories.tsx
 */
export function Passing(p: { screen: Recovery; startOver: () => void }) {
  const line = { ...useType().small, color: usePalette().dim, textAlign: 'center' } as const;
  const { pending, catchingUp, fault, stopped, noSettings } = p.screen;
  if (quiet(p.screen)) return null;
  return (
    <>
      {pending && <Text style={line}>{LABEL.saveNotConfirmed}</Text>}
      {catchingUp && <Text style={line}>{LABEL.catchingUp}</Text>}
      {fault && <Fault {...{ fault, stopped, noSettings }} startOver={p.startOver} />}
    </>
  );
}
