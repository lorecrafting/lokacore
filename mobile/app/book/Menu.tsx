// The thing and Contents views use the existing book controls (the NPC page: Npc.tsx).
import { View } from 'react-native';
import { bandPhrase, cap, plain, things, type group, type Page as Route } from './model.ts';
import { held, opens, within } from './item-pages.ts';
import type { Button, DetailLine, presenter } from './presenter.ts';
import { cardKey } from './presenter.ts';
import { ActionCard, Cards, PickLists } from './actions.tsx';
import type { GameView } from '../../packages/game-view/session.ts';
import { victimWords } from '../../packages/game-view/line_words.ts';
import { EntityLine, LogLines, Note } from './lines.tsx';
import { carries } from './people.tsx';
import { Text, underThing } from './Text.tsx';
import { prose, usePalette, useType } from './palette.ts';
import { Control, Page, SectionTitle, type Thing } from './pages.tsx';
import { ItemDetails } from './skills.tsx';
import { heldBy, NOTED, reasonOf, why, type Refusal } from './words.ts';
import { commandOf, objects, other } from './buttons.ts';
import { LABEL } from './labels.ts';
type Say = (key: string) => string;

export type Section = 'character' | 'skills' | 'carrying' | 'map' | 'journal' | 'settings';
const SECTIONS: [Section, string][] = [
  ['character', LABEL.character],
  ['skills', LABEL.skills],
  ['carrying', LABEL.inventory],
  ['map', LABEL.map],
  ['journal', LABEL.journal],
  ['settings', LABEL.settings],
];
/**
 * The Contents: one Entity line per section.
 * - Use: the status line's Contents button.
 * - Rules: the title stands at the top and the lines low, just above the foot, in a thumb's reach;
 *   too tall, the page scrolls. No status line; its foot is Back to World; a section it opens returns to it with Back to
 *   Contents (book-ui.md, World and status entry).
 * - Story: SectionPages.stories.tsx
 */
export function ContentsPage(p: { open: (section: Section) => void; world: () => void }) {
  return (
    <Page
      title={LABEL.contents}
      fills
      foot={<Control label={LABEL.backToWorld} onPress={p.world} />}
    >
      <View style={{ marginTop: 'auto' }}>
        {SECTIONS.map(([kind, label]) => (
          <EntityLine key={kind} name={label} onPress={() => p.open(kind)} />
        ))}
      </View>
    </Page>
  );
}

type Screen = ReturnType<ReturnType<typeof presenter>['screen']>;

// The refusal notes are one block (Page's doc comment: a run of rows of one kind).
// A refusal's cause names it (a curse: "it will not come off", loka-x6t.38), else the noted code.
const noted = (r: Refusal) =>
  r.cause ? reasonOf(r) : Object.hasOwn(NOTED, r.code) ? NOTED[r.code] : undefined;
// The verbs a lock or a barrier's condition refuses, in the words the author wrote beside it.
const LOCKED = ['take', 'put', 'open', 'close'];
type Noted = { thing?: Thing; holder?: string; text: Say; label: Say; view: GameView };
const notes = ({ thing, holder, text, label, view }: Noted) => {
  const named = (id: string) => {
    const e = things(view).find((t) => t.id === id);
    return e && victimWords(text, e, e.name);
  };
  const shown = (thing?.actions ?? [])
    .flatMap((a) => {
      // A resting use pair, or any refused aimed spell, is its Pick list row instead (book-ui.md, Pick a second thing).
      const row = (r: Refusal) =>
        commandOf(a) === 'cast' || (!!thing && !!other(a, thing.id) && r.code === 'cooldown');
      if (a.available || row(a.reason)) return [];
      const own = a.reason.message && LOCKED.includes(commandOf(a));
      const word = own ? why(a, text) : noted(a.reason);
      // Each container says its own words, so it is named as an offered Put names it.
      const [item, into] = (own && commandOf(a) === 'put' && a.target_ids?.map(named)) || [];
      const verb = holder && commandOf(a) === 'take' ? LABEL.lift : label(a.label); // E14, refused too
      const shownAs = into ? `${verb}${objects(a, item, into)}` : verb;
      return word ? [{ key: `${a.action_key} ${shownAs}`, label: shownAs, reason: word }] : [];
    })
    .filter((a, i, all) => all.findIndex((b) => b.key === a.key) === i); // one note per use, however many targets (loka-x6t.80)
  return (
    <Cards>
      {shown.map(({ key, ...a }) => (
        <ActionCard key={key} {...a} />
      ))}
    </Cards>
  );
};

// A container's Inside heading, then its rows as one block.
const inside = (p: { thing?: Thing; contents: Thing[]; text: Say; open: (id: string) => void }) =>
  p.contents.length > 0 && (
    <>
      <SectionTitle>{LABEL.inside}</SectionTitle>
      <View>
        {p.contents.map((e) => (
          <EntityLine
            key={e.id}
            name={cap(victimWords(p.text, e, e.name))}
            onPress={() => p.open(e.id)}
          />
        ))}
      </View>
    </>
  );

/**
 * An item's detail in the detail-page order: projected state as Notes and Entity lines, options
 * as Action cards (book-ui.md, Item details and take/drop).
 * - Use: Item only.
 * - Rules: a refused action reads the same word as an offered one; a container whose contents are
 *   reachable (an open lid, or listed contents) draws a Look inside card after its options
 *   (loka-hvfj), sending nothing and opening InsidePage, never its contents.
 * - States: plain; open container (Look inside); fuel; too heavy; held by a person (theft lane:
 *   Lift and its Note); worn by a person outside the theft lane (no Take, no Note).
 * - Story: ItemPage.stories.tsx
 */
// size: allow 41, the page's anatomy in its one order
export function ThingPage(p: {
  thing?: Thing;
  holder?: string; // a living NPC holding it (pass-1 E14)
  text: Say;
  label: Say; // a refused action reads the same word as an offered one
  actions: Button[]; // its Pick list rows too (buttons.ts)
  view: GameView;
  pending?: boolean;
  log: DetailLine[];
  press: (b: Button) => void;
  lookInside: () => void;
  leave: () => void;
}) {
  return (
    <Page
      title={p.thing ? cap(victimWords(p.text, p.thing, p.thing.name)) : LABEL.item}
      foot={<Control label={LABEL.leave} onPress={p.leave} />}
    >
      <ItemDetails thing={p.thing} text={p.text} />
      <LogLines lines={p.log} />
      {p.holder && <Note>{heldBy(cap(p.text(p.holder)))}</Note>}
      {notes(p)}
      <Cards>
        {p.actions
          .filter((b) => !b.pick)
          .map((b) => (
            <ActionCard key={cardKey(b)} b={b} press={p.press} />
          ))}
      </Cards>
      {p.thing && p.actions.some((b) => b.pick) && (
        <PickLists {...p} page={p.thing.id} buttons={p.actions} />
      )}
      {p.thing && opens(p.view, p.thing) && (
        <Cards>
          <ActionCard label={LABEL.lookInside} onPress={p.lookInside} />
        </Cards>
      )}
      {p.thing && underThing(p.thing.id)}
    </Page>
  );
}

/**
 * An open container's contents, or a person's Look, as an anchored detail page of its item or NPC
 * page (book-ui.md, Item details and Take/Drop; NPC dialogue and action details), as the dream page
 * is of its bed.
 * - Use: the inside route, from the item page's Look inside or an accepted Open, or the NPC page's
 *   Look.
 * - Rules: the container's name, then Inside and one Entity line per item, each opening its item
 *   page. A person's: their name, the description as prose, their condition as one prose sentence
 *   from the projected hp band, "<Name> looks to be <band phrase>." (no band, no sentence), then
 *   what they wear, "<Name> wears a scorched apron and a badge.", then what else they carry,
 *   "<Name> carries a flask and a knife.", each name an inline link to its item page; nothing
 *   worn or carried, no sentence for it. A container's page then draws the item page's own Put
 *   into cards, one per held item (loka-2qk5); a person's draws no actions. A lidded container's
 *   foot is its engine Close as offered, an Action card ("Close a seed sack"): accepted, the lid
 *   shuts, this page goes and the item page shows Open; a lidless container's or a person's foot
 *   is a local Close back to the item or NPC page that sends nothing.
 * - States: several items, with Put cards; empty (one Note); a person with a band, carrying
 *   things; wearing and carrying; wearing only; a person with no band, carrying nothing (the
 *   person's states: NpcPage.stories.tsx Look).
 * - Story: ItemPage.stories.tsx
 */
export function InsidePage(p: {
  screen: Screen;
  id: string;
  open: (p: Route) => void;
  close: () => void;
  g?: ReturnType<typeof group>;
  press?: (b: Button, detail?: string) => void;
}) {
  const { view, text } = p.screen;
  const [c, t] = [usePalette(), useType()];
  const thing = things(view).find((e) => e.id === p.id);
  const open = (id: string) => p.open({ kind: 'thing', id });
  const name = thing ? cap(victimWords(text, thing, thing.name)) : LABEL.item;
  // A container's own buttons, as its item page offers them: Put into as cards, its Close as the foot.
  const own = thing?.kind === 'npc' ? [] : (p.g?.on(p.id) ?? []);
  const press = (b: Button) => p.press?.(b, p.id);
  const lid = own.find((b) => commandOf(b) === 'close');
  const foot = lid ? (
    <ActionCard b={lid} press={press} />
  ) : (
    <Control label={LABEL.close} onPress={p.close} />
  );
  const puts = own.filter((b) => commandOf(b) === 'put' && !b.pick);
  return (
    <Page title={name} foot={foot}>
      {thing?.kind !== 'npc' ? (
        <>
          {inside({ thing, contents: within(view, p.id), text, open }) || (
            <Note>{LABEL.nothingInside}</Note>
          )}
          <Cards>{puts.map((b) => putCard(b, press))}</Cards>
        </>
      ) : (
        lookAt({ thing, name, screen: p.screen, open, c, t })
      )}
    </Page>
  );
}

const putCard = (b: Button, press: (b: Button) => void) => (
  <ActionCard key={cardKey(b)} b={b} press={press} />
);

// A person's Look: description, condition, then what they wear and carry (InsidePage rules).
function lookAt(p: {
  thing: Thing;
  name: string;
  screen: Screen;
  open: (id: string) => void;
  c: ReturnType<typeof usePalette>;
  t: ReturnType<typeof useType>;
}) {
  const { thing, name, open, c, t } = p;
  const { view, text } = p.screen;
  return (
    <>
      {thing.description && <Text style={prose(c, t)}>{plain(text(thing.description))}</Text>}
      {'band' in thing && thing.band && (
        <Text style={prose(c, t)}>
          {LABEL.looksToBe(name, bandPhrase({ band: thing.band }, text))}
        </Text>
      )}
      {'worn' in thing &&
        carries({ group: thing.worn ?? [], carrier: name, verb: 'wears', text, open })}
      {carries({ group: held(view, thing), carrier: name, text, open })}
    </>
  );
}

/**
 * The item route: finds the thing and its holder, then draws ThingPage.
 * - Use: an item detail route.
 * - Story: ItemPage.stories.tsx
 */
export function Item(p: {
  id: string;
  screen: Screen;
  g: ReturnType<typeof group>;
  press: (b: Button, detail?: string) => void;
  open: (p: Route) => void;
  world: () => void;
  back?: () => void;
}) {
  const items = things(p.screen.view);
  const thing = items.find((e) => e.id === p.id);
  const holder = thing && 'container_id' in thing && items.find((e) => e.id === thing.container_id);
  // The theft lane only: a worn item outside the person's contents has no Lift and no Note (loka-oc5i).
  const lifts =
    holder &&
    holder.kind === 'npc' &&
    'contents' in holder &&
    holder.contents?.some((c) => c.id === p.id);
  const held = lifts ? holder.name : undefined;
  return (
    <ThingPage
      thing={thing}
      holder={held}
      text={p.screen.text}
      label={p.screen.label}
      actions={p.g
        .on(p.id)
        .map((b) => (held && commandOf(b) === 'take' ? { ...b, label: LABEL.lift } : b))}
      view={p.screen.view}
      pending={p.screen.pending}
      log={p.screen.detail(p.id)}
      press={(b) => p.press(b, p.id)}
      lookInside={() => p.open({ kind: 'inside', id: p.id })}
      leave={p.back ?? p.world} // the page it was opened from (loka-x6t.23), so no Back to container (loka-x6t.94)
    />
  );
}
