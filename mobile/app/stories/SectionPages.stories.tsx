// C row Pages, Sections; routes: stories/routes.ts.
// size: allow 364, one story per Carrying, Character and Contents state the view can reach
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { View } from 'react-native';
import { expect, fn, userEvent, waitFor, type Mock } from 'storybook/test';
import { ContentsPage } from '../book/Menu.tsx';
import { Professions, RaiseCards, SkillDetails, SkillsPage } from '../book/skills.tsx';
import { AncestryPage, CarryingPage, CharacterPage, SettingsPage } from '../book/sections.tsx';
import { CreditsPage } from '../book/CreditsPage.tsx';
import { JournalPage } from '../book/journal.tsx';
import { pageStory } from './screen.tsx';
import { size } from '../book/tokens.ts';
import JournalView from './views/journal.json';
import CarryingEmptyView from './views/carrying-empty.json';
import CarryingHeldView from './views/carrying-held.json';
import CharacterUnknownView from './views/character-unknown.json';
import CharacterFullView from './views/character-full.json';
import ContentsView from './views/contents.json';
import SettingsView from './views/settings.json';

const meta: Meta = {
  tags: ['!autodocs'],
  title: 'Pages/Sections',
  component: JournalPage,
  subcomponents: {
    CarryingPage,
    CharacterPage,
    SkillDetails,
    SkillsPage,
    Professions,
    RaiseCards,
    ContentsPage,
    SettingsPage,
    CreditsPage,
  },
};
export default meta;

export const Journal: StoryObj = { ...pageStory(JournalView), name: 'Journal' };
export const CarryingEmpty: StoryObj = { ...pageStory(CarryingEmptyView), name: 'Carrying empty' };
export const CarryingHeld: StoryObj = { ...pageStory(CarryingHeldView), name: 'Carrying held' };
// Three loaves of one kind (loka-x6t.132): one counted row, still opening the first loaf's page.
// Breaks: a stack draws its rows uncounted, or the count loses a member.
const loaf = CarryingHeldView.view.inventory[0]!;
const again = (id: string) => ({
  ...loaf,
  id,
  actions: loaf.actions.map((a) =>
    a.target_ids ? { ...a, target_ids: [id, ...a.target_ids.slice(1)] } : a,
  ),
});
export const CarryingStacked: StoryObj = {
  ...pageStory({
    ...CarryingHeldView,
    view: { ...CarryingHeldView.view, inventory: [loaf, again('e1'), again('e2')] },
  }),
  name: 'Carrying stacked',
};
// Six different things, one row each. Breaks: two rows share a press (stories/boxes.ts).
const kinds = ['bread', 'waterskin', 'lantern', 'cloak', 'knife', 'rope'];
export const CarryingSeveral: StoryObj = {
  ...pageStory(
    {
      ...CarryingHeldView,
      view: {
        ...CarryingHeldView.view,
        inventory: kinds.map((k) => ({ ...again(k), name: `kind.${k}`, words: undefined })),
      },
    },
    undefined,
  ),
  args: { words: Object.fromEntries(kinds.map((k) => [`kind.${k}`, `a ${k}`])) },
  name: 'Carrying several',
  play: async ({ canvas }) => {
    await expect(await canvas.findAllByRole('button', { name: /^A \w+, open$/i })).toHaveLength(6);
  },
};
export const CharacterUnknown: StoryObj = {
  ...pageStory(CharacterUnknownView),
  name: 'Character unknown',
};
export const CharacterFull: StoryObj = { ...pageStory(CharacterFullView), name: 'Character full' };
// Chapter 1 authors no levelling, so the generated Character view gets the levelling sampler's
// level-2 projection (kernel/ts/test/levelling.test.ts) and its one raise_attribute offer.
const raise = { action_key: 'raise_attribute', label: 'action.raise_attribute', available: true };
export const CharacterPointsToSpend: StoryObj = {
  ...pageStory({
    ...CharacterFullView,
    view: {
      ...CharacterFullView.view,
      levelling: { level: 2, experience: 30, from: 30, next: 100, unspent: 1 },
      actions: [
        ...CharacterFullView.view.actions,
        { ...raise, target: { kind: 'none' }, input: ['attribute'] },
      ],
    },
  }),
  name: 'Character with points to spend',
};
// The same real view, one page along: Skills draws what Character no longer does.
const SkillsFullView = { ...CharacterFullView, stack: [{ kind: 'contents' }, { kind: 'skills' }] };
export const Skills: StoryObj = { ...pageStory(SkillsFullView), name: 'Skills' };
// A view with no skill and no spell word: the one Note.
export const SkillsEmpty: StoryObj = {
  ...pageStory({
    ...SkillsFullView,
    view: { ...SkillsFullView.view, skills: [], spell_words: [] },
  }),
  name: 'Skills, nothing known',
};
// Aimed spells (loka-x6t.109.5): the Spells block draws a Cast on… list of each one's targets, and one
// with no target here unavailable in its place (loka-v1wne.3). Breaks: the list is missing, the
// spell shows as `lux, cast: …`, or the targetless one is gone or pressable.
const sword = SkillsFullView.view.inventory[0]!;
const lux = {
  action_key: 'lux',
  command: 'cast',
  label: 'spell.lux',
  target: { kind: 'entity', scopes: ['inventory'] },
  target_ids: [sword.id],
  available: true,
};
const aimedWord = (word: string) => ({
  word,
  available: false,
  reason: { code: 'invalid_target' },
  aimed: { action_key: word, label: `spell.${word}` },
});
export const SkillsAimedSpell: StoryObj = {
  ...pageStory({
    ...SkillsFullView,
    view: {
      ...SkillsFullView.view,
      inventory: [{ ...sword, actions: [...sword.actions, lux] }],
      spell_words: [aimedWord('flamma'), aimedWord('lux')],
    },
  }),
  name: 'Skills with an aimed spell',
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.getByRole('button', { name: 'Flamma, cast on…' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
    await userEvent.click(canvas.getByRole('button', { name: 'Lux, cast on…' }));
    await expect(
      canvas.getByRole('button', { name: /^A training sword, cast lux on/i }),
    ).toBeVisible();
    await expect(canvas.queryByText(/, cast:/)).toBeNull();
  },
};
// Spell words cast from Spells (book-ui.md, Word bar; loka-evzt): a castable word is a card, a
// refused one its unavailable line. Breaks: no card, or the refused word reads as castable.
export const SkillsSpells: StoryObj = {
  ...pageStory({
    ...SkillsFullView,
    view: {
      ...SkillsFullView.view,
      spell_words: [
        { word: 'lux', available: true },
        { word: 'ward', available: false, reason: { code: 'invalid_state' } },
      ],
    },
  }),
  name: 'Skills with spell words',
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'lux, cast' })).not.toHaveAttribute(
      'aria-disabled',
    );
    await expect(canvas.getByRole('button', { name: 'ward, cast' })).toHaveAttribute(
      'aria-disabled',
      'true',
    );
  },
};
export const Contents: StoryObj = { ...pageStory(ContentsView), name: 'Contents' };
// Each entry opens its own section, even pressed at the foot of its shown line (loka-462d).
// Breaks: the next entry's hit area covers this one's line, or an entry opens another section.
export const ContentsEntries: StoryObj<{ open: Mock; world: Mock }> = {
  name: 'Contents, each entry its own',
  args: { open: fn(), world: fn() },
  render: (args) => <ContentsPage {...(args as Parameters<typeof ContentsPage>[0])} />,
  play: async ({ canvas, args }) => {
    for (const button of await canvas.findAllByRole('button', { name: /, open$/ })) {
      const { left, bottom } = button.firstElementChild!.getBoundingClientRect();
      await userEvent.click(document.elementFromPoint(left + 4, bottom - 2)!);
    }
    await expect(args.open.mock.calls).toEqual(
      ['character', 'skills', 'carrying', 'map', 'journal', 'settings'].map((k) => [k]),
    );
  },
};
// The lines stand low, in a thumb's reach, and the title at the top (loka-dsq9y.4).
// Breaks: the lines stay under the title, or the title comes down with them; at the largest text on a
// page too short for them the last line cannot be scrolled clear of the foot.
export const ContentsLow: StoryObj = {
  name: 'Contents, within reach',
  globals: { viewport: { value: 'iphoneSE', isRotated: false }, reading: 'Max' },
  render: () => (
    <View testID="page" style={{ height: '100vh' as never }}>
      <ContentsPage open={fn()} world={fn()} />
    </View>
  ),
  play: async ({ canvas }) => {
    const title = canvas.getByRole('heading', { name: 'Contents' });
    const last = canvas.getByRole('button', { name: 'Settings, open' });
    const foot = canvas.getByRole('button', { name: 'Back to World' });
    const room = () => foot.getBoundingClientRect().top - last.getBoundingClientRect().bottom;
    await expect(title.getBoundingClientRect().top).toBeLessThan(size.touch);
    await expect(room()).toBeLessThan(size.touch);
    canvas.getByTestId('page').style.height = '300px';
    last.scrollIntoView();
    await expect(room()).toBeGreaterThan(0);
  },
};
// Opened from Contents: no status line, and the foot goes Back to Contents (loka-8lpm). The Page row
// follows the Reading size.
export const Settings: StoryObj = {
  ...pageStory(SettingsView),
  name: 'Settings',
  play: async ({ canvas }) => {
    await expect(await canvas.findByLabelText('Back to Contents')).toBeVisible();
    await expect(canvas.queryByLabelText(/opens Contents$/)).toBeNull();
    const rows = canvas.getAllByRole('radiogroup').map((r) => r.getAttribute('aria-label'));
    await expect(rows).toEqual(['Reading size', 'Page']);
  },
};
// Toolbox row 46: the codex sampler's lore (kernel/ts/test/codex.test.ts) on the Journal page, its
// words given here because Chapter 1 authors no deduction. Away from the study the card is refused.
const lore = {
  topics: [
    { topic: { kind: 'topic', key: 'mill' }, label: 'topic.mill' },
    { topic: { kind: 'topic', key: 'missing_cart' }, label: 'topic.missing_cart' },
  ],
  deductions: [
    {
      action: 'deduce_smugglers',
      label: 'actions.deduce_smugglers',
      from: ['topic.mill', 'topic.missing_cart'],
    },
  ],
};
const loreWords = {
  'topic.mill': 'The mill',
  'topic.missing_cart': 'The missing cart',
  'actions.deduce_smugglers': 'Think it through',
};
const deduce = {
  action_key: 'deduce_smugglers',
  label: 'actions.deduce_smugglers',
  available: true,
  target: { kind: 'none' },
  input: [],
};
const loreStory = (
  actions: object[],
  name: string,
  journal = JournalView.view.journal,
  topics = lore.topics,
): StoryObj => {
  const story = pageStory({
    ...JournalView,
    view: { ...JournalView.view, ...lore, topics, actions, journal },
  });
  return { ...story, args: { words: loreWords }, name };
};
export const JournalLore: StoryObj = {
  ...loreStory([...JournalView.view.actions, deduce], 'Journal lore with a deduction here'),
  play: async ({ canvas }) => {
    await canvas.findByText('Lore');
    await canvas.findByText('The mill + The missing cart');
    await canvas.findByRole('button', { name: 'Think it through' });
  },
};
export const JournalLoreAway: StoryObj = {
  ...loreStory(JournalView.view.actions, 'Journal lore, deduction elsewhere'),
  play: async ({ canvas, userEvent }) => {
    const card = await canvas.findByRole('button', { name: 'Think it through' });
    await expect(card).toHaveAttribute('aria-disabled', 'true');
    await userEvent.click(card);
    await waitFor(() => expect(card).toHaveTextContent("Think it through You can't do that here."));
  },
};
// No quests, both topics used (the deduction stays), and it is refused here with its own reason (a cost).
export const JournalLoreRefused: StoryObj = {
  ...loreStory(
    [{ ...deduce, available: false, reason: { code: 'insufficient_resource' } }],
    'Journal lore only, deduction refused here',
    [],
    [],
  ),
  play: async ({ canvas, userEvent }) => {
    const card = await canvas.findByRole('button', { name: 'Think it through' });
    await userEvent.click(card);
    await waitFor(() => expect(card).toHaveTextContent(/^Think it through\s+\S/));
    await expect(card).not.toHaveTextContent(/do that here/);
    if (canvas.queryByText('Nothing written yet.')) throw new Error('empty line above Lore');
  },
};
// Toolbox row FD6: the Chronicle (book-ui.md, Chronicle details) under the Journal; the latest day
// open, earlier days collapsed, a story-point line in body type. Lines are the recap sampler's narration.
const TICK = 'The poison burns in your veins.';
const chronicleStory = (name: string, chronicle: object[]): StoryObj => ({
  ...pageStory({ ...JournalView, chronicle }),
  name,
});
const day1 = {
  day: 1,
  lines: [
    { line: 'A dart pricks your arm. Cold spreads from the wound.', count: 1 },
    { line: TICK, count: 11 },
    { line: 'The poison fades from your blood.', count: 1 },
  ],
  milestones: new Set<string>(),
};
export const JournalChronicle: StoryObj = {
  ...chronicleStory('Journal chronicle, one day', [day1]),
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'Day 1, hide' });
    await canvas.findByText(`${TICK} (11 times)`);
  },
};
export const JournalChronicleDays: StoryObj = {
  ...chronicleStory('Journal chronicle, two days and a milestone', [
    day1,
    {
      day: 7,
      lines: [
        { line: 'You find the lost child.', count: 1 },
        { line: 'The chill passes.', count: 1 },
      ],
      milestones: new Set(['You find the lost child.']),
    },
  ]),
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'Day 1, show' });
    await canvas.findByLabelText('You find the lost child., story point');
    if (canvas.queryByText(`${TICK} (11 times)`)) throw new Error('earlier day open');
  },
};

// The showcase authors no ancestry, so the page takes a synthetic view and one choose button.
// Breaks: a choice shows no button, or the button is not matched to its ancestry.
export const Ancestry: StoryObj = {
  name: 'Ancestry',
  render: () => (
    <AncestryPage
      view={
        { ancestry_choices: [{ key: 'hill', description: 'Hill folk, steady on stone.' }] } as never
      }
      text={(k) => k}
      buttons={[
        {
          action_key: 'choose_ancestry',
          label: 'Choose hill',
          input: { ancestry: 'hill' },
        } as never,
      ]}
      pending={false}
      press={() => {}}
    />
  ),
};

export const Credits: StoryObj = { render: () => <CreditsPage back={() => {}} /> };
