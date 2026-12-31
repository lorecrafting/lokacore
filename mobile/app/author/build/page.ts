// Build's hooks on the author preview's page (docs/rnd/in-game-builder-mode-2026-11-19.md decision
// 5, slice 6.4): the author routes' fetch, the Book's palette as the --loka-<role> variables ink()
// reads (build.ts), a double-click outside Build opening a line's
// field, the walk keys and the strip redraw that recounts Checks' `here`. panel.tsx starts it only in
// the author preview.
import { pagePaper, paletteNear, step, textField, walk, wordsIn } from '../prose_rules.ts';
import { boxes, building, opens, walkable } from './field.tsx';
import { CURSOR } from './fieldstyle.ts';
import { serves, unmade, world } from './formwrite.ts';
import { lineOf, openedBy, toPencil } from './focus.ts';
import { DOWN, SILENT, unheard, worldIn } from './known.ts';
import { leftFields } from './linedraft.ts';
import { strip } from './source.ts';
import { drawn, stay } from './stay.ts';
import { shutTray, trayed } from './tray.ts';

/** The strip says a stopped server (the preview answers 502 for it), or one not heard at all, until it answers again. */
function heardFrom(note = '') {
  if (note === strip.note || !(note || unheard(strip.note))) return;
  strip.note = note;
  strip.redraw();
}
const cut = (cause: unknown): never => {
  heardFrom(SILENT);
  throw new TypeError(SILENT, { cause }); // still fetch's own kind: a cut call (roomedit.tsx `lost`)
};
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
  }).catch(cut);
  heardFrom(r.status === 502 ? DOWN : '');
  const named = r.headers?.get('x-loka-world');
  if (named) serves(named);
  const folder = r.headers?.get('x-loka-folder');
  if (folder) worldIn(folder);
  // no JSON is no answer to read; an answer cut short (hold.ts stops the page's loading) was not heard, and is no empty one
  return [r.status, await r.json().catch((e) => (e instanceof SyntaxError ? null : cut(e)))];
}
let frame = 0; // one reapply a frame: a Book fade rewrites its style every frame
const later = () => (frame ||= requestAnimationFrame(() => ((frame = 0), reapply())));
const observer = typeof MutationObserver === 'undefined' ? undefined : new MutationObserver(later);
const typing = (t: EventTarget | null) => t instanceof HTMLElement && textField(t);
const focused = () => document.activeElement as HTMLElement;

let left = 0; // the fields not saved the strip drew last
function reapply() {
  const book = document.querySelector('[data-testid="loka-book"]') ?? document.body;
  for (const [role, ink] of Object.entries(paletteNear(pagePaper(book))))
    document.documentElement.style.setProperty(`--loka-${role}`, ink);
  // the text keys the page draws, a choice's label and the open field's line too (badge's `here`):
  // a walk step or a focus move changes none
  const keys = new Set([...boxes.values()].map((b) => b.key));
  const now = leftFields().length + unmade.size;
  if (now !== left || keys.size !== strip.drawn.size || [...keys].some((k) => !strip.drawn.has(k)))
    ((left = now), (strip.drawn = keys), strip.redraw());
}
/** Enter in a one-line box, and Escape anywhere in an open tray, leave it as a press outside does: its words are written, and the
 * focus is its line's pencil's. Escape shuts the innermost: a picker in the tray, then the tray. A row's card is a tray,
 * and the value that opened it the pencil. */
export function leaves(e: KeyboardEvent) {
  const at = e.target as HTMLElement;
  const line = ['Enter', 'Escape'].includes(e.key) && lineOf(at);
  if (!line) return;
  if (e.key === 'Enter') return typing(at) && toPencil(at);
  const value = openedBy(line);
  if (!(trayed() || value) || (typing(at) && !at.dataset.box)) return; // a line's own box, on the Book's page (field.tsx)
  e.stopPropagation();
  if (typing(at)) at.blur();
  toPencil(at);
  // a picker that stands open in the card goes before it
  if (value && !(trayed() && line.querySelectorAll('[aria-expanded="true"]').length > 1))
    value.click();
  else shutTray();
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
  const cursor = document.createElement('style');
  cursor.textContent = CURSOR;
  document.head.append(cursor);
  reapply();
  const unstay = stay();
  drawn();
  return () => {
    unstay();
    cursor.remove();
    for (const [target, name, run] of on()) target.removeEventListener(name, run, true);
    observer?.disconnect();
    cancelAnimationFrame(frame); // a frame already asked for would repaint after the stop
    frame = 0;
    strip.drawn = new Set(); // no page counted: no `here`
    strip.redraw();
  };
}
