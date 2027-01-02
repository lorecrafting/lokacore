// What stands under a fight's log in a world with moves (book-ui.md, The fight's dock).
import { type ReactNode, useContext, useEffect, useRef, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { ActionCard, Cards, PickLists, rowCards, type Shown, useFocus } from './actions.tsx';
import { foeLists, foesOf, nextAttack } from './foes.ts';
import { Hotbar, hotbarPage, slotList } from './Hotbar.tsx';
import { LABEL } from './labels.ts';
import { onKey } from './lines.tsx';
import type { DetailLine } from './logs.ts';
import { usePalette, useType } from './palette.ts';
import { quiet } from './Passing.tsx';
import type { Button, presenter } from './presenter.ts';
import { reasonSentence } from './reasons.ts';
import { cardKey } from './presenter.ts';
import { size, space } from './tokens.ts';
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
  const held = useRef(0);
  const card = Math.max(size.card, line + 2 * space.md + 2 * size.rule);
  return (
    <View
      onLayout={(e) => (held.current = e.nativeEvent.layout.height)}
      style={{ minHeight: Math.max(card, held.current) }}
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

// Stand while the player is down, else Flee; one that cannot be pressed keeps its place, and the log says why.
function Leave(p: Props & { refused: (line: DetailLine) => void }) {
  const { view, text, label, buttons } = p.screen;
  const offer = (key: string) => view.actions.find((a) => a.action_key === key);
  const act = offer('stand') ?? offer('flee');
  const b = act?.available && buttons.find((o) => o.action_key === act.action_key);
  if (b) return <ActionCard key={cardKey(b)} b={b} press={p.press} />;
  if (!act) return null;
  const reason = why(act, text);
  const told = (sentence: string) => p.refused({ kind: 'refused', reason, text: sentence });
  return <ActionCard key={act.action_key} label={label(act.label)} reason={reason} told={told} />;
}

/**
 * The fight's dock: fixed places under the log, so nothing moves under a thumb while the log alone grows.
 * - Use: Combat's Page `strip`, in a world with moves (`CombatView.moves`).
 * - Rules: from the top: the warning's two lines, never pressable; Attack on the next foe, once the fight is a pack; Flee,
 *   or Stand while down; the queue row's height; the Hotbar. An empty place keeps its height. Once the fight closes the
 *   places are blank, and the one control (`foot`) stands where the warning did; the dead page's hidden status line leaves
 *   its height too.
 * - States: one foe; pack; no other foe left; player down; no way out; closed; dead.
 * - Story: CombatDock.stories.tsx
 */
export function Dock(p: Props & { refused: (line: DetailLine) => void; foot: ReactNode }) {
  const { view, text, buttons, ended } = p.screen;
  const c = usePalette();
  const live = view.combat;
  const attack = live && nextAttack(live, buttons, text);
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
          {attack && <ActionCard key={cardKey(attack.b)} {...attack} press={p.press} />}
        </Place>
      )}
      <Place>{live && <Leave {...p} />}</Place>
      <View style={{ height: size.touch }} />
      <Place>
        {live && <Hotbar {...p.screen} press={p.press} shown={p.shown} opener={p.opener} />}
      </Place>
    </View>
  );
}

/**
 * The opener's list in a world with moves: laid over the log, from the dock's top up, in its own scroll.
 * - Use: Combat's Page `over`, while the opener is open.
 * - Rules: every slot filler, the discs' own too, then the bandage, then each foe's Cast a spell on it…; opening focuses
 *   the first row; a press sends and closes it, unless an action is pending; Escape closes; closing puts focus back on
 *   the opener. A round does not close it. Its rows start at the top and stay put: a foe's spells open downward, one
 *   that falls leaves its space, and the height never shrinks.
 * - Story: CombatDock.stories.tsx
 */
export function DockList(p: Props & { bandage: Button[] }) {
  const { view, text, buttons, pending } = p.screen;
  const own: Shown = useState(); // the one foe's list open in it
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
            const rows = { page: id, view, lists, text, press, pending, state: own, still: true };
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
