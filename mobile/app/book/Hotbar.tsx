// The Combat hotbar: Inked slots fixed under the Combat page's scroll (book-ui.md, Combat hotbar).
import { lazy, Suspense, useLayoutEffect, useRef, useState, type RefObject } from 'react';
import { AccessibilityInfo, View } from 'react-native';
import type { GameView } from '../../packages/game-view/session.ts';
import { rows, useFocus, type Shown } from './actions.tsx';
import { commandOf } from './buttons.ts';
import { actionGlyph, OPENER } from './actionGlyphs.ts';
import { canDraw } from './canDraw.ts';
import { LiftPressable } from './fade.ts';
import { haptic } from './haptic';
import type { State } from './HotbarGlyph.tsx';
import { LABEL } from './labels.ts';
import { unseen } from './lines.tsx';
import type { Pick as PickList } from './pick.ts';
import { usePress, useSettled, useThin } from './press.ts';
import { type Button, cardKey } from './presenter.ts';
import { reasonSentence } from './reasons.ts';
import { Text } from './Text.tsx';
import { opacity, space } from './tokens.ts';
import { why } from './words.ts';

const HotbarGlyph = lazy(() => import('./HotbarGlyph.tsx'));

// The Combat page's own verbs, by command: their cards stay in the scroll, never a slot.
const VERBS = ['stand', 'flee', 'bandage', 'cast', 'look', 'scan', 'move', 'clear_queue'];
// The round places in a world with moves, the opener the last of them. Nothing else knows the number.
// Six are the most one row holds on a narrow phone; more wrap.
const PLACES = 6;
export const hotbarPage = 'hotbar'; // the opener's list in Combat's one-open-list state

type Cooldown = { ends_at?: number; duration?: number };
// `reason` is the refusal's word ('' when offered); `b` what a ready press sends.
export type Slot = { key: string; label: string; reason: string; b?: Button } & Cooldown;

// The fillers in GameView order: untargeted scripted actions not the page's own, then the untargeted
// spell words (never an aimed one) while Cast is available, each sending Cast's wordless twin with its
// word as the Skills page's cards do, with no pick mark, so the page keeps the strip.
export const slotsOf = (view: GameView, buttons: Button[], text: (key: string) => string) => {
  const cast = buttons.find((b) => b.action_key === 'cast');
  const cooldown = (e: { available: boolean } & Cooldown) =>
    e.ends_at === undefined ? {} : { ends_at: e.ends_at, duration: e.duration };
  const slots: Slot[] = [
    ...view.actions
      .filter((a) => a.target.kind === 'none' && !VERBS.includes(commandOf(a)))
      .map((a) => ({
        key: a.action_key,
        label: text(a.label),
        reason: why(a, text),
        b: buttons.find((b) => b.action_key === a.action_key),
        ...cooldown(a),
      })),
    ...(view.spell_words ?? [])
      .filter((s) => cast && (s.available || !s.aimed))
      .map((s) => {
        const label = LABEL.wordCast(s.word);
        return {
          key: s.word,
          label,
          reason: why(s, text),
          b: cast && { ...cast, label, input: { word: s.word } },
          ...cooldown(s),
        };
      }),
  ];
  return slots.filter((s) => s.reason || s.b);
};

// Who holds each place for the fight, and what was offered last. A filler newly offered takes the first place that
// holds nothing offered; one that goes leaves its ring, and finds it again if no other took it. None moves another.
type Held = { at: (string | undefined)[]; offered: string[] };
const held = (was: Held, slots: Slot[]): Held => {
  const offered = slots.map((s) => s.key);
  const at = [...was.at];
  for (const key of offered.filter((k) => !at.includes(k) && !was.offered.includes(k))) {
    const ring = at.findIndex((k) => !k || !offered.includes(k));
    if (ring >= 0) at[ring] = key;
  }
  return { at, offered };
};

// The share of a cooldown already elapsed, 0 to 1, from the confirmed view's time (as ringFraction).
export const share = (s: Cooldown, time: number) =>
  s.ends_at === undefined || !s.duration
    ? undefined
    : Math.min(1, Math.max(0, (time - (s.ends_at - s.duration)) / s.duration));

const drawing = (d: string, state: State, at?: number) =>
  canDraw() && (
    <Suspense fallback={null}>
      <HotbarGlyph d={d} state={state} share={at} />
    </Suspense>
  );

type Props = {
  view: GameView;
  buttons: Button[];
  text: (key: string) => string;
  press: (b: Button) => void;
  shown: Shown;
  opener: RefObject<View | null>;
  pending?: boolean;
  unsaved?: Button;
};

// Rounds left, for a screen reader only: the visible count's wording is the designer's (loka-x6t.138).
function roundsLeft(s: Slot, view: GameView) {
  const n = view.combat?.interval;
  if (s.ends_at === undefined || !s.duration || !n) return undefined;
  return { min: 0, max: Math.ceil(s.duration / n), now: Math.ceil((s.ends_at - view.time) / n) };
}

type Filled = Pick<Props, 'view' | 'press' | 'pending' | 'unsaved'> & { s: Slot };
// Set by hand: the web drops both as props (pages.tsx refusedProps), and a slot's element outlives its refusal.
function useByHand(values: Record<string, string | undefined>) {
  const ref = useRef<View>(null);
  useLayoutEffect(() => {
    const e = ref.current as unknown as Element | null;
    for (const [name, value] of Object.entries(values))
      if (value) e?.setAttribute?.(name, value);
      else e?.removeAttribute?.(name);
  }, Object.values(values));
  return ref;
}

// A refused press sends nothing and reads its sentence once, as an unavailable card does; the sentence goes with the
// refusal.
function SlotButton(p: Filled & { settled: () => boolean }) {
  const [said, setSaid] = useState<string>();
  if (said && !p.s.reason) setSaid(undefined);
  const press = usePress(p.s.reason ? undefined : 'selection', p.settled);
  const sent = p.pending && p.unsaved && p.s.b && cardKey(p.unsaved) === cardKey(p.s.b);
  const thin = useThin(press, !!sent);
  const [at, rounds] = [share(p.s, p.view.time), roundsLeft(p.s, p.view)];
  const state = at !== undefined ? 'cooling' : p.s.reason ? 'barred' : 'ready';
  const ref = useByHand({
    'aria-disabled': p.s.reason && 'true',
    'aria-description': rounds && LABEL.roundsLeft(rounds.now, rounds.max),
  });
  const refuse = () => {
    const sentence = reasonSentence(p.s.reason);
    haptic('warning');
    setSaid(sentence);
    AccessibilityInfo.announceForAccessibility(sentence);
  };
  return (
    <View style={sent && { opacity: 1 - opacity.press }}>
      <LiftPressable
        {...press.handlers}
        aria-busy={!!sent}
        accessibilityRole="button"
        accessibilityState={{ disabled: !!p.s.reason }}
        accessibilityLabel={p.s.reason ? `${p.s.label}, ${p.s.reason}` : p.s.label}
        {...{ ref, accessibilityValue: rounds }}
        onPress={press.commit(p.s.reason ? refuse : () => p.s.b && p.press(p.s.b))}
        style={thin}
      >
        {drawing(actionGlyph(p.s.key), state, at)}
      </LiftPressable>
      <View aria-live="polite" style={unseen}>
        {said ? <Text>{said}</Text> : null}
      </View>
    </View>
  );
}

// One place: its slot's button, or the empty ring.
function Place({ s, ...p }: Omit<Filled, 's'> & { s?: Slot }) {
  const dock = !!p.view.combat?.moves;
  const settled = useSettled(dock ? s?.key : undefined);
  if (s) return <SlotButton key={s.key} {...p} {...{ s, settled }} pending={dock && p.pending} />;
  return <View aria-hidden>{drawing(OPENER, 'empty')}</View>;
}

const strip = {
  flexDirection: 'row',
  flexWrap: PLACES > 6 ? 'wrap' : 'nowrap',
  justifyContent: 'center',
  paddingBottom: space.lg,
} as const;

/**
 * The Combat hotbar: its slots and the opener, fixed under the Combat page's scroll.
 * - Use: Combat's Page `strip`, while a fight is on.
 * - Rules: the slots fill in GameView order from the untargeted scripted actions that are not the
 *   page's own verbs, then the untargeted spell words (`slotsOf`); a barred one keeps its place. An
 *   empty slot is the hairline ring, unfocusable and nameless; no filler, no strip. One group named
 *   `LABEL.hotbar`, three slots `space.xl` apart. In a world with moves it has `PLACES`, fixed for the fight, and
 *   stands whatever it holds; a cooling move on offer has the wedge and can be pressed. A ready press sends as its card would; a barred or cooling
 *   one is exposed disabled, named with its reason word, and reads its reason sentence once. The
 *   opener (never barred) opens `HotbarList` in Combat's one-open-list state; a second press closes it.
 * - States: ready; cooling (the wedge); barred; busy (its answer has not come); empty slots; opener open; no strip.
 * - Story: CombatPage.stories.tsx
 */
export function Hotbar(p: Props) {
  const slots = slotsOf(p.view, p.buttons, p.text);
  const [shown, setShown] = p.shown;
  const open = shown?.page === hotbarPage;
  const press = usePress('selection');
  const thin = useThin(press, false);
  const dock = !!p.view.combat?.moves; // its row stands whatever is offered: the opener holds the rest
  const places = useRef<Held>({ at: Array(PLACES - 1).fill(undefined), offered: [] });
  if (dock) places.current = held(places.current, slots);
  const at = dock ? places.current.at.map((k) => slots.find((s) => s.key === k)) : null;
  if (!slots.length && !dock) return null;
  return (
    <View
      role="group"
      aria-label={LABEL.hotbar}
      // In the dock a drawing's own margin makes the rest of the space between two discs.
      style={[
        strip,
        dock ? { paddingTop: space.xs, gap: space.xs } : { paddingTop: space.lg, gap: space.xl },
      ]}
    >
      {(at ?? [0, 1, 2].map((i) => slots[i])).map((s, i) => (
        <Place key={i} {...p} s={s} />
      ))}
      <LiftPressable
        ref={p.opener}
        {...press.handlers}
        accessibilityRole="button"
        accessibilityLabel={LABEL.hotbarOpener}
        aria-expanded={open}
        onPress={press.commit(() =>
          setShown(open ? undefined : { page: hotbarPage, label: LABEL.hotbar }),
        )}
        style={thin}
      >
        {drawing(OPENER, 'ready')}
      </LiftPressable>
    </View>
  );
}

export const slotList = (p: {
  view: GameView;
  buttons: Button[];
  text: (key: string) => string;
}): PickList => ({
  label: LABEL.hotbar,
  rows: slotsOf(p.view, p.buttons, p.text).map((s) =>
    s.reason || !s.b
      ? { label: s.label, reason: s.reason }
      : { b: s.b, label: s.label, name: s.label },
  ),
});

/**
 * The opener's list: every slot filler, the slots included, as Action cards in their order.
 * - Use: the end of Combat's response cards, while the opener is open, in a world without moves (else Dock.tsx's list).
 * - Rules: as a Pick list's rows: opening focuses the first available row; a row press sends and
 *   closes, unless an action is pending; Escape closes; closing puts focus back on the opener.
 * - Story: CombatPage.stories.tsx
 */
export function HotbarList(p: Props) {
  const [shown, setShown] = p.shown;
  const open = shown?.page === hotbarPage ? shown.label : undefined;
  const list = slotList(p);
  const { first, sent } = useFocus(open, p.view, [list]);
  if (!open) return null;
  const close = () => {
    setShown(undefined);
    p.opener.current?.focus();
  };
  const press = (b: Button) => {
    p.press(b);
    if (p.pending) return;
    sent.current = open;
    close();
  };
  return rows(list, first, press, close);
}
