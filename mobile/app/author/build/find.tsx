// What refers to a thing (slice 6.3b): a sheet's own referrers (GET /users, the delete gate find.ts `users`). Each one
// opens: a JSON source its sheet, any other file as Checks opens one (POST /open).
import { Text } from 'react-native';
import { ink } from './build.ts';
import { kindSaid, nameKind, nameOf, refOf, stem } from './refs.ts';
import { known } from './known.ts';
import { inRow } from './roomedit.tsx';
import { act, stack } from './sheet.tsx';

type Referrer = { kind: string; by: string; at?: string }; // find.ts Referrer (it reads node:fs)

// placeholder: the owner writes these words
const WORDS = {
  by: (name: string, kind: string) => `${name} (${kind})`,
  referredBy: 'Referred to by',
};

/** Opens `at` (`<file>:<line>`): a JSON file's sheet in the top sheet's place (a jump, not a child),
 * else the file where Checks opens one, at `key`'s line there (POST /open takes no line). */
export const opens = (at: string, key: string) => {
  const file = at.slice(0, at.lastIndexOf(':'));
  return file.endsWith('.json')
    ? stack.swap(`def:${file}`)
    : void known.api?.('/open', { file, key }).catch(() => {});
};
/** A referrer in words (loka-hcnlh.131, F4.2): its definition's name and kind when the server placed
 * it in a file /story knows (an extending file says `extends`), else its key and the kind it refers
 * by; never a ref or a path. */
const said = (r: Referrer) => {
  const ref = r.at && refOf(r.at.slice(0, r.at.lastIndexOf(':')), known.files);
  if (!ref) return WORDS.by(stem(r.by).replaceAll('_', ' '), kindSaid(r.kind));
  return r.kind === 'extends'
    ? WORDS.by(nameOf(ref, known.story, known.rooms), r.kind)
    : nameKind(ref, known.story, known.rooms);
};
/** A referrer: its definition's link when the server placed it, else its name, dim. */
const referrer = (r: Referrer) =>
  r.at ? (
    act(said(r), () => opens(r.at!, r.by), undefined, `by ${r.by} ${r.kind}`)
  ) : (
    <Text key={`by ${r.by} ${r.kind}`} style={{ ...inRow, color: ink('dim') }}>
      {said(r)}
    </Text>
  );
const lists = new Map<string, Referrer[]>(); // each file's referrers, asked under the latest /story
const asked = new Set<string>(); // the files asked of as their page is drawn
let listed: unknown; // that /story
const listOf = (file: string) => {
  if (listed !== known.files) (lists.clear(), asked.clear(), (listed = known.files));
  return lists.get(file);
};
const ask = (file: string) =>
  void known.api?.(`/users?file=${encodeURIComponent(file)}`).then(
    ([status, left]) => status === 200 && (lists.set(file, left as Referrer[]), known.redraw()),
    () => {}, // the server down: the press can be tried again
  );
/** A sheet's referrers (the definitions its Delete would leave dangling), asked on a press. */
export const referredBy = (file: string) =>
  listOf(file)?.map(referrer) ?? [act(WORDS.referredBy, () => ask(file), false, 'referred by')];
/** What is made from the pattern in `file`, by its section and key, and its file; asked as its page is drawn; undefined until told. */
export function madeFrom(file: string, as = 'extends') {
  const all = listOf(file);
  if (!all && !asked.has(file)) (asked.add(file), ask(file));
  return all?.flatMap(({ kind, by, at }) =>
    kind === as && at ? [{ by, file: at.slice(0, at.lastIndexOf(':')) }] : [],
  );
}
