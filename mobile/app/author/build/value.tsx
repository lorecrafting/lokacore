// A `.scene` line's `npc:`, `with:` or `then:` value, picked in place in Build (loka-hcnlh.142).
import { Text, View } from 'react-native';
import { picks, VALUE, type Verb } from '../../../../kernel/ts/play/scene_lines.ts';
import { reachable } from '../../../../kernel/ts/play/world_card.ts';
import { space } from '../../book/tokens.ts';
import { LABEL } from './form.tsx';
import { ordered } from './refs.ts';
import { known } from './room.tsx';
import { ed, run } from './roomedit.tsx';
import { field } from './world.tsx';

export const WORDS = {
  value: (verb: Verb, n: number) =>
    `${{ npc: 'Person', with: 'With', then: 'Then' }[verb]}, line ${n}`,
};

/** Line `n`'s value as a reference pick (world.tsx `field`): the keys POST /set takes (scene_lines.ts
 * `picks`), its current one selected; a pick is one /set, one Undo. Null on a line with no value. */
export function valued(file: string, text: string, n: number, indent: number) {
  const [, , verb, value] = VALUE.exec(text) ?? [];
  if (!verb) return null;
  const kind = verb === 'then' ? 'dialogue' : 'npc';
  const nodes = reachable(known.nodes, known.story, file); // /set refuses another area's key
  const keys = picks(verb as Verb, nodes, known.unlinkable);
  // book-ui.md:1530-1531: then:'s dialogues in name order, `end` (picks' last key) after them
  const pick = ordered(
    kind,
    verb === 'then' ? keys.slice(0, -1) : keys,
    nodes,
    known.story,
    known.rooms,
    known.here(),
  );
  if (verb === 'then') pick.keys.push('end');
  return (
    <View style={{ paddingLeft: space.md * indent /* mutate-skip: layout only */ }}>
      <Text style={LABEL}>{WORDS.value(verb as Verb, n)}</Text>
      {field(
        `set:${file}:${n}`,
        WORDS.value(verb as Verb, n),
        value!,
        { kind, ...pick },
        (v, busy) => run(() => ed.call('set', { file, line: n, was: text, value: v }), busy),
      )}
    </View>
  );
}
