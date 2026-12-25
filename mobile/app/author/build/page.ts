// Build's hooks on the author preview's page (docs/rnd/in-game-builder-mode-2026-11-19.md decision
// 5, slice 6.4): the author routes' fetch, the Book's palette as the --loka-<role> variables ink()
// reads (build.ts), a double-click outside Build opening a line's
// field, the walk keys and the strip redraw that recounts Checks' `here`. panel.tsx starts it only in
// the author preview.
import { pagePaper, paletteNear, step, textField, walk, wordsIn } from '../prose_rules.ts';
import { boxes, building, opens, walkable } from './field.tsx';
import { serves, world } from './formwrite.ts';
import { toPencil } from './focus.ts';
import { strip } from './source.ts';
import { shutTray, trayed } from './tray.ts';

/** An author route's status and answer. The server refuses it (421) when `of`, the world asked about, is not the
 * one it has open: the page's for a Book line, else the one it named first, which the sheets are of. */
export async function api(
  path: string,
  sent?: object,
  of = world.sheets ?? (sent && world.page),
): Promise<[number, any]> {
  const r = await fetch(`/__author${path}`, {
    ...(sent && { method: 'POST', body: JSON.stringify(sent) }),
    ...(of && { headers: { 'x-loka-world': of } }),
  });
  const named = r.headers?.get('x-loka-world');
  if (named) serves(named);
  return [r.status, await r.json().catch(() => null)];
}
/** Whether the author server's journal still has `ids` as its newest Build writes (no later one, an
 * undo included; ids never repeat across restarts, write.ts), so a kept Undo chip names nothing else;
 * undefined when it cannot be read (no journal, not a list, the call cut). */
export const journaled = (ask: typeof api, ids: number[]) =>
  ask('/journal')
    .then(([s, rows]) =>
      s !== 200
        ? undefined
        : ((mine) => ids.every((id) => mine.some((e) => e.id === id)) && ids.includes(mine[0]?.id))(
            (rows as { id: number; by: string }[]).filter((e) => e.by === 'editor'),
          ),
    )
    .catch(() => undefined);
/** The Undo chip a reload kept under `key`, while `journaled` still holds its writes. */
export async function kept<W extends { id: number } | { ids: number[] }>(
  ask: typeof api,
  key: string,
) {
  let w: W | undefined;
  try {
    w = JSON.parse(localStorage.getItem(key) ?? 'null')?.w;
  } catch {} // a damaged entry: no chip
  return w && (await journaled(ask, 'ids' in w ? w.ids : [w.id])) ? w : undefined;
}
let frame = 0; // one reapply a frame: a Book fade rewrites its style every frame
const later = () => (frame ||= requestAnimationFrame(() => ((frame = 0), reapply())));
const observer = typeof MutationObserver === 'undefined' ? undefined : new MutationObserver(later);
const typing = (t: EventTarget | null) => t instanceof HTMLElement && textField(t);
const focused = () => document.activeElement as HTMLElement;

function reapply() {
  const book = document.querySelector('[data-testid="loka-book"]') ?? document.body;
  for (const [role, ink] of Object.entries(paletteNear(pagePaper(book))))
    document.documentElement.style.setProperty(`--loka-${role}`, ink);
  // the text keys the page draws, a choice's label and the open field's line too (badge's `here`):
  // a walk step or a focus move changes none
  const keys = new Set([...boxes.values()].map((b) => b.key));
  if (keys.size !== strip.drawn.size || [...keys].some((k) => !strip.drawn.has(k)))
    ((strip.drawn = keys), strip.redraw());
}
/** Enter in a one-line box, and Escape anywhere in an open tray, leave it as a press outside does: its words are written, and the
 * focus is its line's pencil's. Escape shuts the innermost: a picker in the tray, then the tray. */
function leaves(e: KeyboardEvent) {
  const at = e.target as HTMLElement;
  if (!['Enter', 'Escape'].includes(e.key) || !at?.closest?.('[data-testid="loka-line"]')) return;
  if (e.key === 'Enter') return typing(at) && toPencil(at);
  if (!trayed() || (typing(at) && !at.dataset.box)) return; // a line's own box, on the Book's page (field.tsx)
  e.stopPropagation();
  if (typing(at)) at.blur();
  toPencil(at);
  shutTray();
}
function onKey(e: KeyboardEvent) {
  leaves(e);
  const asked = walk(e, typing(e.target));
  if (!asked || !building()) return;
  const list = walkable(asked[0]);
  const next = list[step(list.length, list.indexOf(focused()), asked[1])];
  next?.focus(); // Enter or Space on it opens its field (field.tsx `keyed`)
  next?.scrollIntoView({ block: 'nearest' });
}
const onDouble = (e: MouseEvent) => {
  if (typing(e.target) || matchMedia('(pointer: coarse)').matches) return; // a word picked in a field
  for (let el = e.target as Element | null; el && el !== document.body; el = el.parentElement)
    if (opens(wordsIn(el), lineAt(el))) return;
};
/** The line of `el` the double-click's selected word starts on: a many-line page opens that line. */
function lineAt(el: Element) {
  const sel = document.getSelection?.(); // none in a node test's stand-in document
  const picked = sel?.rangeCount ? sel.getRangeAt(0) : undefined;
  if (!picked || !el.contains(picked.startContainer)) return 0;
  const before = document.createRange();
  before.selectNodeContents(el);
  before.setEnd(picked.startContainer, picked.startOffset);
  return before.toString().split('\n').length - 1;
}
const on = (): [EventTarget, string, EventListener][] => [
  [document, 'dblclick', onDouble as EventListener], // read at start(): a node import has no document
  [document, 'keydown', onKey as EventListener],
];
/** Starts the page hooks. The returned function stops them. */
export function start() {
  for (const [target, name, run] of on()) target.addEventListener(name, run, true);
  observer?.observe(document.body, {
    ...{ childList: true, subtree: true, characterData: true },
    attributeFilter: ['style', 'class'], // the Book turning to night repaints, adding no node
  });
  reapply();
  return () => {
    for (const [target, name, run] of on()) target.removeEventListener(name, run, true);
    observer?.disconnect();
    cancelAnimationFrame(frame); // a frame already asked for would repaint after the stop
    frame = 0;
    strip.drawn = new Set(); // no page counted: no `here`
    strip.redraw();
  };
}
