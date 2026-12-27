// The last refusal: said as an alert until the next press elsewhere, a page left or a search typed. The things it names
// are ways to them. A Delete's own stands under its button (roomedit.tsx `foot`), any other at the sheet's top.
import { Text } from 'react-native';
import { space } from '../../book/tokens.ts';
import { inSight } from './arrive.ts';
import { ink, inRow } from './build.ts';
import { textOf } from './begun.ts';
import { known } from './known.ts';

const KEY = 'loka-build-refused';
/** As the server said it, each once; `at`, the sheet whose Delete was pressed. */
let last = { why: [] as string[], at: '' };
export const refused = () =>
  last.why.map((why) => known.inParts(why).map(textOf).join('')).join(' ');
export const unsaid = () => void (last = { why: [], at: '' });
/** Says `why` after `before`, what the write it waited for was refused with. */
export const refuse = (why: string, before = last) =>
  void (last = { why: [...new Set([...before.why, why])].filter(Boolean), at: last.at });
/** The gesture running is the Delete of sheet `shut`. */
export const at = (shut: string) => void (last = { ...last, at: shut });
export const lastRefusal = () => last;

/** The refusal line in its `place`: a sheet's top, or the sheet whose Delete it stands under. */
export const refusal = (place = '') =>
  last.why.length && last.at === place ? (
    <Text ref={inSight} key="said" testID="loka-refused" accessibilityRole="alert" style={SAID}>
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
const SAID = { ...inRow, paddingHorizontal: space.md, color: ink('danger') };

// A press goes down before what it leaves is written: only the refusal that stood then goes, and once the press has come
// up, so that nothing moves from under it. A key's press has no such start.
let stood = last;
const goes = (e: Event) => {
  if (!last.why.length || (e.target as Element | null)?.closest?.('[data-testid=loka-refused]'))
    return;
  if ((e as MouseEvent).detail && stood !== last) return;
  unsaid();
  setTimeout(known.redraw);
};
globalThis.addEventListener?.('mousedown', () => void (stood = last), true);
globalThis.addEventListener?.('click', goes, true);
globalThis.addEventListener?.('keydown', (e) => e.key === 'Escape' && goes(e), true);

/** Kept over a reload, which a file saved elsewhere brings (back.ts). */
export const keepRefusal = () =>
  last.why.length && sessionStorage.setItem(KEY, JSON.stringify(last));
export function takeRefusal() {
  const kept = globalThis.sessionStorage?.getItem(KEY);
  if (kept) (sessionStorage.removeItem(KEY), (last = JSON.parse(kept)));
}
