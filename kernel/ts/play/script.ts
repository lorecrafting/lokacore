// A person's conversations as the author reads them (docs/design/build-open-page.md, The editors): each an opening
// line and the lines its answers lead to. A line is one dialogue of the compiled game.
import { entries } from '../src/mechanics/dialogue/selection.ts';

type World = Parameters<typeof entries>[0];
export type Dialogues = NonNullable<World['cartridge']['dialogues']>;
/** A line, by its ref; `from`: the answer that leads to it, none for the opener; `shut`: nothing ever opens it. */
export type Line = { ref: string; from?: { ref: string; choice: string }; shut?: true };

const LINKS = ['then', 'then_failed'] as const;
const speaks = (all: Dialogues, ref: string, who: string) => {
  const n = all[ref]!.npc;
  return `${n.cartridge_id}@${n.cartridge_version}:${n.kind}/${n.key}` === who;
};
const at = (all: Dialogues, key: string) => Object.keys(all).find((r) => all[r]!.key === key);

/** The conversations person `who` (a ref) speaks, in the order the engine tries them; each the opener, then every
 * line of theirs it leads to that opens no conversation itself, in the order the answers name them. A line two
 * conversations lead to stands in both. Last, any line of theirs nothing opens, each alone. */
export function scripts(all: Dialogues, who: string): Line[][] {
  const opens = entries({ cartridge: { dialogues: all } } as World)
    .map((d) => d.key)
    .sort((a, b) => (a < b ? -1 : 1)) // selection.ts `spoken`
    .map((key) => at(all, key)!);
  const from = (opener: string) => {
    const lines: Line[] = [{ ref: opener }];
    for (const { ref } of lines)
      // grows as it runs
      for (const [choice, c] of Object.entries(all[ref]!.choices))
        for (const f of LINKS) {
          const to = c[f] && at(all, c[f]);
          if (!to || !speaks(all, to, who) || opens.includes(to)) continue;
          if (!lines.some((l) => l.ref === to)) lines.push({ ref: to, from: { ref, choice } });
        }
    return lines;
  };
  const its = opens.filter((ref) => speaks(all, ref, who)).map(from);
  const lone = Object.keys(all).filter(
    (ref) => speaks(all, ref, who) && !its.flat().some((l) => l.ref === ref),
  );
  return [...its, ...lone.map((ref): Line[] => [{ ref, shut: true }])];
}

/** `words` as a line folds to: their first `most` letters, cut at a word. */
export function firstWords(words: string, most = 60) {
  const line = words.replace(/\[([^[\]]+)\](\([^()]*\))?/g, '$1').trim();
  return line.length <= most ? line : `${line.slice(0, most).replace(/\s+\S*$/, '')}…`;
}
