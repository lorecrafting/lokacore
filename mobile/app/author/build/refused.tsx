// The last refusal: one alert, until the next press elsewhere, a page left or a search typed. The things it names are ways
// to them. It is drawn wherever it may stand, and `settle` shows it in one of those places.
import { Text } from 'react-native';
import { space } from '../../book/tokens.ts';
import { ink, inRow } from './build.ts';
import { textOf } from './begun.ts';
import { known } from './known.ts';

const KEY = 'loka-build-refused';
const SOON = 10_000; // ms: a reload later than this brings no refusal back, as it may be untrue by then
/** What was pressed: the `spot` it is in (`data-spot`: an open sheet, the Book, a block open in the room; '' on the strip),
 * the `place` there that says its refusal ('' the spot's top, else a box or the sheet's Delete), and whether the author has
 * been `still` since. */
const PRESSED = { spot: '', place: '', still: true };
let gesture = PRESSED;
/** `why`, as the server said it, each once; `at`, the press it answers; `beside`, whether it stands there, once measured.
 * `keep`, those of `why` a reload is to bring back, told `when`: not a call the reload itself cut, whose write may have
 * landed. */
const NONE = {
  ...{ why: [] as string[], at: PRESSED, beside: undefined as boolean | undefined },
  ...{ keep: [] as string[], when: 0 },
};
let last = NONE;
/** The strip's news line, there whatever is open. */
export const NEWS = 'news';
export const refused = () =>
  last.why.map((why) => known.inParts(why).map(textOf).join('')).join(' ');
export const unsaid = () => void (last = NONE);
const and = (all: string[], why: string) => [...new Set([...all, why])].filter(Boolean);
/** Says `why` after `before`, what the write it waited for was refused with. `cut`: a call cut off, not refused. */
export const refuse = (why: string, before = last, cut = false) =>
  void (last = {
    ...(cut ? before : { keep: and(before.keep, why), when: Date.now() }),
    ...{ why: and(before.why, why), at: gesture, beside: undefined },
  });
let spot = '';
/** Where the last press was. */
export const pressedIn = () => spot;
/** A gesture begins, pressed `from` a spot: a refusal of it is told at `place` there. */
export const at = (place = '', from = spot) => void (gesture = { spot: from, place, still: true });
export const lastRefusal = () => last;

/** The refusal line, where it may stand: a spot's top, its own `place` in it, or `NEWS`. */
export const refusal = (place = '') =>
  last.why.length && (place === NEWS || place === last.at.place) ? (
    <Text
      ref={() => queueMicrotask(settle)} // a new one each time it is drawn, so heard each time
      key="said"
      testID="loka-refused"
      accessibilityRole="alert"
      style={place === NEWS ? TOLD : SAID}
    >
      {last.why.flatMap((why, i) => [
        i ? ' ' : '',
        ...known
          .inParts(why)
          .map((p) =>
            typeof p === 'object' && p.leads ? known.name(p.text, p.leads, p.key) : textOf(p),
          ),
      ])}
    </Text>
  ) : null;
const TOLD = { ...inRow, color: ink('danger') };
// over the touch box of a pencil below it (quiet.tsx BOX), which would hide its corner from `seen`
const SAID = { ...TOLD, paddingHorizontal: space.md, position: 'relative', zIndex: 2 } as const;

const spotOf = (e: Element | null) =>
  e?.closest?.('[data-spot]')?.getAttribute?.('data-spot') ?? '';
/** Shows one of the lines drawn, before any is painted: beside what was pressed, when all of it can be seen there as it is
 * first drawn (its own place may scroll into sight, if the author has done nothing since), else on the news line. */
function settle() {
  const { spot, place, still } = last.at;
  const lines = [...document.querySelectorAll<HTMLElement>('[data-testid=loka-refused]')];
  if (!lines.length) return;
  const news = lines.find((e) => !spotOf(e));
  const own = lines.find((e) => e !== news && spotOf(e) === spot);
  const show = (one?: HTMLElement) =>
    lines.forEach((e) => (e.style.display = e === one ? '' : 'none'));
  show(own);
  if (last.beside === undefined) {
    if (place && still) own?.scrollIntoView({ block: 'nearest', behavior: 'instant' });
    last = { ...last, beside: !!own && seen(own) };
  }
  if (!own || !last.beside) show(news ?? own);
}
/** Measures anew: the page has been scrolled back under it, not by the author. */
export const remeasure = () =>
  void (last.why.length && ((last = { ...last, beside: undefined }), settle()));
/** All of `e` in the window, with nothing over it: a fixed title, the strip, a phone's bar. */
function seen(e: HTMLElement) {
  const { left, right, top, bottom } = e.getBoundingClientRect();
  return [left + 1, right - 1].every((x) =>
    [top + 1, bottom - 1].every((y) => e.contains(document.elementFromPoint(x, y))),
  );
}

// A press goes down before what it leaves is written: only the refusal that stood then goes, and once the press has come
// up, so that nothing moves from under it.
let stood: string[] | undefined;
const down = () => void (stood = last.why);
/** The refusal has come since the last press began: the author has not had it to read. */
export const unread = () => !!stood && stood !== last.why;
const goes = (e: Event) => {
  if (!last.why.length || (e.target as Element | null)?.closest?.('[data-testid=loka-refused]'))
    return;
  if (unread()) return;
  unsaid();
  setTimeout(known.redraw);
};
/** Whether key `e` presses what has the focus: a pencil hears the key itself, and no click follows (room.tsx `pen`). */
const presses = (e: KeyboardEvent) =>
  (e.key === 'Enter' || e.key === ' ') &&
  !!(e.target as Element | null)?.closest?.('[role=button], [role=link]');
// A field left by a press elsewhere is written as it loses the focus, from its own spot, before the press comes up.
for (const type of ['pointerdown', 'focusout', 'click', 'keydown'])
  globalThis.addEventListener?.(type, (e) => (spot = spotOf(e.target as Element | null)), true);
for (const type of ['pointerdown', 'keydown', 'wheel', 'touchmove'])
  globalThis.addEventListener?.(type, () => void (gesture.still = false), true);
globalThis.addEventListener?.('pointerdown', down, true);
globalThis.addEventListener?.('click', (e) => (e.detail || down(), goes(e)), true); // 0: no pointer's, so begun now
globalThis.addEventListener?.(
  'keydown',
  (e) => (down(), (e.key === 'Escape' || presses(e)) && goes(e)),
  true,
);

/** Kept over a reload that comes `SOON`, which a file saved elsewhere brings (back.ts). */
export const keepRefusal = () =>
  last.keep.length &&
  Date.now() - last.when < SOON &&
  sessionStorage.setItem(KEY, JSON.stringify({ ...last, why: last.keep }));
export function takeRefusal() {
  const kept = globalThis.sessionStorage?.getItem(KEY);
  if (kept) (sessionStorage.removeItem(KEY), (last = { ...JSON.parse(kept), beside: undefined }));
}
