// What a player goes through in a quest, from who offers it to what follows its end, folded behind one press at the head of
// its own page (quest.tsx), and where the playtest stands in it.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { refString, type DefinitionRef, type Policy } from '../../../../kernel/ts/play/now.ts';
import type { Ending } from '../../../../kernel/ts/play/questpath.ts';
import { lines, told } from '../../../../kernel/ts/play/say.ts';
import { timeLeft } from '../../book/model.ts';
import { dur } from '../../book/words.ts';
import { buildType, size, space } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { opened, toggle, type Obj } from './formwrite.ts';
import { given } from './given.ts';
import { heading, listed, type Row } from './homes.tsx';
import { between, kindOf, nameOf, offerRow, pathOf, wayRows } from './questways.ts';
import { row } from './roomedit.tsx';
import { WORDS as SENTENCE } from './sentence.tsx';
import { names } from './sentencepick.tsx';
import { act } from './sheet.tsx';
import { goThere, whereWords } from './whynot.tsx';

const WORDS = {
  walk: 'Walkthrough',
  start: 'Start',
  between: 'While it runs',
  goal: 'Goal',
  endings: 'Endings',
  failure: 'Failure',
  after: 'What follows',
  here: (part: string) => `${part} · the playtest is here`,
  play: (state: string) => `In the playtest: ${state}.`,
  notStarted: 'not started',
  states: {
    active: 'running',
    objectives_complete: 'the goal is met',
    resolved: 'ended',
    failed: 'failed',
    abandoned: 'given up',
  } as Record<string, string>,
  where: (who: string, at: string) => `${who} is ${at}.`,
  done: 'once the goal is met',
  late: 'time runs out',
  lateAfter: (time: string) => `time runs out ${time} of game time after it starts`,
  item: (name: string) => `the player gets ${name} after it starts`,
  led: (name: string) => `a patrol led by ${name}`,
  expedition: 'the expedition is walked to its end',
};
const SAID = { ...buildType.note, color: ink('dim'), paddingHorizontal: space.md } as const; // mutate-skip: style
/** A dim line of a quest's page that no press opens. */
export const line = (words: string, key: string) => (
  <Text key={key} style={SAID}>
    {words}
  </Text>
);
/** Controls beside each other. */
export const lined = (key: string, ...of: ReactNode[]) => (
  <View key={key} style={row}>
    {of}
  </View>
);
export const spaced = (key: string) => key.replaceAll('_', ' ');
/** A quest's state in the words its own page says. */
export const stateWords = (state: string) => WORDS.states[state] ?? spaced(state);

/** The state quest `ref` is in on the playtest, and its time left; none where no game runs. */
function played(ref: string) {
  const journal = given?.game.world && given.game.view().view.journal;
  if (!journal) return undefined;
  const q = journal.find((j) => refString(j.quest) === ref);
  return { state: q?.state as string | undefined, left: q?.remaining };
}
const UNDER = { ...row, justifyContent: 'center', marginBottom: space.md } as const; // mutate-skip: layout, under the title
/** Its state in the playtest, its limit, and, not started, where whoever offers it is. */
export function playLine(ref: string) {
  const at = ref && played(ref);
  if (!at) return null;
  const state = at.state ? stateWords(at.state) : WORDS.notStarted;
  const left = at.left === undefined ? '' : `, ${timeLeft(at.left)}`;
  const offer = at.state ? undefined : pathOf(ref)?.offer;
  const [w, who] = [given!.game.world!(), offer && kindOf(offer) === 'npc' ? offer : undefined];
  return (
    <View key="play" style={UNDER}>
      <Text style={{ ...SAID, paddingHorizontal: 0 }}>
        {WORDS.play(state + left)}
        {who ? ` ${WORDS.where(nameOf(who), whereWords(w, who))}` : ''}
      </Text>
      {who ? goThere(w, who, who) : null}
    </View>
  );
}

/** The goal in words. */
function goalRows(q: Obj): Row[] {
  const goal = (q.objective ?? {}) as {
    evidence?: string;
    policy?: Policy;
    item_acquired?: DefinitionRef;
  };
  const patrol = q.patrol as { npc: DefinitionRef } | undefined;
  const said =
    goal.item_acquired !== undefined
      ? [WORDS.item(nameOf(refString(goal.item_acquired)))]
      : goal.evidence === 'patrol' && patrol
        ? [WORDS.led(nameOf(refString(patrol.npc)))]
        : goal.evidence === 'expedition'
          ? [WORDS.expedition]
          : goal.policy
            ? lines(goal.policy, names).map((l) =>
                l.pieces ? told(l.pieces) : SENTENCE.heads[l.group!][l.not ? 1 : 0]!,
              )
            : [];
  return said.map((words, i) => ({ key: `goal ${i}`, words }));
}
/** When the time limit `limit` runs out, in words. */
export const late = (limit: unknown) => {
  const after = (limit as { after?: number } | undefined)?.after;
  return after === undefined ? WORDS.late : WORDS.lateAfter(dur(after));
};
type Part = { name: string; rows: Row[]; at: (string | undefined)[] };
/** The endings, a line for each thing that brings one; `itself`: how the engine brings its own. */
export const endRows = (ends: Ending[], itself: string = WORDS.done): Row[] =>
  ends.flatMap(({ outcome, by, own }) => {
    const say = (words: string) => `${spaced(outcome)}: ${words}`;
    const ways = wayRows(by).map((r) => ({
      ...r,
      key: `${outcome} ${r.key}`,
      words: say(r.words),
    }));
    return own ? [...ways, { key: outcome, words: say(itself) }] : ways;
  });
/** What a player goes through, part by part; `at`: the states the play stands there in. */
function steps(ref: string, q: Obj): Part[] {
  const p = pathOf(ref)!;
  const all: Part[] = [
    {
      name: WORDS.start,
      rows: [...(p.offer ? [offerRow(p.offer)] : []), ...wayRows(p.starts)],
      at: [undefined],
    },
    { name: WORDS.between, rows: wayRows(between(ref)), at: ['active'] },
    { name: WORDS.goal, rows: goalRows(q), at: ['active'] },
    { name: WORDS.endings, rows: endRows(p.endings), at: ['objectives_complete', 'resolved'] },
    { name: WORDS.failure, rows: endRows(p.failures, late(q.deadline)), at: ['failed'] },
    { name: WORDS.after, rows: wayRows(p.after), at: [] },
  ];
  return all.filter((s) => s.rows.length);
}
const LONG = 10; // a longer walkthrough folds each part but the one the play is at. mutate-skip: uncalibrated design value
// read, beside the page it is a summary of. mutate-skip: layout
const INSIDE = {
  borderLeftWidth: size.rule,
  borderColor: ink('dim'),
  marginLeft: space.md,
  marginBottom: space.lg,
} as const;
/** The walkthrough: the press that opens it, and what it opens. */
export function walkthrough(ref: string, q: Obj) {
  const fold = `walk ${ref}`;
  const open = opened.has(fold);
  const at = played(ref);
  const parts = open ? steps(ref, q) : [];
  const long = parts.reduce((n, s) => n + s.rows.length, 0) > LONG;
  const now = at && parts.find((s) => s.at.includes(at.state));
  return {
    turn: act(WORDS.walk, () => toggle(fold), open, fold),
    body: open && (
      <View key="walk" testID="loka-walkthrough" style={INSIDE}>
        {parts.map((s) => [
          heading(s === now ? WORDS.here(s.name) : s.name),
          ...listed(`${fold} ${s.name}`, s.rows, s === now ? Infinity : long ? 1 : undefined),
        ])}
      </View>
    ),
  };
}
