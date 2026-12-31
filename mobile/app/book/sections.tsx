// The Contents sections (Character, Ancestry, Carrying, Map, Settings; Journal: journal.tsx) and
// the chapter page (the scene page: ScenePage.tsx). Each is only drawing; what a tap does is passed in by Book.tsx.
import { useContext } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Text.tsx';
import type { GameView } from '../../packages/game-view/session.ts';
import {
  bandPhrase,
  bleedingParts,
  cap,
  conditionLine,
  isPool,
  toneOf,
  type Thing,
} from './model.ts';
import type { Button } from './presenter.ts';
import { cardContext, useCardInk, useCardTurn } from './card.ts';
import { InkText, Reanimated } from './fade.ts';
import { note, prose, usePalette, useType, type Palette } from './palette.ts';
import { DiscoveredMap } from './DiscoveredMap.tsx';
import { EffectSettings, PageSetting, ReadingSize } from './Chip.tsx';
import type { Settings } from './reading.ts';
import { levelLine, RaiseCards, SkillDetails, xpLine } from './skills.tsx';
import { size, space } from './tokens.ts';
import { ActionCard, ContinueButton } from './actions.tsx';
import { EntityLine, Note } from './lines.tsx';
import { band, Control, home, type Home, Page, SectionTitle, useTitleFocus } from './pages.tsx';
import { LABEL } from './labels.ts';

type Say = (key: string) => string;

// Held items collapse by their plural words into one countable row (loka-x6t.132), as the room's
// sentence does (people.tsx COUNT): the first member's id is the row's, and the count is what keeps
// every member reachable, since one row opens one item page. An item with no plural never groups:
// its kind is only its name, and two items can share a name and differ in state.
// ponytail: a group is keyed by its plural text, so a cartridge that gives two item kinds one
// plural groups them; split on `plural` if a cartridge ever needs to tell such kinds apart.
export const holding = (items: readonly Thing[], text: Say) => {
  const kinds = items.map((e) => e.words?.plural && text(e.words.plural));
  return items.flatMap((e, i) => {
    const same = kinds[i] ? items.filter((_, o) => kinds[o] === kinds[i]) : [e];
    return same[0] === e ? [{ item: e, count: same.length }] : [];
  });
};

type Carrying = Home & {
  items: readonly Thing[];
  equipment?: GameView['equipment'];
  text: Say;
  open: (id: string) => void;
};

type Character = { view?: GameView; text: Say } & Home &
  Pick<GameView, 'resources' | 'position'> &
  Parameters<typeof RaiseCards>[0];

// Gilt, steady, while points wait to be spent.
function LevelLine({ levelling }: { levelling: NonNullable<GameView['levelling']> }) {
  const c = usePalette();
  return (
    <Text style={[prose(c, useType()), levelling.unspent > 0 && { color: c.warning }]}>
      {levelLine(levelling)}
    </Text>
  );
}

/**
 * The Character section: attributes, resources, xp and the Raise cards.
 * - Use: Contents, and the status pools when only pennies show.
 * - Story: SectionPages.stories.tsx
 */
export function CharacterPage(p: Character) {
  const c = usePalette();
  const t = useType();
  // Real data only: the body's resources when GameView carries them; the phrase on hp only.
  const resources = p.resources ?? p.view?.resources ?? [];
  const position = p.position ?? p.view?.position;
  const levelling = p.view?.levelling;
  const name = p.view?.actor_name;
  const known = resources.length || p.view?.attributes?.length;
  return (
    <Page title={LABEL.character} foot={home(p)}>
      {!known && !name && <Note>{LABEL.nothingKnown}</Note>}
      {name && <Text style={prose(c, t)}>{p.text(name)}</Text>}
      {position && <Text style={prose(c, t)}>{cap(position)}</Text>}
      {p.view?.ancestry && (
        <Text style={prose(c, t)}>{cap(p.view.ancestry.replaceAll('_', '-'))}</Text>
      )}
      {levelling && <LevelLine levelling={levelling} />}
      {p.view?.bleeding && (
        <Text style={prose(c, t)}>
          {cap(bleedingParts(p.view.bleeding, p.view.time, p.text).join(' · '))}
        </Text>
      )}
      {p.view?.conditions?.map((x, i) => (
        <Text key={`${x.label}-${i}`} style={prose(c, t)}>
          {cap(conditionLine(x, p.view!.time, p.text))}
        </Text>
      ))}
      <SkillDetails view={p.view} text={p.text} />
      {resources.map((r) => (
        <Text key={r.resource.key} style={{ ...prose(c, t), color: band(c, toneOf(r)) }}>
          {`${r.resource.key}  ${isPool(r) ? `${r.current} / ${r.maximum}` : r.current}${r.resource.key === 'hp' ? `, ${bandPhrase(r, p.text)}` : ''}`}
        </Text>
      ))}
      {levelling && <Text style={prose(c, t)}>{xpLine(levelling)}</Text>}
      <RaiseCards {...p} />
    </Page>
  );
}

/**
 * The ancestry picker.
 * - Use: Contents, before an ancestry is chosen.
 * - Rules: its pending save is a Note, not the status line's.
 * - Story: SectionPages.stories.tsx
 */
export function AncestryPage(p: {
  view: GameView;
  text: Say;
  buttons: Button[];
  pending: boolean;
  press: (b: Button) => void;
}) {
  const c = usePalette();
  const t = useType();
  return (
    <Page title={LABEL.chooseAncestry}>
      <Text style={prose(c, t)}>{LABEL.chooseOnce}</Text>
      {p.view.ancestry_choices?.map((choice) => {
        const button = p.buttons.find(
          (b) =>
            b.action_key === 'choose_ancestry' &&
            (b.input as { ancestry?: string }).ancestry === choice.key,
        );
        return (
          <View key={choice.key} style={{ gap: space.sm }}>
            <Text style={prose(c, t)}>{p.text(choice.description)}</Text>
            {button && <ActionCard b={button} press={p.press} />}
          </View>
        );
      })}
      {p.pending && <Note>{LABEL.saveNotConfirmed}</Note>}
    </Page>
  );
}

/**
 * The Carrying section: Held and Worn items as Entity lines.
 * - Use: Contents.
 * - Rules: an empty Worn slot is a Note; a Worn item's target is its shown line (the next slot covers its bleed).
 * - Story: SectionPages.stories.tsx
 */
export function CarryingPage(p: Carrying) {
  const c = usePalette();
  const t = useType();
  return (
    <Page title={LABEL.inventory} foot={home(p)}>
      <SectionTitle>{LABEL.held}</SectionTitle>
      {p.items.length === 0 && <Note>{LABEL.carryingNothing}</Note>}
      {p.items.length > 0 && (
        <View>
          {holding(p.items, p.text).map(({ item: e, count }) => (
            <EntityLine
              key={e.id}
              name={p.text(e.name)}
              note={count > 1 && e.words?.plural ? `${count} ${p.text(e.words.plural)}` : undefined}
              onPress={() => p.open(e.id)}
            />
          ))}
        </View>
      )}
      {(p.equipment?.length ?? 0) > 0 && (
        <>
          <SectionTitle>{LABEL.worn}</SectionTitle>
          <View>
            {p.equipment!.map(({ slot, item }, i) => (
              <View key={`${slot}-${i}`}>
                <Text style={note(c, t)}>{cap(slot.replaceAll('_', ' '))}</Text>
                {item ? (
                  <EntityLine name={p.text(item.name)} onPress={() => p.open(item.id)} />
                ) : (
                  <Note>{LABEL.empty}</Note>
                )}
              </View>
            ))}
          </View>
        </>
      )}
    </Page>
  );
}

/**
 * The full map (book-ui.md, Minimap, map and presentation controls).
 * - Use: Contents, and a tap on the minimap.
 * - Rules: the drawing and the current place only; no movement, door or place actions (owner
 *   2026-10-30) and no Where (PM 2026-10-30): the current room is marked and a tapped dot names its room.
 * - States: discovered, one level; two levels; unexplored exits; a dot tapped.
 * - Story: MapPage.stories.tsx
 */
export function MapPage(p: { view: GameView; text: Say } & Home) {
  const c = usePalette();
  const t = useType();
  return (
    <Page title={LABEL.map} foot={home(p)}>
      {p.view.map && <DiscoveredMap view={p.view} text={p.text} />}
      <Text style={prose(c, t)}>{LABEL.currentPlace(p.text(p.view.place.title.key))}</Text>
      {p.view.exits.length === 0 && <Note>{LABEL.noWayOut}</Note>}
    </Page>
  );
}

/**
 * Settings: the Reading size first, then Page, then Sound, Music, Haptics and Flashes, then Credits,
 * then Start over.
 * - Use: Contents, and the closed book's afterword.
 * - Rules: `startOver` asks first: it destroys the save (10 §31; the shell's confirm).
 * - Story: SectionPages.stories.tsx
 */
export function SettingsPage(p: { startOver: () => void; credits?: () => void } & Settings & Home) {
  return (
    <Page title={LABEL.settings} foot={home(p)}>
      {p.reading && <ReadingSize {...p.reading} />}
      {p.light && <PageSetting {...p.light} />}
      {p.effects && <EffectSettings {...p.effects} />}
      {p.credits && <Control label={LABEL.credits} onPress={p.credits} />}
      <Control label={LABEL.startOver} onPress={p.startOver} />
    </Page>
  );
}

const ruleStyle = (c: Palette) => ({
  width: size.chapterRule,
  height: size.rule,
  backgroundColor: c.dim,
  marginTop: space.sm,
});

function CardMarks(p: { label: string; title: string }) {
  const c = usePalette();
  const t = useType();
  const label = useCardInk(0);
  const title = useCardInk(1);
  const rule = useCardInk(2);
  return (
    <View style={{ alignItems: 'center', gap: space.sm }}>
      {/* one header, named label then title, so the arriving focus reads "Chapter one" too */}
      <View
        accessible
        accessibilityRole="header"
        {...useTitleFocus()}
        style={{ alignItems: 'center', gap: space.sm }}
      >
        <InkText style={[t.chapterLabel, { color: c.dim, textAlign: 'center' }, label]}>
          {p.label}
        </InkText>
        <InkText style={[t.chapterTitle, { color: c.fg, textAlign: 'center' }, title]}>
          {p.title}
        </InkText>
      </View>
      <Reanimated.View style={[ruleStyle(c), rule]} />
    </View>
  );
}

/**
 * The chapter title page: label, title and rule centred; it turns itself, and a tap anywhere skips.
 * - Use: a chapter's title page.
 * - Rules: label and title are one header node named by its visible text in order ("Chapter one
 *   <title>"), with the arriving focus. Under a screen reader it keeps Continue and waits for it.
 *   The mock's `.chapter` without its fleuron and subtitle.
 * - Story: ChapterPages.stories.tsx
 */
export function ChapterPage(p: { label: string; title: string; done: () => void }) {
  const overPicture = !!useContext(cardContext);
  const { reader, turn } = useCardTurn(p.done);
  return (
    <Pressable
      accessible={false}
      focusable={false}
      style={{ flex: 1 /* mutate-skip: layout */ }}
      onPress={reader ? undefined : turn}
    >
      <Page centred paperless={overPicture}>
        <CardMarks label={p.label} title={p.title} />
        {reader && (
          <View style={{ alignItems: 'center' }}>
            <ContinueButton label={LABEL.continue} onPress={turn} />
          </View>
        )}
      </Page>
    </Pressable>
  );
}
