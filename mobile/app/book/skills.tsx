import { cap, plain, why } from './model.ts';
import { View } from 'react-native';
import { LABEL } from './labels.ts';
import { amountWords, liquidWords } from './pick.ts';
import { Fragment, useState } from 'react';
import { Text } from './Text.tsx';
import { home, type Home, Page, SectionTitle } from './pages.tsx';
import { Note } from './lines.tsx';
import type { GameView } from '../../packages/game-view/session.ts';
import type { Thing } from './model.ts';
import { note, prose, usePalette, useType, type Palette, type Type } from './palette.ts';
import { ActionCard, Cards, PickLists, type Shown } from './actions.tsx';
import { castOn } from './pick.ts';
import type { Button } from './presenter.ts';
import { cardKey } from './presenter.ts';
import { wordless } from './buttons.ts';
import { reasonOf } from './words.ts';

type Skill = NonNullable<GameView['skills']>[number];
type SpellWord = NonNullable<GameView['spell_words']>[number];

// book-ui.md Skill tree details: a qualified learned box has nothing left to meet (pass-1 H3). One raised by
// practice alone says so, with its requirement: the lesson to come, or that it has none (loka-3vv5d.20).
const learned = (s: Skill, text: (key: string) => string) =>
  s.acquired && s.qualified
    ? 'learned'
    : `${s.acquired ? 'learned, unqualified' : s.locked ? 'locked' : 'practised'}. ${text(s.requirement)}`;

// The uses a growing skill has and those its next level needs, as the xp line says them; none at the top level.
const practice = (s: Skill) => (s.next === undefined ? '' : `  ${s.uses} / ${s.next}`);

// Taught, or raised by practice alone (loka-v1wne.5): both show their level.
const known = (s: Skill) => s.acquired || !!s.level;

function SkillLine({ s, text }: { s: Skill; text: (key: string) => string }) {
  const c = usePalette();
  const t = useType();
  return (
    <Text style={prose(c, t)}>
      {text(s.label)}
      {s.rank ? ` — ${text(s.rank.label)}` : s.level === undefined ? '' : `, level ${s.level}`}
      {practice(s)} — {learned(s, text)}
    </Text>
  );
}

/**
 * The Character page's topics and attributes.
 * - Use: CharacterPage only.
 * - Story: SectionPages.stories.tsx
 */
export function SkillDetails(p: { view?: GameView; text: (key: string) => string }) {
  const c = usePalette();
  const t = useType();
  return (
    <>
      {p.view?.topics?.map((k) => (
        <Text key={k.topic.key} style={prose(c, t)}>
          {p.text(k.label)}
        </Text>
      ))}
      {p.view?.attributes?.map((a) => (
        <Text key={a.attribute.key} style={prose(c, t)}>
          {a.attribute.key.toUpperCase()} {a.value}
          {a.worn ? ` (${a.worn > 0 ? '+' : ''}${a.worn} worn)` : ''}
        </Text>
      ))}
    </>
  );
}

/**
 * Plain skills, professions, then Spells: every learned word, in the GameView's order
 * (book-ui.md, Skill tree details; Word bar). One Note when there is none of them.
 * - Use: Contents.
 * - Rules: no status line; its only actions are the Spells block's casts.
 * - Story: SectionPages.stories.tsx
 */
export function SkillsPage(p: SpellsProps & Home) {
  const skills = p.view?.skills ?? [];
  const words = p.view?.spell_words ?? [];
  return (
    <Page title={LABEL.skills} foot={home(p)}>
      {!skills.some((s) => known(s) || s.profession) && !words.length && (
        <Note>{LABEL.nothingKnown}</Note>
      )}
      {skills
        .filter((s) => known(s) && !s.profession)
        .map((s) => (
          <SkillLine key={s.skill.key} s={s} text={p.text} />
        ))}
      <Professions view={p.view} text={p.text} />
      {words.length > 0 && <Spells {...p} />}
    </Page>
  );
}

/**
 * Each profession in first-listed order, known boxes as body text, the others as a Note
 * (book-ui.md, Skill tree details).
 * - Use: SkillsPage only.
 * - Story: SectionPages.stories.tsx
 */
export function Professions(p: { view?: GameView; text: (key: string) => string }) {
  const listed = p.view?.skills?.filter((s) => s.profession) ?? [];
  return [...new Set(listed.map((s) => s.profession!))].map((profession) => (
    <Fragment key={profession}>
      <SectionTitle>{p.text(profession)}</SectionTitle>
      {listed
        .filter((s) => s.profession === profession)
        .map((s) =>
          known(s) ? (
            <SkillLine key={s.skill.key} s={s} text={p.text} />
          ) : (
            <Note key={s.skill.key}>
              {`${p.text(s.label)} — ${s.locked ? 'locked' : 'not learned'}. ${p.text(s.requirement)}`}
            </Note>
          ),
        )}
    </Fragment>
  ));
}

type Levelling = NonNullable<GameView['levelling']>;
const points = (n: number) => (n ? `, ${n} point${n === 1 ? '' : 's'} to spend` : '');
/** The Character page's level line (row 4), after the ancestry line. */
export const levelLine = (l: Levelling) => `Level ${l.level}${points(l.unspent)}`;
/** The resource block's last line, plain like pennies: no band tone, no next at the top level. */
export const xpLine = (l: Levelling) =>
  `xp  ${l.experience}${l.next === undefined ? '' : ` / ${l.next}`}`;

/**
 * The Raise cards, one per authored attribute, the Character page's last block (book-ui.md,
 * Levelling details).
 * - Use: while raise_attribute is offered.
 * - Rules: a pending save shows on the status line.
 * - Story: SectionPages.stories.tsx
 */
export function RaiseCards(p: { buttons?: Button[]; press?: (b: Button) => void }) {
  return (
    <Cards>
      {p.buttons
        ?.filter((b) => b.action_key === 'raise_attribute')
        .map((b) => (
          <ActionCard key={cardKey(b)} b={b} press={p.press!} />
        ))}
    </Cards>
  );
}

/**
 * An item's projected stats on its detail page. A vessel's liquid and a light's fuel read in words,
 * never a count (book-ui.md Line placement).
 * - Use: ThingPage only.
 * - Story: ItemPage.stories.tsx
 */
export function ItemDetails(p: { thing?: Thing; text: (key: string) => string }) {
  const c = usePalette();
  const t = useType();
  const item = p.thing;
  return (
    <>
      {item?.description && <Text style={prose(c, t)}>{plain(p.text(item.description))}</Text>}
      {item?.liquid && <Text style={note(c, t)}>{liquidWords(item.liquid, p.text)}</Text>}
      {item?.fuel && (
        <Text style={note(c, t)}>
          {amountWords(item.fuel.remaining, item.fuel.capacity, 'fuel')}
          {item.fuel.lit ? ', lit.' : ', unlit.'}
        </Text>
      )}
      {item?.state && <Text style={note(c, t)}>{cap(item.state)}</Text>}
      {item?.slot && (item.weapon || item.block_chance !== undefined) && (
        <Text style={note(c, t)}>Slot: {item.slot}</Text>
      )}
      {item?.weapon && (
        <Text style={note(c, t)}>
          Attack: {item.weapon.attack.chance}% chance, {item.weapon.attack.damage_min}
          {item.weapon.attack.damage_max !== item.weapon.attack.damage_min
            ? `–${item.weapon.attack.damage_max}`
            : ''}{' '}
          damage; requires {item.skill_label ? p.text(item.skill_label) : item.weapon.skill.key}.
          {item.skill_requirement ? ` ${p.text(item.skill_requirement)}` : ''}
        </Text>
      )}
      {item?.block_chance !== undefined && (
        <Text style={note(c, t)}>Block: {item.block_chance}% chance.</Text>
      )}
    </>
  );
}

type SpellsProps = {
  view?: GameView;
  text: (key: string) => string;
  buttons?: Button[];
  press?: (b: Button) => void;
  pending?: boolean;
};

// The refusals that only mean a spell has no use here: an aimed one's bare word, and no Cast in this room.
const ELSEWHERE = ['invalid_target', 'unsupported_capability'];

// Every learned word in the GameView's order, whatever can be cast now (loka-v1wne.3).
function Spells(p: SpellsProps) {
  const state: Shown = useState(); // one for every list: one open at a time
  return (
    <View>
      <SectionTitle>{LABEL.spells}</SectionTitle>
      <Cards>
        {p.view!.spell_words!.map((s) => (
          <Spell key={s.word} {...p} s={s} state={state} />
        ))}
      </Cards>
    </View>
  );
}

// An aimed spell with targets is its Cast on… list; a castable word a card sending Cast's wordless twin
// with that word (loka-evzt), marked a pick so an accepted cast turns to World as an aimed pick does;
// any other is unavailable.
function Spell({ s, state, ...p }: SpellsProps & { s: SpellWord; state: Shown }) {
  const { view, text, buttons = [], press } = p;
  const label = LABEL.wordCast(s.word);
  // no Cast in this room, or none while a conversation, scene or fight is open
  const shut = wordless(view!) ? reasonOf({ code: 'invalid_state' }) : LABEL.notHere;
  if (s.available) {
    const cast = buttons.find((b) => b.action_key === 'cast' && !('word' in b.input));
    if (!cast || !press || wordless(view!)) return <ActionCard label={label} reason={shut} />;
    return <ActionCard b={{ ...cast, label, input: { word: s.word }, pick: {} }} press={press} />;
  }
  const { aimed, reason } = s;
  const at = buttons.filter((b) => b.pick && b.action_key === aimed?.action_key);
  return (
    <>
      {aimed && press && (
        // mounted with no target too: it moves focus to the title when a cast's answer empties it
        <PickLists
          {...{ text, press, state }}
          page="skills"
          view={view!}
          buttons={at}
          pending={p.pending}
        />
      )}
      {!(at.length && press) && (
        <ActionCard
          label={aimed ? castOn(text(aimed.label)) : label}
          reason={ELSEWHERE.includes(reason.code) ? shut : why(s, text)}
        />
      )}
    </>
  );
}

// The skills this NPC teaches: learned or not, and whether the player qualifies now.
export const npcSkills = (
  c: Palette,
  t: Type,
  p: { view: GameView; npc?: Thing; text: (key: string) => string },
) =>
  p.view.skills
    ?.filter(
      (s) =>
        p.npc &&
        'lessons' in p.npc &&
        p.npc.lessons?.some(
          (r) =>
            r.cartridge_id === s.skill.cartridge_id &&
            r.cartridge_version === s.skill.cartridge_version &&
            r.kind === s.skill.kind &&
            r.key === s.skill.key,
        ),
    )
    .map((s) => {
      const locked = s.locked && !s.acquired; // learned reads first, as on the Skills page
      return (
        <Text key={s.skill.key} style={note(c, t)}>
          {locked
            ? `You cannot learn ${p.text(s.label)} yet`
            : s.acquired
              ? `You know ${p.text(s.label)}${s.qualified ? '' : ' but cannot use it yet'}`
              : `${cap(p.text(p.npc!.name))} teaches ${p.text(s.label)}`}
          {/* a qualified skill asks nothing more (pass-1 H3); a locked one always names its need */}
          {s.qualified && !locked ? '.' : `. ${p.text(s.requirement)}`}
        </Text>
      );
    });
