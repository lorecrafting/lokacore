// A field of Everything else as a row (docs/design/build-quiet.html, `.rows`): what it is called and what it holds, and
// under it, once the value is pressed, its card: the field, and Remove last.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { shapeOf } from '../../../../kernel/ts/play/generic.ts';
import { FLAT } from './abilitycaptions.ts';
import { field, WORDS } from './form.tsx'; // a cycle: read at render time only
import { id, opened, toggle, type Block, type Step } from './formwrite.ts';
import { short } from './held.ts';
import { picker, value as link } from './quiet.tsx';
import { leftSaid, valueSaid } from './rowsaid.ts';
import { headed, PROSE } from './sentence.tsx'; // a cycle, the same
import { AS_ROW } from './settingsrows.tsx';

type Drawn = (...a: [...Parameters<Block>, (() => ReactNode)?]) => ReactNode; // form.tsx `block`'s shape
/** `block`, or a field's own of the same shape, shut behind its row. What reads as sentences already, and what is still to
 * say, stands open. */
export function fieldRow(
  draw: Drawn,
  ...[at, path, node, value, removable]: Parameters<Block>
): ReactNode {
  const key = id(at, path);
  const [s] = shapeOf(node, value, at.defs, at.seen);
  const { told, name } = headed(at, path, s, value);
  const inside = { ...at, rows: undefined };
  const flat = FLAT[at.kind ?? '']?.includes(path.slice(at.entry ?? 0).join('.'));
  if (flat || told === 'then' || told === 'when' || short(at.file, path))
    return draw(inside, path, node, value, removable);
  const open = opened.has(key);
  const said = s.as === 'const' ? WORDS.on.toLowerCase() : valueSaid(at, path, node, value);
  const inIt = (file: string, at_: Step[]) =>
    file === at.file
      ? path.every((s, i) => at_[i] === s)
      : file === 'text.json' && JSON.stringify(value ?? '').includes(JSON.stringify(at_[0]));
  const card = () =>
    draw({ ...inside, open: name }, path, node, value, removable, () =>
      field(inside, path, node, value),
    );
  return (
    <View key={key} {...AS_ROW} {...(!open && said === '~' && { dataSet: { unwritten: '' } })}>
      <Text style={PROSE}>
        {`${name}: `}
        {link(said, `fold ${key}`, () => toggle(key), open, `${name}: ${said}`)}
        {!open && leftSaid(inIt)}
      </Text>
      {open ? picker(card()) : null}
    </View>
  );
}
