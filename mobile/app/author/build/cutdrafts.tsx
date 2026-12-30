// The words typed in a `.cut` cutscene's pages and not written yet (cutpages.tsx). A page has no key of its own, so
// its draft is kept under its place and the words it had, and follows it as the pages change.
import { cursor, drafts, focusing, hiding, mine, over, rekey } from './formwrite.ts';
import { Text, View } from 'react-native';
import { buildType } from '../../book/tokens.ts';
import { unwritten } from '../prose_rules.ts';
import { ink } from './build.ts';
import { known } from './known.ts';
import { row } from './roomedit.tsx';
import { source } from './scene.tsx';
import { act } from './sheet.tsx';

const WORDS = {
  stray: (words: string) =>
    `Not saved: “${words}” Its page changed meanwhile. Copy it to where it goes, or:`,
  discard: 'Discard',
};

const under = (file: string) => `${file} page `;
const keyed = (file: string, i: number, words: string) => `${under(file)}${i} ${words}`;
/** The cursor in the box of page `i` of `file`, just made, once it is drawn. */
export function namePage(file: string, i = 0) {
  gone = gone.filter((g) => g.file !== file); // written before it was made: they would take it on once more
  focusing(keyed(file, i, '~'), () => {}).onFocus();
}
/** The place and words in key `k`; none for another file's or field's. */
function placed(file: string, k: string | undefined) {
  const m = k?.startsWith(under(file)) && /^(\d+) ([^]*)$/.exec(k.slice(under(file).length));
  return m ? { k: k!, i: Number(m[1]), words: m[2]! } : undefined;
}
/** Each sending of a page's words, and the page's key by now: refused, they go back in its box (cutpages.tsx). */
export const sending = new Map<object, string>();
/** The keys of `file`'s drafts, of its words being sent, and of the box with the cursor, the last page first. */
const all = (file: string) =>
  [...new Set([...drafts.keys(), ...sending.values(), cursor()])]
    .flatMap((k) => placed(file, k) ?? [])
    .sort((a, b) => b.i - a.i);
function move(from: string, to: string) {
  rekey(from, to);
  for (const [op, now] of sending) if (now === from) sending.set(op, to);
}

/** The writes that went through on bytes still drawn: page `i` of `was`, which read `over`, now reads `pages`. */
let gone: { file: string; was: string; i: number; over: string; pages: string[] }[] = [];
export const went = (file: string, was: string, i: number, over: string, words: string) =>
  void gone.push({ file, was, i, over, pages: words.replace(/^[ \t]+|[ \t]+$/gm, '').split(/\n\n+/).filter(Boolean) }); // prettier-ignore
/** Takes each draft of a file to its page's new place and words, once write `g` of it shows. */
function follow({ file, i, over: was, pages }: (typeof gone)[number]) {
  const [words, more] = [pages[0] ?? '~', Math.max(0, pages.length - 1)]; // an emptied page is unwritten
  for (const d of all(file))
    if (d.i > i) move(d.k, keyed(file, d.i + more, d.words));
    else if (d.i === i && d.words === was && !more) {
      const to = keyed(file, i, words);
      move(d.k, to); // typed in again meanwhile,
      mine(to, unwritten(was) ? '' : was, unwritten(words) ? '' : words); // over the words just written, which no one else changed
    }
}
hiding.add(() => (gone.forEach(follow), (gone = []))); // web reloads on the write, before the new bytes are drawn

// Each file's keys as drawn, over a reload too: another editor's change is drawn after one.
const LAST = 'loka-build-pages';
const last = new Map<string, string[]>(
  JSON.parse(globalThis.sessionStorage?.getItem(LAST) ?? '[]'),
);
hiding.add(() => globalThis.sessionStorage?.setItem(LAST, JSON.stringify([...last])));
/** The keys of `file`'s pages, reading `said` in bytes `sha`, with each draft taken to its page: by its place, else to
 * another page with the words it was typed over, else to the one now in its place with new words, whose box asks which
 * to keep (theirs.tsx). None given: those last drawn.
 * ponytail: an unwritten page is known by its place alone; another editor's new page above it takes its draft. */
export function take(file: string, sha?: string, said: string[] = []) {
  if (sha === undefined) return last.get(file) ?? [];
  const seen = gone.filter((g) => g.file === file && g.was !== sha);
  gone = gone.filter((g) => !seen.includes(g));
  seen.forEach(follow);
  const keys = said.map((w, i) => keyed(file, i, w));
  const was = last.get(file) ?? [];
  const words = was.map((k) => placed(file, k)!.words);
  for (const d of all(file)) {
    if (keys.includes(d.k)) continue;
    const free = (i: number) => !drafts.has(keys[i]!);
    const same = unwritten(d.words) ? -1 : said.findIndex((w, i) => w === d.words && free(i));
    const theirs = was.length === said.length && was.includes(d.k) && !words.includes(said[d.i]!);
    const anew = theirs && free(d.i) ? d.i : -1; // not one said to be lost already
    const to = keys[same < 0 ? anew : same];
    if (!to) continue;
    move(d.k, to);
    if (!drafts.has(to)) over.delete(to); // nothing typed yet: what is typed next is over the new words
  }
  last.set(file, keys);
  return keys;
}
/** The drafts of `file` that are in no page of `keys`: each key, and the words typed. */
export const strays = (file: string, keys: string[]) =>
  [...drafts].filter(([k]) => placed(file, k) && !keys.includes(k));
/** The words typed in a page of `file` that another editor changed or removed: in no box, so said here till discarded. */
export const lost = (file: string) =>
  strays(file, source(file) ? take(file) : []).map(([key, words]) => (
    <View key={`lost ${key}`} style={row}>
      <Text selectable style={{ ...buildType.note, color: ink('danger'), flexShrink: 1 }}>
        {WORDS.stray(words)}
      </Text>
      {act(WORDS.discard, () => (drafts.delete(key), known.redraw()), undefined, `discard ${key}`)}
    </View>
  ));
