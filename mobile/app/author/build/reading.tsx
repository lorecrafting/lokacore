// The playtest page's readers (play.tsx): Game state and Last step.
// They read panel.tsx's state and trace (placeHooks) and ask the watcher's POST
// /__author/why; none changes the game. Numbers is numbers.tsx, drawn with the line helpers here.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import {
  changedFacts,
  looked,
  pairViews,
  type Paired,
  type Report as Stepped,
} from '../../../../kernel/ts/play/step.ts';
import {
  lines,
  told as sayTold,
  type Line as Cond,
  type Obj,
} from '../../../../kernel/ts/play/say.ts';
import { buildType, space } from '../../book/tokens.ts';
import { unwritten } from '../prose_rules.ts';
import { clockWords, type shown } from '../shown.ts';
import { ink } from './build.ts';
import { known } from './known.ts';
import { oftenSaid } from './rulepage.tsx'; // a cycle: read at render time only
import { inRow, row } from './roomedit.tsx';
import { names } from './sentencepick.tsx';
import { sheetOf } from './story.tsx';
import { fieldOf } from './cheats.tsx';
import { fileOf, listed as folded, ruleRows, type Row } from './homes.tsx';
import { pool } from './itemsaid.ts';
import { oneName } from './refs.ts';
import { valueAt } from './madepage.tsx'; // a cycle: read at render time only
import { meant } from './things.ts';
import { spaced, stateWords } from './questwalk.tsx';

// Placeholders: the owner writes the words.
export const WORDS = {
  tabs: ['Game state', 'Last step'],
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
  firstStep: 'Take a step in the game first.',
  offPast: (n: number) =>
    `Step is off past ${n} steps; jump to a checkpoint. The replay re-runs the whole path each step.`,
  step: (n: number, told?: Stepped) =>
    `Step ${n}${told ? ` · ${told.command} ${told.outcome}` : ''}`,
  asked: (ms: number, slow: boolean) => `asked in ${ms} ms${slow ? ' (slow)' : ''}`,
  factsChanged: (n: number) => `Facts changed (${n})`,
  questsChanged: (n: number) => `Quests changed (${n})`,
  rulesLooked: (n: number) => `Rules checked (${n})`,
  ran: (n: number) => (n > 1 ? `Ran ${n} times.` : 'Ran.'),
  notRun: (why: string) => `Not run: ${why}`,
  onlyIf: (what: string) => `only if ${what}.`,
  waits: 'Not run.',
  unmet: 'its condition does not hold.',
  none: 'none',
  noneMatched: 'none matched',
  asking: 'Loading…',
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
            r.head
              ? { ...buildType.heading, color: ink('dim') }
              : { ...inRow, color: ink(r.tone ?? 'fg') }
          }
        >
          {r.text}
        </Text>
      </View>
    ) : (
      r
    ),
  );
const inWords = (t: string) => (unwritten(t) ? WORDS.unwritten : t);
const listed = (title: string, items: string[]) => [
  head(title),
  ...items.map((t) => ({ text: inWords(t) })),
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
    ...listed(WORDS.room, [shown.room]),
    ...listed(WORDS.people, shown.people),
    ...listed(WORDS.held, shown.held),
    ...listed(
      WORDS.pools,
      shown.pools.map((p) => `${pool(spaced(p.key))} ${p.current}/${p.maximum} ${inWords(p.band)}`),
    ),
    ...listed(
      WORDS.statuses,
      shown.statuses.map((s) => s.label),
    ),
    head(WORDS.clock),
    { text: clockWords(shown.clock) },
    ...(shown.choice
      ? listed(WORDS.choice(inWords(shown.choice.prompt)), shown.choice.options)
      : []),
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
    quests.map(({ quest, state }) => {
      const at = known.nodes.find((n) => n.kind === 'quest' && n.ref.endsWith(`/${quest}`));
      return questRow({ quest: at?.ref ?? quest, state });
    }),
  );
/** A quest by name with its state, and the name of the ending it came to. */
const questRow = ({ quest, state, outcome }: Stepped['quests'][number]): Row => ({
  key: `quest ${quest}`,
  words: `${oneName(quest, known.files, known.story, known.rooms)}: ${stateWords(state)}${outcome ? `, ${spaced(outcome)}` : ''}`,
  open: () => known.open(sheetOf(quest) ?? `flow:${quest}`),
});
/** A fact by what it means, else its key as words; whose it is stays beside it. */
const factName = ({ id, key }: { id: string; key: string }) => {
  const own = id.slice(id.lastIndexOf('/') + 1);
  return `${meant(id) ?? spaced(own)}${key.slice(own.length)}`;
};
const valueOf = (v: unknown) =>
  v === undefined || v === null ? WORDS.unset : typeof v === 'boolean' ? YES[String(v)] : String(v);
const factRows = (facts: State['facts']) =>
  sought(
    WORDS.facts,
    facts
      .toSorted((a, b) => Number(b.set ?? false) - Number(a.set ?? false)) // what play set comes first
      .map((f) => ({
        key: `fact ${f.row}`,
        words: `${factName(f)}: ${valueOf(f.value)}${f.set || f.value === undefined ? '' : WORDS.byDefault}`,
        seek: f.key,
        open: () => known.open(`trace:${f.id}`), // what sets it and what reads it
        dim: !f.set,
      })),
  );
const YES: Record<string, string> = { true: 'yes', false: 'no' };
const typed: Record<string, string> = {}; // the search's words
/** `rows` that hold what the search says, folded when there are many; a row opens its home. */
function sought(title: string, rows: (Row & { seek?: string })[]) {
  const asked = typed.state?.trim().toLowerCase().replaceAll('_', ' ') ?? ''; // a fact's key reads with spaces, its value may not
  const hits = rows.filter((r) =>
    `${r.words} ${r.seek ?? ''}`.toLowerCase().replaceAll('_', ' ').includes(asked),
  );
  return [head(title), ...(hits.length ? folded(`state ${title}`, hits) : [dim(WORDS.none)])];
}

let views: Paired = {};
let report: { at: string; told?: Stepped; ms?: number; error?: string } | undefined;
let asked = ''; // the step the report was asked for, once each
const atOf = (s: State) => `${s.hash}:${s.steps.length}`;
/** Folds the game's state into the before/after pair; play.tsx `updated` calls it on every update. */
export function stepped(g: Reader | undefined) {
  const s = g?.state();
  if (!s) return;
  views = pairViews(views, atOf(s), { facts: s.facts });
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
type Checked = Stepped['reactions'][number];
/** Why rule `x` did not run, as its page says it: how often it may, else the first condition of its own that did not
 * hold. One within a group settles nothing by itself, so the group reads as the whole. */
function notRun({ rule, when }: Checked) {
  const leafOf = (l: Cond) => valueAt(when, l.at) as Obj & { held: number }; // how many times it held (why.ts)
  const all = lines(when, names);
  const failed = all.find((l) => l.pieces && !l.depth && l.not === leafOf(l).held > 0);
  // with no group left to blame, it waits (`after`), or each condition held at one time or another
  if (!failed) return all.some((l) => l.group) ? WORDS.notRun(WORDS.unmet) : WORDS.waits;
  const { fact, at_least } = leafOf(failed) as { fact?: { key: string }; at_least?: number };
  // `once` and `cooldown` are played as a fact of the rule's own (lib/loka/content/reaction_once.ex)
  const own = { done: { once: true }, at: { cooldown: at_least } } as Record<string, Obj>;
  const key = `${rule.slice(rule.lastIndexOf('/') + 1)}_`;
  const often = fact?.key.startsWith(key) && own[fact.key.slice(key.length)];
  if (!often) return WORDS.notRun(WORDS.onlyIf(sayTold(failed.pieces!)));
  const [said] = oftenSaid(often, (text) => text);
  return WORDS.notRun(said!.join('').replace(/^It/, 'it'));
}
/** The rules that looked, named as every list names one, those that ran first; past each its verdict, red when it did not. */
function ruleLines(rules: Checked[]): Row[] {
  const ran = rules.toSorted((a, b) => Number(!a.fired) - Number(!b.fired));
  return ruleRows(ran.map((x) => x.rule)).map((r, i) => {
    const { fired } = ran[i]!;
    const end = (
      <Text style={{ ...inRow, color: ink(fired ? 'fg' : 'danger') }}>
        {fired ? WORDS.ran(fired) : notRun(ran[i]!)}
      </Text>
    );
    return { ...r, end, open: fileOf(r.key) ? r.open : undefined };
  });
}
/** What the last step changed, and every rule whose trigger matched it. */
function stepRows(g: Reader, state: State) {
  const ordinal = state.steps.length;
  if (!ordinal) return [dim(WORDS.firstStep)];
  if (ordinal > BUDGET) return [dim(WORDS.offPast(BUDGET))];
  const at = atOf(state);
  askStep(g, at);
  const told = report?.at === at ? report : undefined;
  const facts = changedFacts(views.before, views.after).map((f) => ({
    ...f,
    id: state.facts.find((own) => own.key === f.key)?.id ?? f.key,
  }));
  const quests = told?.told?.quests;
  const rules = looked(told?.told);
  const waits = told?.error ? [] : [dim(WORDS.asking)]; // refused, its words are above
  return [
    head(WORDS.step(ordinal, told?.told)),
    ...(told?.error ? [danger(told.error)] : []),
    ...(told?.ms === undefined ? [] : [dim(WORDS.asked(told.ms, told.ms > SLOW_MS))]),
    head(WORDS.factsChanged(facts.length)),
    ...facts.map((f) => ({ text: `${factName(f)}: ${valueOf(f.from)} → ${valueOf(f.to)}` })),
    ...(facts.length ? [] : [dim(WORDS.none)]),
    head(WORDS.questsChanged(quests?.length ?? 0)),
    ...folded('step quests', (quests ?? []).map(questRow)),
    ...(quests?.length ? [] : quests ? [dim(WORDS.none)] : waits),
    head(WORDS.rulesLooked(rules.length)),
    ...folded('step rules', ruleLines(rules)),
    ...(rules.length ? [] : told?.told ? [dim(WORDS.noneMatched)] : waits),
  ];
}

/** The rows of the reader named `tab` (a WORDS.tabs entry), for this game. */
export function readRows(tab: string, g: Reader | undefined) {
  const state = g?.state();
  if (!g || !state) return draw([dim(WORDS.noBook)]);
  const [, stepTab] = WORDS.tabs;
  return draw(tab === stepTab ? stepRows(g, state) : stateRows(state));
}
