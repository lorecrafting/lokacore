// A sheet's head (parity inspector-header): its own module, as room.tsx, thing.tsx and generic.tsx
// import it and story.tsx sits in their import cycle. known and inRow are read at render time only.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { KINDS } from '../../../../kernel/ts/play/kinds.ts';
import { space } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { learnedBy } from './given.ts';
import { refOf } from './refs.ts';
import { known } from './known.ts';
import { inRow } from './roomedit.tsx';

// Placeholders: the owner writes the words. Never `~` (ruling 9).
const WORDS = {
  todo: (n: number) => `${n} unwritten`,
  problems: (n: number) => `${n} ${n === 1 ? 'problem' : 'problems'}`,
  unreached: 'unreachable from the start',
};

const head = (lines: ReactNode) => (
  <View key="inspected" style={UNDER}>
    {lines}
  </View>
);
// centred under the title, and clear of what follows
const UNDER = {
  alignItems: 'center',
  paddingHorizontal: space.md,
  paddingBottom: space.md,
} as const; // mutate-skip: layout
const ONE = new Map(KINDS.map((k) => [k.node, k.one])); // each kind's plain name
const kindOf = (ref: string) => ref.slice(ref.indexOf(':') + 1, ref.lastIndexOf('/'));
const BEHAVIOUR = ':behaviour/';
/** A sheet's head, under the title that names it: what kind of thing its file defines, how many lines the last
 * /story counts unwritten and refused there when any are, and unreached from the start; a World file, none. */
export function inspected(
  file?: string,
  // a bundle member's: its caller's. A behaviour is no node, so its file has no ref to say what it is
  ref = file && (refOf(file, known.files) ?? (/(^|\/)behaviours\//.test(file) && BEHAVIOUR)),
) {
  const s = known.story;
  if (!ref) return null;
  const dim = { ...inRow, color: ink('dim') };
  // its line keeps its room till the first /story: one coming late pushes a restored scroll on
  if (!s) return head(<Text style={dim}>{'\u00a0'}</Text>);
  // unwritten counts placeholders, not todo entries
  const row = ref === BEHAVIOUR ? file! : ref; // story.ts lists its lines and refusals by its file
  const todo = s.todo?.[row]?.reduce((n, t) => n + t.placeholders.length, 0) || 0;
  const problems = s.diagnostics?.[row]?.length || 0;
  const kind = kindOf(ref);
  const off = Object.values(s.report?.unreachable ?? {}).some((refs) => refs.includes(ref));
  return head(
    <>
      <Text style={dim}>
        {[
          ONE.get(learnedBy(ref) ? 'spell' : kind) ?? kind.replaceAll('_', ' '),
          todo && WORDS.todo(todo),
          problems && WORDS.problems(problems),
        ]
          .filter(Boolean)
          .join(' · ')}
        {/* on the same line: one coming late takes no room */}
        {off ? <Text style={{ color: ink('warning') }}>{` · ${WORDS.unreached}`}</Text> : null}
      </Text>
    </>,
  );
}
