// A full reading page with the offered actions following its combat history.
import { type ComponentProps, useRef, useState, type RefObject } from 'react';
import { View } from 'react-native';
import { Hotbar, HotbarList, hotbarPage } from './Hotbar.tsx';
import type { group } from './model.ts';
import { ActionCard, Cards, PickLists, type Shown } from './actions.tsx';
import { Dock, DockList } from './Dock.tsx';
import { attacks, foeLists, foesOf } from './foes.ts';
import { LogLines } from './lines.tsx';
import { Passing } from './Passing.tsx';
import { LABEL } from './labels.ts';
import type { DetailLine } from './logs.ts';
import { Control, Page } from './pages.tsx';
import { RunningHead } from './RunningHead.tsx';
import { UnderInk } from './UnderInk.tsx';
import { space } from './tokens.ts';
import { Blow } from './Blow.tsx';
import { Reanimated } from './fade.ts';
import { useDry } from './press.ts';
import type { presenter, Button } from './presenter.ts';
import { cardKey } from './presenter.ts';

/**
 * The one foot control of an ended page: Let go or Back to World, dry until the page is read.
 * - Use: the closed Combat page's foot, the dead page's Let go.
 * - Story: CombatPage.stories.tsx
 */
export function Foot(p: {
  label: typeof LABEL.letGo | typeof LABEL.backToWorld;
  onPress: () => void;
}) {
  return (
    <Reanimated.View style={useDry()}>
      <Control label={p.label} onPress={p.onPress} />
    </Reanimated.View>
  );
}

type Props = {
  screen: ReturnType<ReturnType<typeof presenter>['screen']>;
  g: ReturnType<typeof group>;
  press: (button: Button) => void;
  world: () => void;
  startOver: () => void;
  refused: (line: DetailLine) => void; // an unavailable Flee's sentence, for the fight's log
};

// A live fight's response cards, each foe's Cast a spell on it… last. ponytail: two foes of one
// name read alike, their Attack and their spells (book-ui.md, Aimed spells off the target's page).
function Responses(p: Props & { shown: Shown; opener: RefObject<View | null> }) {
  const { view, text, buttons } = p.screen;
  const foes = foesOf(view.combat!);
  const stand = p.g.position.find((b) => b.action_key === 'stand');
  return (
    <Cards>
      {stand && <ActionCard b={stand} press={p.press} />}
      {p.g.flee.map((b) => (
        <ActionCard key={cardKey(b)} b={b} press={p.press} />
      ))}
      {p.g.bandage.map((b) => (
        <ActionCard key={b.target_ids[0]} b={b} press={p.press} />
      ))}
      {/* a foe the view offers to turn on (mechanics.md, Target choice) */}
      {foes.flatMap((o) =>
        attacks(buttons, text, o).map((a) => (
          <ActionCard key={cardKey(a.b)} {...a} press={p.press} />
        )),
      )}
      {/* a pick keeps the combat page (loka-x6t.109.5) */}
      {foes.map((o) => (
        <PickLists
          key={o.id}
          page={o.id}
          view={view}
          lists={foeLists(view, buttons, o, text)}
          text={text}
          press={p.press}
          pending={p.screen.pending}
          state={p.shown}
        />
      ))}
      <HotbarList {...p.screen} press={p.press} shown={p.shown} opener={p.opener} />
    </Cards>
  );
}

// Under the log: what comes and goes, then the dock, or the hotbar in a world without moves.
function Under(p: ComponentProps<typeof Dock> & { dock: boolean; startOver: () => void }) {
  return (
    <>
      <View style={{ paddingHorizontal: space.xl }}>
        <Passing {...p} />
      </View>
      {p.dock ? <Dock {...p} /> : p.screen.view.combat && <Hotbar {...p.screen} {...p} />}
    </>
  );
}

/**
 * The combat foreground (book-ui.md, Live combat response).
 * - Use: while a fight is on, and its closed page until the foot is pressed.
 * - Rules: the page opens with its log (no foe or band line above it, owner 2026-11-02), then the
 *   response cards (Stand, Flee, Bandage, Attack on each other foe the view offers), each live foe's
 *   Cast a spell on it… last; no PageFoot. In a world with moves the cards and the foot control stand in the Dock instead,
 *   and the log at the bottom of its scroll. The page follows its newest
 *   line; each round's lines (one receipt) run on as one block, one blank line between rounds. A closed
 *   fight has one foot control: Back to World, or Let go when the player fell in it (Falling).
 * - States: one foe; pack (Attack on the other foe); bleeding; rounds; death (held red, Let go, no countdown).
 * - Story: CombatPage.stories.tsx
 */
export function Combat(p: Props) {
  const { view, text, combatLog, ended, fell } = p.screen;
  const shown: Shown = useState(); // one for every foe's list and the hotbar's: one open at a time (book-ui.md)
  const opener = useRef<View>(null);
  if (!view.combat && shown[0]) shown[1](undefined); // a list closes with its fight
  if (!view.combat && !ended) return null;
  // A closed encounter keeps its page: no actions, one foot control (book-ui.md, Closure).
  // Let go goes to World; with `revival` the presenter's leaveCombat makes it the spirit state.
  const foot = !view.combat && (
    <Foot label={fell ? LABEL.letGo : LABEL.backToWorld} onPress={p.world} />
  );
  const live = view.combat;
  const dock = !!(live ?? ended)?.moves;
  const own = { ...p, shown, opener, dock, foot };
  return (
    // Paper behind the running head too: the leaving page fades over the arriving one.
    <Blow under={<UnderInk view={view} />}>
      <RunningHead view={view} text={text} />
      <Page
        paperless
        title={p.screen.title ?? 'Combat'}
        foot={!dock && foot}
        low={dock}
        over={
          dock &&
          live &&
          shown[0]?.page === hotbarPage && <DockList {...own} bandage={p.g.bandage} />
        }
        scrollToEnd={combatLog.length > 0}
        strip={<Under {...own} />}
      >
        <LogLines lines={combatLog} rounds />
        {live && !dock && <Responses {...own} />}
      </Page>
    </Blow>
  );
}
