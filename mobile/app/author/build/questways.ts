// What starts, ends and names a quest, as lines that each open their home (quest.tsx draws them): read from the
// compiled game (kernel/ts/play/questpath.ts) and the story's links.
import { questPath, type Way } from '../../../../kernel/ts/play/questpath.ts';
import { refString, type DefinitionRef } from '../../../../kernel/ts/play/now.ts';
import { answerWords, lineName, toLine } from './conversation.tsx';
import type { Obj } from './formwrite.ts';
import { given } from './given.ts';
import { opening, ruleRows, type Row } from './homes.tsx';
import { known } from './known.ts';
import { oneName } from './refs.ts';

const WORDS = {
  offers: (who: string) => `${who} offers it`,
  answer: (words: string, who: string) => `“${words}” to ${who}`,
  says: (who: string, words: string) => `${who}: ${words}`,
};
export const kindOf = (ref: string) => ref.slice(ref.indexOf(':') + 1, ref.lastIndexOf('/'));
export const nameOf = (ref: string) => oneName(ref, known.files, known.story, known.rooms);
const canon = () => (given?.canon() ?? {}) as unknown as Record<string, Record<string, Obj>>;
/** Quest `ref` as compiled; none for one the game does not hold yet. */
export const madeQuest = (ref: string) => canon().quests?.[ref];
export const pathOf = (ref: string) => questPath(canon(), ref);
/** Whether the game holds rule `key` yet. */
export const inGame = (key: string) =>
  Object.keys(canon().reactions ?? {}).some((r) => r.endsWith(`/${key}`));
/** The rooms whose entering sets off a rule of `ways`; every room, for a rule that waits for any. */
export const entered = (ways: Way[]) =>
  ways.flatMap(({ ref }) => {
    const on = canon().reactions?.[ref]?.on as {
      event: string;
      room?: DefinitionRef;
      npc?: object;
    };
    if (on?.event !== 'entity_entered_room' || on.npc) return [];
    return on.room ? [on.room.key] : known.rooms.map((r) => r.key);
  });
const speaker = (talk: string) => {
  const npc = canon().dialogues?.[talk]?.npc as DefinitionRef | undefined;
  return npc ? nameOf(refString(npc)) : nameOf(talk);
};

const sections = { reaction: 'reactions' } as Record<string, string>;
/** The rule as its author wrote it: a stretch after a wait is the rule's (the compiler parts them), a copy for one room of
 * an area its area's. The name of the first is the second's, so a rule is told once. */
export function written(ref: string) {
  const own = known.files[ref] ?? known.story?.bundled?.[ref];
  const whole = own ? ref : ref.replace(/_wait_\d+$/, '');
  const rule = canon()[sections[kindOf(ref)] ?? '']?.[whole] ? whole : ref;
  const home = known.story?.homes?.[rule];
  return { ref: rule, once: home?.rule ? `${home.from} ${home.rule}` : rule };
}
/** The steps of rule `ref` as compiled, its stretches after a wait too. */
export const stepsOf = (ref: string) =>
  Object.entries(canon().reactions ?? {}).flatMap(([r, d]) =>
    written(r).ref === ref ? ((d.steps ?? []) as Obj[]) : [],
  );
/** Whether rule `ref` waits for an end of a quest: its `event`, `outcome`. */
export const waitsFor = (ref: string, event: string, outcome: string) => {
  const on = canon().reactions?.[ref]?.on as Obj | undefined;
  return on?.event === event && on.outcome === outcome;
};
/** A line for each thing of `all` that acts on a quest. */
export function wayRows(all: Way[]): Row[] {
  const seen = new Set<string>();
  const ways = all.flatMap(({ ref, answer }) => {
    const w = written(ref);
    const once = `${w.once} ${answer ?? ''}`;
    return seen.has(once) ? [] : (seen.add(once), [{ ref: w.ref, answer }]);
  });
  // together, so two with one *when* are told apart
  const rules = ruleRows(ways.flatMap((w) => (kindOf(w.ref) === 'reaction' ? [w.ref] : [])));
  return ways.map(({ ref, answer }) => {
    const key = `${ref} ${answer ?? ''}`;
    const kind = kindOf(ref);
    if (kind === 'reaction') return { ...rules.find((r) => r.key === ref)!, key };
    if (kind !== 'dialogue') return { key, words: nameOf(ref), open: opening(ref) };
    const who = speaker(ref);
    const words = answer
      ? WORDS.answer(answerWords(ref, answer), who)
      : WORDS.says(who, lineName(ref));
    return { key, words, open: () => toLine(ref, answer) };
  });
}
/** The line for whoever or whatever offers it: a person's page, or the page of the room it is in. */
export const offerRow = (ref: string): Row => ({
  key: `offer ${ref}`,
  words: WORDS.offers(nameOf(ref)),
  open: () => known.open(`${kindOf(ref)}:${ref.slice(ref.lastIndexOf('/') + 1)}`),
});
/** What names the quest and neither starts, ends nor follows it: what goes on while it runs. */
export function between(ref: string): Way[] {
  const p = pathOf(ref);
  const ends = [...(p?.endings ?? []), ...(p?.failures ?? [])].flatMap((e) => e.by);
  const said = new Set([...(p?.starts ?? []), ...ends, ...(p?.after ?? [])].map((w) => w.ref));
  const kinds = ['reaction', 'dialogue', 'action', 'scene', 'npc', 'item', 'room'];
  const from = (known.story?.graph.edges ?? []).flatMap((e) =>
    e.to === ref && e.from !== p?.offer && !said.has(e.from) && kinds.includes(kindOf(e.from))
      ? [e.from]
      : [],
  );
  return [...new Set(from)].map((r) => ({ ref: r }));
}

const questRow = (ref: string) => ({
  key: ref,
  words: nameOf(ref),
  open: () => {
    const file = known.files[ref];
    known.open(
      file
        ? `quest:${ref.slice(ref.lastIndexOf('/') + 1)}`
        : `def:${known.story?.bundled?.[ref] ?? ''}`,
    );
  },
});
/** The quests person or room `ref` offers. */
export const offeredBy = (ref: string): Row[] =>
  Object.keys(canon().quests ?? {}).flatMap((q) => (pathOf(q)?.offer === ref ? [questRow(q)] : []));
/** The quests conversation `ref` starts or ends. */
export function questsIn(ref: string) {
  const d = canon().dialogues?.[ref];
  const answers = Object.values((d?.choices ?? {}) as Record<string, Obj>);
  const named = [d?.quest, ...answers.map((a) => a.accept)].filter(Boolean) as DefinitionRef[];
  return [...new Set(named.map(refString))].map(questRow);
}
