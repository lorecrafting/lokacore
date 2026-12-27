// The rows of World settings' Everything else (docs/design/build-quiet.html, `.rows`): one sentence a row, and under it
// the card of its pressed value, one card open at a time.
import { Fragment, type ReactNode } from 'react';
import { Text, View } from 'react-native';
import { buildType, size, space } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { arrives, CARD_ROW } from './focus.ts';
import { aim, opened, unaim } from './formwrite.ts';
import { known } from './known.ts';
import { picker, sentence, value, type Value } from './quiet.tsx';
import { PROSE } from './sentence.tsx'; // a cycle: read at render time only

const KEY = 'settings '; // in the sheet's open set, so a reload keeps it
export const isOpen = (name: string) => opened.has(KEY + name);
export const shut = () => opened.forEach((k) => k.startsWith(KEY) && opened.delete(k));
export const openCard = (name: string) => (shut(), void opened.add(KEY + name));
/** The value `text`, a press on which opens card `name`, or shuts it: a field a Checks row points at lets go of it. */
export function card(text: string, name = text): Value {
  const open = isOpen(name);
  const press = () => (unaim(aim.key), open ? shut() : openCard(name), known.redraw());
  return { text, key: name, open, press };
}
type Cards = Record<string, () => ReactNode>;
const under = (cards: Cards) => {
  const name = Object.keys(cards).find(isOpen);
  // each card its own, so that one opened in another's place takes the cursor too
  return name && <Fragment key={name}>{picker(cards[name]!())}</Fragment>;
};
/** One sentence, its values in ink, and the card of the pressed one. */
export const rowOf = (key: string, pieces: (string | Value)[], cards: Cards = {}) => (
  <View key={`row ${key}`} ref={arrives(key, ...Object.keys(cards))} {...AS_ROW}>
    {sentence(pieces, true)}
    {under(cards)}
  </View>
);
/** One row of values with no sentence round them, each with what is `left` unsaved in it. */
export const valuesRow = (key: string, cards: Cards, left: (name: string) => string) => (
  <View key={`row ${key}`} ref={arrives(key, ...Object.keys(cards))} {...AS_ROW}>
    <View style={VALUES}>
      {Object.keys(cards)
        .map((n) => card(n))
        .map((v) => (
          <Text key={v.key} style={PROSE}>
            {value(v.text, v.key, v.press, v.open)}
            {left(v.key)}
          </Text>
        ))}
    </View>
    {under(cards)}
  </View>
);
/** A row whose line opens what stands under it, or a page (`open` undefined): what follows its `: ` is the value. */
export const lineRow = (
  line: string,
  key: string,
  run: () => void,
  open?: boolean,
  body?: () => ReactNode,
) => {
  const at = line.indexOf(': ') + 1;
  return (
    <View key={key} {...AS_ROW}>
      <Text style={PROSE}>
        {at ? `${line.slice(0, at)} ` : ''}
        {value(line.slice(at).trim(), key, run, open, line)}
      </Text>
      {open && body ? picker(body()) : null}
    </View>
  );
};
/** The one row a file, a key and a version stand in, small and last. */
export const programmerRow = (said: string, change: string, cards: Cards) => {
  const v = card(change, Object.keys(cards)[0]);
  return (
    <View key="row programmer" {...AS_ROW}>
      <Text style={SMALL}>
        {said} {value(v.text, v.key, v.press, v.open)}
      </Text>
      {under(cards)}
    </View>
  );
};
// mutate-skip: layout, all of it below
const ROW = {
  minHeight: size.touch,
  justifyContent: 'center',
  marginHorizontal: space.md,
  paddingVertical: space.sm,
  borderTopWidth: size.rule,
  borderColor: ink('line'),
} as const;
export const AS_ROW = { testID: CARD_ROW, style: ROW } as const; // the focus goes to and from its card (focus.ts)
const VALUES = { flexDirection: 'row', flexWrap: 'wrap', columnGap: space.lg } as const;
const SMALL = { ...buildType.note, color: ink('dim') } as const;
