// The playtest page's readers (play.tsx; slice 8): Game state, Why and Last step.
// They read panel.tsx's state and trace (placeHooks) and ask the watcher's POST
// /__author/why; none changes the game. Numbers is numbers.tsx, drawn with the line helpers here.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import {
  changedFacts,
  changedQuests,
  looked,
  lookedLine,
  pairViews,
  type Paired,
  type Report as Stepped,
} from '../../../../kernel/ts/play/step.ts';
import type { Row as Told } from '../../../../kernel/ts/play/why_words.ts';
import { space, type } from '../../book/tokens.ts';
import { unwritten } from '../prose_rules.ts';
import { clockWords, type shown } from '../shown.ts';
import { ink } from './build.ts';
import { known } from './known.ts';
import { inRow, row } from './roomedit.tsx';
import { act } from './sheet.tsx';
import { sheetOf } from './story.tsx';
import { fieldOf } from './cheats.tsx';
import { listed as folded, type Row } from './homes.tsx';
import { oneName } from './refs.ts';

// Placeholders: the owner writes the words.
export const WORDS = {
  tabs: ['Game state', 'Why', 'Last step'],
  noBook: 'Game not loaded',
  room: 'Room',
  people: 'People',
  held: 'Inventory',
  unwritten: 'Unwritten', // ruling 9: never `~`
  pools: 'Pools',
  statuses: 'Statuses',
  clock: 'Clock',
  choice: (prompt: string) => `Choice: ${prompt}`,
  search: 'Search quests and facts',
  quests: 'Quests',
  facts: 'Facts',
  unset: 'unset',
  byDefault: ' (default)',
  whyHere: 'Why, in this room',
  noOffers: 'No actions or dialogues here.',
  answer: (ok: Told['ok']) => (ok === 'depends' ? 'depends on the target' : ok ? 'yes' : 'no'),
  firstStep: 'Take a step in the game first.',
  offPast: (n: number) =>
    `Step is off past ${n} steps; jump to a checkpoint. The replay re-runs the whole path each step.`,
  step: (n: number, told?: Stepped) =>
    `Step ${n}${told ? ` · ${told.command} ${told.outcome}` : ''}`,
  asked: (ms: number, slow: boolean) => `asked in ${ms} ms${slow ? ' (slow)' : ''}`,
  factsChanged: (n: number) => `Facts changed (${n})`,
  questsChanged: (n: number) => `Quests changed (${n})`,
  rulesLooked: (n: number) => `Rules checked (${n})`,
  none: 'none',
  noneMatched: 'none matched',
  asking: 'Loading…',
  full: 'Full report',
};
const BUDGET = 400; // steps: past this the replay's cost is the story
const SLOW_MS = 2000; // a report slower than this says slow; it is not hidden

/** panel.tsx's stateOf, the fields read here. */
export type State = {
  hash: string;
  steps: readonly unknown[];
  facts: { row: string; id: string; key: string; value?: unknown; set?: boolean }[];
  shown: ReturnType<typeof shown>;
};
/** What placeHooks hands in for the readers: the state message and the game's trace. */
export type Reader = { state: () => State; game: { trace: () => string[] } };

type Tone = 'fg' | 'dim' | 'danger';
type Line = { text: string; tone?: Tone; head?: boolean; depth?: number };
export const head = (text: string): Line => ({ text, head: true });
export const dim = (text: string): Line => ({ text, tone: 'dim' });
export const danger = (text: string): Line => ({ text, tone: 'danger' });
export const draw = (rows: (Line | ReactNode)[]) =>
  rows.map((r, i) =>
    r && typeof r === 'object' && 'text' in r ? (
      <View
        key={`read ${i}`}
        style={{ ...row, paddingLeft: space.md * (1 + (r.depth ?? 0)) /* mutate-skip: layout */ }}
      >
        <Text
          style={
            r.head ? { ...type.label, color: ink('dim') } : { ...inRow, color: ink(r.tone ?? 'fg') }
          }
        >
          {r.text}
        </Text>
      </View>
    ) : (
      r
    ),
  );
const listed = (title: string, items: string[]) => [
  head(title),
  ...items.map((t) => ({ text: unwritten(t) ? WORDS.unwritten : t })),
  ...(items.length ? [] : [dim(WORDS.none)]),
];
export const cols = (rows: string[][]) =>
  rows.map((r, i) => (i ? { text: r.join(' · ') } : dim(r.join(' · '))));

const ask = (sent: object) =>
  fetch('/__author/why', { method: 'POST', body: JSON.stringify(sent) }).then(async (r) => ({
    ok: r.ok,
    told: (await r.json()) as unknown,
  }));

/** The game as the view shows it now, then facts and quests as the kernel holds them. */
function stateRows({ shown, facts }: State) {
  return [
    head(WORDS.room),
    { text: shown.room },
    ...listed(WORDS.people, shown.people),
    ...listed(WORDS.held, shown.held),
    ...listed(
      WORDS.pools,
      shown.pools.map((p) => `${p.key} ${p.current}/${p.maximum} ${p.band}`),
    ),
    ...listed(
      WORDS.statuses,
      shown.statuses.map((s) => s.label),
    ),
    head(WORDS.clock),
    { text: clockWords(shown.clock) },
    ...(shown.choice ? listed(WORDS.choice(shown.choice.prompt), shown.choice.options) : []),
    <View key="find" style={row}>
      {fieldOf(typed)(WORDS.search, 'state')}
    </View>,
    ...questRows(shown.quests),
    ...factRows(facts),
  ];
}
const questRows = (quests: State['shown']['quests']) =>
  sought(
    WORDS.quests,
    quests.map((q) => {
      const ref = known.nodes.find((n) => n.kind === 'quest' && n.ref.endsWith(`/${q.quest}`))?.ref;
      const name = ref ? oneName(ref, known.files, known.story, known.rooms) : q.quest;
      const open = () => known.open(sheetOf(ref) ?? `flow:${ref}`);
      return { key: `quest ${q.quest}`, words: `${name}: ${q.state.replaceAll('_', ' ')}`, open };
    }),
  );
const factRows = (facts: State['facts']) =>
  sought(
    WORDS.facts,
    facts
      .toSorted((a, b) => Number(b.set ?? false) - Number(a.set ?? false)) // what play set comes first
      .map((f) => ({
        key: `fact ${f.row}`,
        words: `${f.key.replaceAll('_', ' ')}: ${f.value === undefined ? WORDS.unset : `${typeof f.value === 'boolean' ? YES[String(f.value)] : f.value}${f.set ? '' : WORDS.byDefault}`}`,
        open: () => known.open(`trace:${f.id}`), // what sets it and what reads it
        dim: !f.set,
      })),
  );
const YES: Record<string, string> = { true: 'yes', false: 'no' };
const typed: Record<string, string> = {}; // the search's words
/** `rows` that hold what the search says, folded when there are many; a row opens its home. */
function sought(title: string, rows: Row[]) {
  const asked = typed.state?.trim().toLowerCase().replaceAll('_', ' ') ?? ''; // a fact's key reads with spaces, its value may not
  const hits = rows.filter((r) => r.words.toLowerCase().replaceAll('_', ' ').includes(asked));
  return [head(title), ...(hits.length ? folded(`state ${title}`, hits) : [dim(WORDS.none)])];
}

const toldLine = (l: Told) => ({
  text: `${WORDS.answer(l.ok)}: ${l.text}`,
  tone: l.ok === false ? ('danger' as const) : undefined,
  depth: l.depth,
});
let why: { at: string; key: string; lines?: Told[]; report?: unknown; error?: string } | undefined;
let full = false; // the Full report fold, open or shut
/** The answer's whole report, folded under its lines. */
const fullRows = (report: unknown) => [
  <View key="full" style={row}>
    {act(WORDS.full, () => ((full = !full), known.redraw()), full)}
  </View>,
  ...(full ? [{ text: JSON.stringify(report, null, 1) }] : []),
];
/** Why an action or dialogue of this room is or is not on offer now (kernel/ts/play/why.ts). */
function whyRows(g: Reader, state: State) {
  const at = JSON.stringify(state);
  const told = why?.at === at ? why : undefined; // true of the world it was asked on, no other
  const pick = (on: 'action' | 'dialogue') => (key: string) =>
    act(
      key,
      () =>
        void Promise.resolve()
          .then(() => ask({ trace: g.game.trace(), [on]: key }))
          .then(
            (r) =>
              r.ok
                ? { at, key, lines: (r.told as { lines: Told[] }).lines, report: r.told }
                : { at, key, error: String(r.told) },
            (err: Error) => ({ at, key, error: err.message }),
          )
          .then((t) => ((why = t), (full = false), known.redraw())), // a new answer, its report shut
      undefined,
      `${on} ${key}`,
      told?.key === key,
    );
  const { action, dialogue } = state.shown.offers;
  return [
    head(WORDS.whyHere),
    action.length || dialogue.length ? (
      <View key="offers" style={row}>
        {[...action.map(pick('action')), ...dialogue.map(pick('dialogue'))]}
      </View>
    ) : (
      dim(WORDS.noOffers)
    ),
    ...(told?.error ? [danger(told.error)] : []),
    ...(told?.lines ? [head(told.key), ...told.lines.map(toldLine), ...fullRows(told.report)] : []),
  ];
}

let views: Paired = {};
let report: { at: string; told?: Stepped; ms?: number; error?: string } | undefined;
let asked = ''; // the step the report was asked for, once each
const atOf = (s: State) => `${s.hash}:${s.steps.length}`;
/** Folds the game's state into the before/after pair; play.tsx `updated` calls it on every update. */
export function stepped(g: Reader | undefined) {
  const s = g?.state();
  if (!s) return;
  views = pairViews(views, atOf(s), { facts: s.facts, quests: s.shown.quests });
}
function askStep(g: Reader, at: string) {
  if (asked === at) return;
  asked = at;
  const began = performance.now();
  void Promise.resolve()
    .then(() => ask({ trace: g.game.trace() }))
    .then(
      (r) =>
        r.ok
          ? { at, told: r.told as Stepped, ms: Math.round(performance.now() - began) }
          : { at, error: String(r.told) },
      (err: Error) => ({ at, error: err.message }),
    )
    .then((t) => t.at === asked && ((report = t), known.redraw())); // a late reply for an older step is dropped
}
/** A rule that looked: its name opens its sheet when the last /story named its file,
 * its verdict beside it, red when it did not fire. */
function ruleRow(x: Stepped['reactions'][number]) {
  const line = lookedLine(x);
  const tone = line.ok === false ? ('danger' as const) : undefined;
  const sheet = sheetOf(x.rule); // the explainer names a rule by its ref (why.ts)
  if (!sheet) return { text: `${x.rule} ${line.text}`, tone };
  return (
    <View key={`rule ${x.rule}`} style={row}>
      {act(x.rule, () => known.open(sheet), undefined, `rule ${x.rule}`)}
      <Text style={{ ...inRow, color: ink(tone ?? 'fg') }}>{line.text}</Text>
    </View>
  );
}
/** What the last step changed, and every rule whose trigger matched it. */
function stepRows(g: Reader, state: State) {
  const ordinal = state.steps.length;
  if (!ordinal) return [dim(WORDS.firstStep)];
  if (ordinal > BUDGET) return [dim(WORDS.offPast(BUDGET))];
  const at = atOf(state);
  askStep(g, at);
  const told = report?.at === at ? report : undefined;
  const value = (v: unknown) => (v === null || v === undefined ? WORDS.unset : JSON.stringify(v));
  const facts = changedFacts(views.before, views.after);
  const quests = changedQuests(views.before, views.after);
  const rules = looked(told?.told);
  return [
    head(WORDS.step(ordinal, told?.told)),
    ...(told?.error ? [danger(told.error)] : []),
    ...(told?.ms === undefined ? [] : [dim(WORDS.asked(told.ms, told.ms > SLOW_MS))]),
    head(WORDS.factsChanged(facts.length)),
    ...facts.map((f) => ({ text: `${f.key} ${value(f.from)} → ${value(f.to)}` })),
    ...(facts.length ? [] : [dim(WORDS.none)]),
    head(WORDS.questsChanged(quests.length)),
    ...quests.map((q) => ({ text: `${q.quest} ${q.from} → ${q.to}` })),
    ...(quests.length ? [] : [dim(WORDS.none)]),
    head(WORDS.rulesLooked(rules.length)),
    ...rules.map(ruleRow),
    ...(rules.length ? [] : [dim(told?.told ? WORDS.noneMatched : WORDS.asking)]),
  ];
}

/** The rows of the reader named `tab` (a WORDS.tabs entry), for this game. */
export function readRows(tab: string, g: Reader | undefined) {
  const state = g?.state();
  if (!g || !state) return draw([dim(WORDS.noBook)]);
  const [, whyTab, stepTab] = WORDS.tabs;
  return draw(
    tab === whyTab ? whyRows(g, state) : tab === stepTab ? stepRows(g, state) : stateRows(state),
  );
}
