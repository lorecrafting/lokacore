// What starts, ends and names a quest, as lines that each open their home (quest.tsx draws them; slice 9): read from the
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
const speaker = (talk: string) => {
  const npc = canon().dialogues?.[talk]?.npc as DefinitionRef | undefined;
  return npc ? nameOf(refString(npc)) : nameOf(talk);
};

/** A line for one thing that acts on a quest. */
export function wayRow({ ref, answer }: Way): Row {
  const key = `${ref} ${answer ?? ''}`;
  const kind = kindOf(ref);
  if (kind === 'reaction') return { ...ruleRows([ref])[0]!, key };
  if (kind !== 'dialogue') return { key, words: nameOf(ref), open: opening(ref) };
  const who = speaker(ref);
  const words = answer
    ? WORDS.answer(answerWords(ref, answer), who)
    : WORDS.says(who, lineName(ref));
  return { key, words, open: () => toLine(ref, answer) };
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
