// The last refusal: said as an alert until the next press elsewhere, a page left or a search typed. The things it names
// are ways to them. A Delete's own stands under its button (roomedit.tsx `foot`), any other at the sheet's top.
import { Text } from 'react-native';
import { space } from '../../book/tokens.ts';
import { inSight } from './arrive.ts';
import { ink, inRow } from './build.ts';
import { textOf } from './begun.ts';
import { known } from './known.ts';

const KEY = 'loka-build-refused';
const SOON = 10_000; // ms: a reload later than this brings no refusal back, as it may be untrue by then
/** `why`, as the server said it, each once; `at`, the box or the sheet's Delete it stands under. `keep`, those of `why`
 * a reload is to bring back, told `when`: not a call the reload itself cut, whose write may have landed. */
const NONE = { why: [] as string[], at: '', keep: [] as string[], when: 0 };
let last = NONE;
/** The place of a refusal whose own page is shut: the strip's news line, there whatever is open. */
export const NEWS = 'news';
export const refused = () =>
  last.why.map((why) => known.inParts(why).map(textOf).join('')).join(' ');
export const unsaid = () => void (last = NONE);
const and = (all: string[], why: string) => [...new Set([...all, why])].filter(Boolean);
/** Says `why` after `before`, what the write it waited for was refused with. `cut`: a call cut off, not refused. */
export const refuse = (why: string, before = last, cut = false) =>
  void (last = {
    ...(cut ? before : { keep: and(before.keep, why), when: Date.now() }),
    ...{ why: and(before.why, why), at: last.at },
  });
/** The gesture running is told at `place`. */
export const at = (place: string) => void (last = { ...last, at: place });
export const lastRefusal = () => last;

/** The refusal line in its `place`: a sheet's top, the sheet whose Delete it stands under, or `NEWS`. */
export const refusal = (place = '') =>
  last.why.length && last.at === place ? (
    <Text
      ref={inSight}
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
const SAID = { ...TOLD, paddingHorizontal: space.md };

/** At the top of a list or a tool: on a wide window the page beside it says it, when one is open. */
export const refusalBeside = () => (known.paged() ? null : refusal());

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
  if (kept) (sessionStorage.removeItem(KEY), (last = JSON.parse(kept)));
}
