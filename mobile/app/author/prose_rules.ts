// The rules of in-Book editing (docs/design/prose-in-the-book-rulings.md), apart from the DOM so
// node tests reach them; Build's field draws them (build/field.tsx, build/page.ts).
import { LINE_WORDS } from '../../packages/game-view/line_words.ts';
import { color } from '../book/tokens.ts';

/** A pasted newline, with the spaces round it, or a tab is one space. */
export const oneLine = (typed: string) => typed.replace(/\s*[\r\n]\s*|\t/g, ' ');
/** Typed words with their breaks (owner, 2026-12-22: paragraphs are kept): none at the ends, no more than a blank line. */
export const withBreaks = (typed: string) =>
  typed
    .replace(/\t/g, ' ')
    .replace(/ *\r?\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
/** Whether `key`'s `words` may hold paragraphs: a description, a speech or what holds a break already, in a file whose
 * line can hold one. */
export const paragraphed = (key: string, file: string, words: string) =>
  file.endsWith('.json') && (words.includes('\n') || /\.(description|prompt)$/.test(key));
/** What a field on `key`'s line in `file`, now `words`, saves of what is `typed`: the same words as they stand. */
export const asSaved = (key: string, file: string, typed: string, words: string) =>
  typed === words ? words : paragraphed(key, file, words) ? withBreaks(typed) : oneLine(typed);

/** What leaving the field does with the draft. */
export const saving = (draft: string, words: string) =>
  !draft.trim() ? 'empty' : draft === words ? 'unchanged' : 'save';

/** Bind drawn words to a key; words two keys draw bind to none ('') so neither opens. A key with no words
 * binds nothing: the next line drawn is matched against every bound one (F1: the window went blank). */
export const bind = (seen: Map<string, string>, words: string | undefined, key: string) => {
  if (words === undefined) return;
  const was = seen.get(words);
  seen.set(words, was === undefined || was === key ? key : '');
  // The collision is between two real keys; '' is the "no field" mark, not a claimant.
  if (was !== undefined && was !== key && was !== '' && key !== '')
    lost.set(words, new Set([was, key]));
};

/** The words such a collision cost, and the keys that claimed them: the author preview reports them
 *  in the Book's state so the loss can be measured, not guessed (loka-wfrgk.100.8,
 *  docs/rnd/line-key-binding-2026-11-15.md). */
export const lost = new Map<string, Set<string>>();

/** A page's bindings are dropped between pages: a wording drawn on one page must not cost its field
 *  on a later one. Measured, not guessed: 59 of the showcase's 156 shared wordings are one sampler
 *  family (`item.egg_01..04`), which never share a page, so scoping by page removes them for free
 *  while the safety rule below still refuses a real same-page pair (loka-wfrgk.100.8). */
export const nextPage = (seen: Map<string, string>) => seen.clear();
/** The seen words naming a drawn line: exact, or with the letter cap() raised lowered. None when
 *  both forms, or two keys, claim it: a wrong write is worse than no field (journal_sampler's oar). */
export function drawnWords(seen: Map<string, string>, t: string) {
  const found = [...new Set([t, t.charAt(0).toLowerCase() + t.slice(1)])].filter((w) =>
    seen.has(w),
  );
  return found.length === 1 && seen.get(found[0]) ? found[0] : undefined;
}

/** Build's pencil, drawn at the start of a line that can be changed (build/field.tsx). */
export const PEN = '✎';
/** The words element `el` draws, its pencil apart; for a pencil itself, its line's. */
export const wordsIn = (el: Pick<Element, 'textContent' | 'parentElement'>): string =>
  el.textContent === PEN && el.parentElement
    ? wordsIn(el.parentElement)
    : (el.textContent ?? '').replace(PEN, '');

/** A clicked line's key, and the words Alt-click opens: the file's, else the drawn text. */
export function clicked(seen: Map<string, string>, said: Map<string, string>, text: string) {
  const w = drawnWords(seen, text);
  const key = w && seen.get(w);
  return { key, words: (key && said.get(key)) || text };
}

// A `~` line's words are tagged with its key's number in zero-width marks, so two `~` lines on one
// page name two keys (the Book shows `~` alike; `seen` would resolve both to one).
const MARK = /[\u200b\u200c]+$/;
const ids = new Map<string, number>();
export function tagged(key: string, words: string) {
  if (words?.trim() !== '~') return words; // a key with no words reaches here undefined
  if (!ids.has(key)) ids.set(key, ids.size);
  return words + '\u200b'.repeat(ids.get(key)!) + '\u200c'; // the key's number, in unary
}
/** True for a line still to write: its words, marks aside, trim to `~`. */
export const unwritten = (shown: string) => shown.replace(MARK, '').trim() === '~';

/** Where a walk key lands among `count` lines from `at` (-1: none yet), wrapping; -1 with none. */
export function step(count: number, at: number, by: number) {
  if (!count) return -1;
  if (at < 0) return by === 1 ? 0 : count - 1;
  return (at + by + count) % count;
}

type Key = { key: string; metaKey: boolean; ctrlKey: boolean; altKey: boolean };
type Target = { tagName: string; isContentEditable: boolean };
/** A text field keeps its own keys. */
export const textField = (t: Target) =>
  t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName);

/** The walk a key asks for, or undefined: never in a text field, never with Cmd, Ctrl or Alt. */
export function walk(e: Key, typing: boolean) {
  if (typing || e.metaKey || e.ctrlKey || e.altKey) return undefined;
  const asked = { ']': [true, 1], '[': [true, -1], '}': [false, 1], '{': [false, -1] } as const;
  return Object.hasOwn(asked, e.key) ? asked[e.key as keyof typeof asked] : undefined;
}

/** The note under a line that opens no field: the route's refusal (or none: the engine's line). */
export function noFieldNote(key: string | undefined, refusal?: string) {
  if (key && LINE_WORDS.has(key)) return 'The engine writes this line.';
  if (refusal?.startsWith('a choice label'))
    return "A choice's words are edited in the scene card. Alt-click opens the scene.";
  if (refusal?.startsWith('This page shows')) return refusal; // the server has another world open
  return 'Not a line of words. Alt-click opens its source.';
}

/** The palette whose paper is nearest `rgb` (the page's computed background), for the marks. */
export function paletteNear(rgb: string) {
  const page = (rgb.match(/\d+/g) ?? []).map(Number);
  const far = (hex: string) =>
    Math.hypot(
      ...hex
        .slice(1)
        .match(/../g)!
        .map((h, n) => parseInt(h, 16) - page[n]),
    );
  return Object.values(color).sort((a, b) => far(a.bg) - far(b.bg))[0];
}

/** `el`'s own computed background, when it paints one. */
export function painted(el: Element) {
  const bg = getComputedStyle(el).backgroundColor;
  return bg && bg !== 'transparent' && !bg.endsWith(', 0)') ? bg : undefined;
}

/** The computed paper under `el`: its first ancestor with a background. */
export function paper(el: Element | null): string {
  for (; el; el = el.parentElement) {
    const bg = painted(el);
    if (bg) return bg;
  }
  return 'rgb(235, 230, 215)';
}

/** The page's paper: the first painted element under Build's Book wrapper (lines sit in bubbles
 * and cards, and a line drawn with links or a ✎ binds no words), else the paper under `el`. */
export function pagePaper(el: Element | null) {
  const page = [...document.querySelectorAll('[data-testid="loka-book"] *')].find(painted);
  return page ? painted(page)! : paper(el);
}
