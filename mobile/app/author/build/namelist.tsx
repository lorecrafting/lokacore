// Many things in a line of text (loka-mgcff.10): the first few by name, each a press, then how many more there are, which
// shows them all.
import { View } from 'react-native';
import { opened, toggle } from './formwrite.ts';
import * as quiet from './quiet.tsx';

const SHORT = 12; // mutate-skip: uncalibrated design value
const more = (n: number) => `and ${n} more`;

/** `all` as one paragraph, kept open under `id`. */
export function nameList(id: string, all: quiet.Value[]) {
  const key = `all ${id}`;
  const some = opened.has(key) || all.length <= SHORT + 1 ? all : all.slice(0, SHORT);
  const left = all.length - some.length;
  const turn = () => toggle(key);
  const said = some.flatMap((n, i) => (i ? [', ', n] : [n]));
  const rest = { text: more(left), key, open: false, press: turn, leads: turn };
  return <View key={id}>{quiet.sentence(left ? [...said, ' ', rest] : said, false)}</View>;
}
