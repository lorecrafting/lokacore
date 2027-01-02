// What stands under a fight's log in a world with moves (book-ui.md, The fight's dock).
import { type ReactNode, useContext, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { AccessibilityInfo, ScrollView, View } from 'react-native';
import { ActionCard, Cards, PickLists, rowCards, type Shown, useFocus } from './actions.tsx';
import { foeLists, foesOf, nextAttack } from './foes.ts';
import { InkText, LiftPressable } from './fade.ts';
import { Hotbar, hotbarPage, slotList } from './Hotbar.tsx';
import { LABEL } from './labels.ts';
import { onKey, unseen } from './lines.tsx';
import type { DetailLine } from './logs.ts';
import { usePalette, useType } from './palette.ts';
import { quiet } from './Passing.tsx';
import { useDry, usePress, useSettled, useThin } from './press.ts';
import type { Button, presenter } from './presenter.ts';
import { reasonSentence } from './reasons.ts';
import { cardKey } from './presenter.ts';
import { Text } from './Text.tsx';
import { size, space } from './tokens.ts';
import { focusTitle, titleContext } from './title.ts';
import { footContext } from './UnderInk.tsx';
import { why } from './words.ts';

type Props = {
  screen: ReturnType<ReturnType<typeof presenter>['screen']>;
  press: (button: Button) => void;
  shown: Shown;
  opener: React.RefObject<View | null>;
};

// A place in a fight: at least a card's height at this Reading size, and the tallest it has held, so nothing that goes
// from it moves the rest.
function Place({ children }: { children?: ReactNode }) {
  const line = useType().body.lineHeight;
  const [held, hold] = useState(0);
  const card = Math.max(size.card, line + 2 * space.md + 2 * size.rule);
  return (
    <View
      onLayout={(e) => hold(e.nativeEvent.layout.height)}
      style={{ minHeight: Math.max(card, held) }}
    >
      {children}
    </View>
  );
}

// A foe's rows in the opener's list; when it falls their space stays, so the next foe's do not slide under the thumb.
function FoeRows({ children }: { children: ReactNode }) {
  const held = useRef(0);
  if (!children) return held.current > 0 && <View style={{ height: held.current }} />;
  return (
    <View onLayout={(e) => (held.current = e.nativeEvent.layout.height)}>
      <Cards>{children}</Cards>
    </View>
  );
}

// A warning's two lines: never pressable, its words to come. The closed fight's one control stands here.
function Warning({ children }: { children: ReactNode }) {
  return (
    <View
      style={{
        height: 2 * useType().log.lineHeight,
        justifyContent: 'flex-end',
        alignItems: 'flex-start',
        marginHorizontal: -space.md, // the control's own side padding
      }}
    >
      {children}
    </View>
  );
}

// Stand while the player is down, else Flee; one that cannot be pressed keeps its place, and the log says why. No key,
// here or on Turn: the card that replaces another keeps the focus.
function Leave(p: Props & { refused: (line: DetailLine) => void }) {
  const { view, text, label, buttons } = p.screen;
  const offer = (key: string) => view.actions.find((a) => a.action_key === key);
  const act = offer('stand') ?? offer('flee');
  const settled = useSettled(act?.action_key);
  const b = act?.available && buttons.find((o) => o.action_key === act.action_key);
  if (b) return <ActionCard b={b} press={p.press} settled={settled} />;
  if (!act) return null;
  const reason = why(act, text);
  const told = (sentence: string) => p.refused({ kind: 'refused', reason, text: sentence });
  return <ActionCard label={label(act.label)} {...{ reason, told, settled }} />;
}

// The moves lined up, and Clear: one button, its last name drying in after a press. Empty, its height alone.
function QueueRow({ names, clear }: { names: string[]; clear: () => void }) {
  const [c, t] = [usePalette(), useType()];
  const press = usePress('selection');
  const thin = useThin(press, false);
  const dry = useDry(c.fg);
  const before = names.slice(0, -1).join(', ');
  const title = useContext(titleContext);
  const focused = useRef(false);
  // Gone from under the focus (Clear, or a round that took the last move): the page's title takes it.
  useLayoutEffect(() => () => void (focused.current && focusTitle(title.last)), []);
  return (
    <LiftPressable
      {...press.handlers}
      accessibilityRole="button"
      accessibilityLabel={`${names.join(', ')} ${LABEL.clear}`} // as shown: a name starts with its text
      onPress={press.commit(clear)}
      onFocus={() => (focused.current = true)}
      onBlur={() => (focused.current = false)}
      style={[queueRow, thin]}
    >
      <View style={{ flex: 1, flexDirection: 'row' }}>
        {before !== '' && (
          <Text
            numberOfLines={1}
            style={{ ...t.log, color: c.fg, maxWidth: '100%', flexShrink: 0 }}
          >
            {`${before},\u00a0`}
          </Text>
        )}
        <InkText numberOfLines={1} style={[t.log, { flexShrink: 1 }, dry]}>
          {`${names.at(-1)} `}
        </InkText>
      </View>
      <Text style={{ ...t.control, color: c.action }}>{LABEL.clear}</Text>
    </LiftPressable>
  );
}
const queueRow = {
  height: size.touch,
  flexDirection: 'row',
  alignItems: 'center',
  gap: space.lg,
} as const;

// The queue row's place. A press that lines a move up reads the row once; a round that takes one says nothing here.
function Queue({ screen: { view, text, buttons }, press }: Pick<Props, 'screen' | 'press'>) {
  const queue = view.combat?.queue ?? [];
  const labels = useRef<Record<string, string>>({}); // a move that waits may no longer be offered
  for (const a of view.actions) labels.current[a.action_key] = a.label;
  const names = queue.map((k) => text(labels.current[k] ?? k));
  const clear = buttons.find((b) => b.action_key === 'clear_queue');
  const last = useRef({ queue, n: 0, said: '' });
  const { queue: was, n } = last.current;
  // A round takes names from the front, and Clear takes all: anything else is a press.
  const pressed = `${queue}` !== `${was.slice(was.length - queue.length)}`;
  last.current = pressed ? { queue, n: n + 1, said: names.join(', ') } : { ...last.current, queue };
  const { said, n: now } = last.current;
  useEffect(() => {
    if (now) AccessibilityInfo.announceForAccessibility(said);
  }, [now]);
  return (
    <View style={{ height: size.touch }}>
      {clear && <QueueRow key={now} names={names} clear={() => press(clear)} />}
      <View aria-live="polite" style={unseen}>
        {now > 0 && said === names.join(', ') && (
          <Text key={now} unseen>
            {said}
          </Text>
        )}
      </View>
    </View>
  );
}

// Attack on the pack's next foe; no card once none is left to turn to.
function Turn({ screen: { view, text, buttons }, press }: Pick<Props, 'screen' | 'press'>) {
  const attack = view.combat && nextAttack(view.combat, buttons, text);
  const settled = useSettled(attack && cardKey(attack.b));
  if (!attack) return null;
  return <ActionCard {...attack} {...{ press, settled }} />;
}

/**
 * The fight's dock: fixed places under the log, so nothing moves under a thumb while the log alone grows.
 * - Use: Combat's Page `strip`, in a world with moves (`CombatView.moves`).
 * - Rules: from the top: the warning's two lines, never pressable; Attack on the next foe, once the fight is a pack; Flee,
 *   or Stand while down; the queue row, one button that clears it; the Hotbar. An empty place keeps its height. Once the fight closes the
 *   places are blank, and the one control (`foot`) stands where the warning did; the dead page's hidden status line leaves
 *   its height too. A button that has just replaced another takes no press for `motion.settle.duration`.
 * - States: one foe; pack; no other foe left; moves waiting, or none; player down; no way out; closed; dead.
 * - Story: CombatDock.stories.tsx
 */
export function Dock(p: Props & { refused: (line: DetailLine) => void; foot: ReactNode }) {
  const [live, ended] = [p.screen.view.combat, p.screen.ended];
  const c = usePalette();
  const foot = useContext(footContext);
  const status = useRef(foot); // the status line's height, while it is shown
  const hidden = quiet(p.screen);
  if (!hidden) status.current = foot;
  return (
    <View
      style={{
        borderTopWidth: size.rule,
        borderTopColor: c.line,
        paddingTop: space.md,
        paddingHorizontal: space.page,
        paddingBottom: hidden ? status.current : 0,
        gap: space.md,
      }}
    >
      <Warning>{p.foot}</Warning>
      {(live ?? ended)?.active_opponents && (
        <Place>
          <Turn {...p} />
        </Place>
      )}
      <Place>{live && <Leave {...p} />}</Place>
      <Queue {...p} />
      <Place>
        {live && (
          <Hotbar
            key={live.encounter_id}
            {...p.screen}
            press={p.press}
            shown={p.shown}
            opener={p.opener}
          />
        )}
      </Place>
    </View>
  );
}

/**
 * The opener's list in a world with moves: laid over the log, from the dock's top up, in its own scroll.
 * - Use: Combat's Page `over`, while the opener is open.
 * - Rules: every slot filler, the discs' own too, then the bandage, then each foe's Cast a spell on it…; opening focuses
 *   the first row; a press sends and closes it, unless an action is pending; Escape closes; closing puts focus back on
 *   the opener. A round does not close it. Its rows start at the top and stay put: each foe's spells open downward and
 *   by themselves, one that falls leaves its space, and the height never shrinks.
 * - Story: CombatDock.stories.tsx
 */
export function DockList(p: Props & { bandage: Button[] }) {
  const { view, text, buttons, pending } = p.screen;
  const list = slotList(p.screen);
  const { first } = useFocus(hotbarPage, view, [list]);
  useEffect(() => () => p.opener.current?.focus(), []);
  const foes = foesOf(view.combat!);
  const met = useRef<string[]>([]); // every foe since the list opened, in its first order
  met.current.push(...foes.map((o) => o.id).filter((id) => !met.current.includes(id)));
  const close = () => p.shown[1](undefined);
  const press = (b: Button) => {
    p.press(b);
    if (!pending) close();
  };
  const rows = [...list.rows, ...p.bandage.map((b) => ({ b, label: b.label, name: b.label }))];
  return (
    <ScrollView
      aria-label={LABEL.hotbar}
      style={{ ...over, backgroundColor: usePalette().bg }}
      contentContainerStyle={rowsIn}
      {...onKey((key) => key === 'Escape' && (close(), true))}
    >
      <Place>
        <Cards>
          {rowCards({ ...list, rows }, first, press)}
          {met.current.map((id) => {
            const o = foes.find((f) => f.id === id);
            const lists = o ? foeLists(view, buttons, o, text) : [];
            const rows = { page: id, view, lists, text, press, pending, still: true };
            return <FoeRows key={id}>{lists.length > 0 && <PickLists {...rows} />}</FoeRows>;
          })}
        </Cards>
      </Place>
    </ScrollView>
  );
}
const over = { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0 } as const;
const rowsIn = {
  paddingHorizontal: space.page,
  paddingVertical: space.md,
} as const;
