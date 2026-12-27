// `Link a word` under a line of Checks that no word of a description leads to its thing (lib/loka/content/links.ex): a
// phone's player presses words. The author chooses one; the link is written for them (docs/system/book-ui.md#author-mode).
import { given, said } from './given.ts';
import { book, down, read, STALE } from './field.tsx';
import type { Step } from './formwrite.ts';
import { settled } from './press.ts';
import * as quiet from './quiet.tsx';
import { act, rare } from './sheet.tsx';

const WORDS = {
  link: 'Link a word',
  which: (name: string) => `Press the word that leads to ${name}: `,
  cancel: 'Cancel',
};
/** The text a line is of (its key), the key a link in it names, and that thing as it is said. */
export type Unlinked = { key: string; to: string; name: string };
/** What the compile's `words` say of the line at `own` of `ref`, a `kind` (the game's own list of them): none when it is of
 * no text, or of another check. */
export function unlinked(code: unknown, kind: string, ref: string, own: Step[], words = '') {
  if (code !== 'TOUCH_LINK_MISSING') return undefined;
  const all = given?.canon() as Record<string, Record<string, unknown>> | undefined;
  const key = own.reduce<any>((o, s) => o?.[s], all?.[kind]?.[ref]);
  const to = /`([^`]+)`/.exec(words)?.[1];
  return typeof key === 'string' && to ? { key, to } : undefined;
}
// a link already there, or a placeholder the game fills, is no word to choose
const PARTS = /\[[^[\]]*\](?:\([^()]*\))?|\{[^{}]*\}|[\p{L}\p{N}]+(?:['’-][\p{L}\p{N}]+)*/gu;
/** `words` in pieces: each word a link may be put on by its place, all else as it is. */
export function pieces(words: string) {
  const all: (string | { at: number; word: string })[] = [];
  let from = 0;
  for (const { 0: word, index: at } of words.matchAll(PARTS)) {
    if (/^[[{]/.test(word)) continue;
    if (at > from) all.push(words.slice(from, at));
    all.push({ at, word });
    from = at + word.length;
  }
  return from < words.length ? [...all, words.slice(from)] : all;
}
/** Writes `words` over line `key`, which holds `was`: why it was not written, else nothing. */
async function reword(key: string, was: string, words: string): Promise<string | undefined> {
  const h = book();
  await settled(); // the box this press left saves first
  const [status, at] = await read(h, key, was);
  if (status !== 200 || at.words !== was) return typeof at === 'string' ? at : STALE;
  const sent = { file: at.file, line: at.line, was: at.was, words, key };
  const [done, answer] = await h.api('/edit', sent).catch(down);
  if (done !== 200) return typeof answer === 'string' ? answer : `Not saved (${done}).`;
  h.wrote({ id: answer.id, key, words: was, file: at.file });
  return undefined;
}
let choosing = ''; // the row whose words are shown
/** The press of row `row`, or the words to choose from; `told` says there why a link was not written. */
export function linkWord(
  row: string,
  of: Unlinked,
  redraw: () => void,
  told: (why: string) => void,
) {
  const show = (at: string) => () => ((choosing = at), redraw());
  if (choosing !== row) return act(WORDS.link, show(row), undefined, 'link');
  const words = said(of.key);
  const write = async ({ at, word }: { at: number; word: string }) => {
    const now = `${words.slice(0, at)}[${word}](${of.to})${words.slice(at + word.length)}`;
    choosing = '';
    const no = await reword(of.key, words, now);
    if (no) told(no);
    redraw();
  };
  const all = pieces(words).map((p) =>
    typeof p === 'string'
      ? p
      : { text: p.word, key: `${p.at}`, open: false, press: () => void write(p) },
  );
  return [
    quiet.sentence([WORDS.which(of.name), ...all], true),
    rare(WORDS.cancel, show(''), 'cancel'),
  ];
}
