// A field's schema description in the builder (loka-hcnlh.84; BOOK-UI-COMPONENTS generic sheet): the
// dim note beneath a name, and the same words as the button's hint.
import { Text } from 'react-native';
import { resolve } from '../../../../kernel/ts/play/generic.ts';
import { buildType } from '../../book/tokens.ts';
import { ink } from './build.ts';
import type { At, Obj } from './formwrite.ts';

const SAME = /^The words for its ((display )?name|title|(short )?description)\.$/; // says no more than the field's name
/** Written for whoever reads the schema: its marks, its keys, what the engine does. */
const TECHNICAL =
  /[`{}[\]_@§]|\d to \d+ of|\b(keys?|cartridge|entity|authored|policy|time units?|clock units?|canonical|conserved|artifact|escrow|integer|schema|alias|null|iff|target|definition|instance|actor|engine|mv|id)\b|\w\.[a-z]/i;
/** A field's schema description, when it adds to its name in an author's words: beside its `$ref`, else its definition's. */
export function about(at: At, node: Obj | undefined) {
  if (!at.notes) return undefined;
  const d = node?.description ?? resolve(node, at.defs, at.seen)?.[0].description;
  return typeof d === 'string' && !SAME.test(d) && !TECHNICAL.test(d) ? d : undefined;
}

/** A field's description: a dim sentence under its name, wrapped whole. */
export const note = (about?: string) =>
  about ? (
    <Text key="a" style={{ ...buildType.hint, color: ink('dim') }}>
      {about}
    </Text>
  ) : null;

/** Why a field does not take what was typed, said under it: nothing was written. */
export const refusal = (why: string) => (
  <Text key="refusal" aria-live="polite" style={{ ...buildType.note, color: ink('danger') }}>
    {why}
  </Text>
);

/** A described button's accessible `name` and its hint, the description, read once. The web drops
 * accessibilityHint (react-native-web), so aria-description is set by hand, as Unavailable's wait is. */
export const hint = (name: string, about?: string) =>
  about
    ? {
        accessibilityLabel: name,
        accessibilityHint: about,
        ref: (n: unknown) => (n as Element | null)?.setAttribute?.('aria-description', about),
      }
    : {};
