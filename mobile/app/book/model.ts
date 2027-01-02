// size: allow 318, the condition line names one tick or several (loka-kgd.209); bleeding's parts
import { dreamPages, dreamAt } from './dreams.ts';
import type {
  ActionInput,
  EntityId,
  GameView,
  Intent,
  Key,
} from '../../packages/game-view/session.ts';
import type { Button, DetailLine } from './presenter.ts';
import { commandOf, rank, WORDS } from './buttons.ts';
export { buttonsOf } from './buttons.ts';
import { cap, doorSentence, dur, message, reasonOf, refusedSentence, why } from './words.ts';
import { opens, things } from './item-pages.ts';
export { things, restoredItemPages } from './item-pages.ts';
type Say = (key: string) => string;
type Quest = GameView['journal'][number];
export const unfinished = (q: Quest) => q.state === 'active' || q.state === 'objectives_complete';
// The running head's quest. ponytail: the first in journal order; several at once await a GameView answer.
export const headQuest = (view: GameView) => view.journal.find((q) => unfinished(q) && q.journal);
// Bleeding's label, time left and cadence: the status icon's tip takes two, its name all three.
export const bleedingParts = (b: NonNullable<GameView['bleeding']>, time: number, text: Say) => [
  text(b.label),
  `${dur(Math.max(0, b.ends_at - time))} remaining`,
  `${b.hp_loss} HP each ${dur(b.tick_every)}`,
];
// Toolbox row W24 Journal countdown (designer to approve); no colon label (owner 2026-11-19, loka-bptw).
export const timeLeft = (remaining: number) => `${dur(remaining)} left`;
type Condition = NonNullable<GameView['conditions']>[number];
// A permanent status (row W8) has no end, so no time part.
const left = (c: Condition, time: number) =>
  c.ends_at === undefined ? '' : `${dur(Math.max(0, c.ends_at - time))} remaining`;
export const conditionLine = (c: Condition, time: number, text: Say) =>
  [text(c.label), left(c, time)].filter(Boolean).join(' · ') +
  // A status that never ticks (row 2c) shows no tick part.
  tickings(c)
    .map(
      (t) =>
        ` · ${t.per_tick > 0 ? '+' : ''}${t.per_tick} ${t.resource.toUpperCase()} each ${dur(c.tick_every)}`,
    )
    .join('');
// Each pool a status ticks and by how much: one `resource`, or several `ticks` (loka-kgd.209).
export const tickings = (c: Condition) =>
  c.ticks ?? (c.per_tick === undefined ? [] : [{ resource: c.resource!, per_tick: c.per_tick }]);
// A status icon's hold tip (book-ui.md Conditions details): label and time left, no tick part.
export const statusTip = (c: Condition, time: number, text: Say) =>
  [text(c.label), left(c, time)].filter(Boolean).join(', ');
// Book UI Sense cues details (wording proposed; designer to approve): the direction key, none here.
export const cueLine = (c: NonNullable<GameView['cues']>[number], text: Say) =>
  `${text(c.text)}${c.direction ? ` from the ${c.direction}` : ''}`;

export type Exit = { direction: string; button: Button };
export type Thing =
  GameView['entities'][number] | NonNullable<GameView['entities'][number]['contents']>[number];
export type Page =
  | {
      kind:
        | 'contents'
        | 'character'
        | 'skills'
        | 'journal'
        | 'carrying'
        | 'map'
        | 'settings'
        | 'credits'
        | 'afterword'
        | 'chapter'
        | 'combat';
    }
  | { kind: 'thing' | 'board' | 'notice' | 'dream' | 'shelf' | 'sale' | 'inside'; id: string }
  | { kind: 'dialogue'; speaker?: string };

export const npcPage = (page: Page | undefined, view: GameView) =>
  page?.kind === 'dialogue' ||
  (page?.kind === 'thing' && view.entities.some((e) => e.id === page.id && e.kind === 'npc'));

// A detail page (owner pick mvlrlvappy4w), Contents and its sections (loka-8lpm) draw no status line.
const DETAIL =
  'thing board notice dialogue shelf sale inside contents character skills carrying map journal settings credits afterword';
export const detailPage = (page: Page | undefined) => DETAIL.split(' ').includes(page?.kind ?? '');

export { nextPosition, POSITION_ACTIONS } from './positions.ts';

export function pagesAfter(stack: Page[], before: GameView, after: GameView): Page[] {
  if (after.combat) return stack.at(-1)?.kind === 'combat' ? stack : [{ kind: 'combat' }];
  if (before.combat || stack.some((page) => page.kind === 'combat')) return [];
  if (after.chapter && before.chapter?.index !== after.chapter.index) return titled(after);
  // The book closes over whatever was open; a chapter's title page is still read first.
  if (after.closed) return before.closed ? stack : stack.filter((p) => p.kind === 'chapter');
  if (before.place.id !== after.place.id) return [];
  const dreaming = dreamPages(stack, before, after);
  if (dreaming) return dreaming;
  const visible = things(after);
  const boards = after.notice_boards ?? [];
  const notices = [...(after.notices ?? []), ...boards.flatMap((b) => b.notices)];
  const missing = stack.findIndex(
    (p) =>
      (p.kind === 'board' && !boards.some((b) => b.id === p.id)) ||
      (p.kind === 'notice' && !notices.some((n) => n.id === p.id)),
  );
  if (missing >= 0) return stack.slice(0, missing);
  // A person's pages, shop and Look pages included, go with them (Shelf.tsx); an Inside page with
  // its lid.
  const gone = stack.findIndex((p) => {
    const at = 'id' in p && visible.find((e) => e.id === p.id);
    return (
      ['thing', 'shelf', 'sale', 'inside'].includes(p.kind) &&
      (!at || (p.kind === 'inside' && at.kind !== 'npc' && !opens(after, at)))
    );
  });
  if (gone < 0) return stack;
  const page = stack[gone];
  if (page.kind === 'thing' && after.choice?.speaker_id === page.id)
    return [...stack.slice(0, gone), { kind: 'dialogue', speaker: page.id }];
  return stack.slice(0, gone);
}
const OWN = [
  'flee',
  'look',
  'choose',
  'close_choice',
  'continue',
  'stand',
  'sit',
  'rest',
  'sleep',
  'raise_attribute', // the Character page's own cards
];
// Not a World verb line: another page's, control's or the say field's own action.
export const notVerb = (key: string) => OWN.includes(key) || key === 'scan' || WORDS.includes(key);

export function group(all: Button[]) {
  const buttons = all.filter((b) => !WORDS.includes(b.action_key)); // the say field's sends are apart
  const dir = (b: Button) => (b.input as { direction?: string }).direction;
  const aimed = (b: Button) => b.target_ids.length > 0;
  return {
    look: buttons.find((b) => b.action_key === 'look' && !aimed(b)),
    exits: buttons.flatMap((b) =>
      b.action_key === 'move' && dir(b) ? [{ direction: dir(b)!, button: b }] : [],
    ),
    door: (direction: string) =>
      buttons.filter((b) => !['move', 'flee'].includes(b.action_key) && dir(b) === direction),
    flee: buttons.filter((b) => b.action_key === 'flee'),
    bandage: buttons.filter((b) => b.action_key === 'bandage'),
    continue: buttons.find((b) => b.action_key === 'continue'),
    position: buttons.filter(
      (b) => !b.detail_id && ['stand', 'sit', 'rest', 'sleep'].includes(commandOf(b)),
    ),
    choice: buttons.filter((b) => b.action_key === 'choose' || b.action_key === 'close_choice'),
    place: buttons.filter(
      (b) => !b.detail_id && (!aimed(b) || b.place) && !dir(b) && !notVerb(b.action_key),
    ),
    word: all.filter((b) => WORDS.includes(b.action_key)),
    on: (id: string) =>
      buttons
        .filter((b) => (b.detail_id ? b.detail_id === id : b.target_ids.includes(id)))
        .sort((a, b) => rank(a) - rank(b)), // stable: GameView order within a group
  };
}
// A touch link in authored prose: `[words](target)`.
export const LINK = /\[([^\]]*)\]\(([^)]*)\)/g;
export const plain = (s: string) => s.replace(LINK, '$1');

export { cap, why };

// A closed exit's log line: reason tag, then the cartridge's sentence, a shut door's, or the frame.
export const refused = (
  e: Extract<GameView['exits'][number], { available: false }>,
  text: (key: string) => string,
): Extract<DetailLine, { kind: 'refused' }> => ({
  kind: 'refused',
  reason: reasonOf(e.reason),
  text: e.reason.message
    ? text(e.reason.message.key)
    : (refusedSentence(e.reason) ??
      doorSentence(e) ??
      `The way ${e.direction} is ${why(e, text)}.`),
});

export const absent = (v: GameView) =>
  !v.choice || v.entities.some((e) => e.id === v.choice!.speaker_id)
    ? ''
    : v.choice.speaker_id
      ? 'They are not here to answer. Find them, or close this.'
      : 'No one is here to answer.';

export type Pool = NonNullable<GameView['resources']>[number];
// The status line's banded pools; any other count draws bare in Character (book-ui.md#world-and-status-entry).
export const isPool = (r: Pool) => ['hp', 'ma', 'mv'].includes(r.resource.key);
export const toneOf = (r: Pool) => (isPool(r) ? r.tone : 'normal');
export const pools = (rs?: readonly Pool[]) => {
  const shown = rs?.filter(isPool);
  return shown?.length ? shown : undefined;
};

// The sky as one glyph (StatusLine draws it): the sun by its phase while it is up,
// the moon by its phase at night; undefined for any other phase, so the earthly branch shows.
// ☀ carries U+FE0E so no platform draws it as an emoji. Ink is the dark side of the moon: ○ full,
// ● new; ☽ ◐ wax lit on the right, ◑ ☾ wane lit on the left.
const SUN: Record<string, string> = { dawn: '☼', day: '☀\uFE0E', dusk: '☉' };
const MOON: Record<string, string> = {
  new: '●',
  waxing_crescent: '☽',
  first_quarter: '◐',
  waxing_gibbous: '◐',
  full: '○',
  waning_gibbous: '◑',
  last_quarter: '◑',
  waning_crescent: '☾',
};
export const sky = (solar?: string, lunar?: string) =>
  solar === 'night' ? (MOON[lunar!] ?? '☾') : SUN[solar!];
export const bandPhrase = (r: Pick<Pool, 'band'>, text: (key: string) => string | undefined) => {
  const key = `band.${r.band}`;
  const phrase = text(key);
  return phrase && phrase !== key ? phrase : r.band.replaceAll('_', ' ');
};
export const said = (
  rs: readonly Pool[],
  text: (key: string) => string | undefined = () => undefined,
) =>
  [
    rs.map((r) => `${r.resource.key} ${r.current}/${r.maximum}`).join(' '),
    ...rs.filter((r) => r.resource.key === 'hp').map((r) => `hp ${bandPhrase(r, text)}`),
  ].join('; ');

// Logical seconds: 子 spans 23:00–01:00; English double-hour names serve VoiceOver.
const ANIMALS = 'Rat Ox Tiger Rabbit Dragon Snake Horse Goat Monkey Rooster Dog Pig'.split(' ');
const STARTS = ['eleven', 'one', 'three', 'five', 'seven', 'nine'];
export const branch = (t: number) => {
  const i = Math.floor(((Math.floor(t / 3600) + 1) % 24) / 2);
  const label = `Hour of the ${ANIMALS[i]}, ${STARTS[i % 6]} to ${STARTS[(i + 1) % 6]}`;
  return { glyph: '子丑寅卯辰巳午未申酉戌亥'[i]!, label };
};

export const initialPages = (v: GameView): Page[] =>
  v.combat ? [{ kind: 'combat' }] : v.chapter ? titled(v) : v.choice ? [conversation(v)] : [];

// Continue dismisses the title only: an open choice waits on its speaker's page beneath.
const titled = (v: GameView): Page[] => [
  ...(v.choice ? [conversation(v)] : []),
  { kind: 'chapter' },
];

// Recover only the actual saved choice: a projected speaker has an ordinary entity page.
export const conversation = (v: GameView): Page =>
  v.entities.some((e) => e.id === v.choice?.speaker_id)
    ? { kind: 'thing', id: v.choice!.speaker_id! }
    : { kind: 'dialogue', speaker: v.choice?.speaker_id };

// A first-run hint's "seen" flag in a key-value store (the shell's key-value store: its own file, not the
// save). A store that throws falls back to this session's memory: a hint never stops the book.
type Store = { getItemSync(key: string): string | null; setItemSync(key: string, v: string): void };
export type Hint = ReturnType<typeof hint>;
export function hint(store: Store, key: string) {
  let seen = false;
  return {
    seen: () => {
      try {
        return seen || store.getItemSync(key) !== null;
      } catch {
        return seen;
      }
    },
    see: () => {
      seen = true;
      try {
        store.setItemSync(key, '1');
      } catch {} // ponytail: the next launch shows the hint again
    },
  };
}

export function actionContext(
  view: GameView,
  b: Pick<Button, 'action_key' | 'command' | 'target_ids' | 'input' | 'detail_id'>,
  generation: number,
) {
  const exit = view.exits.find(
    (e) => e.direction === (b.input as { direction?: string }).direction,
  );
  return JSON.stringify([
    generation,
    b.action_key,
    b.command,
    b.target_ids,
    b.detail_id,
    Object.entries(b.input)
      // A typed answer or word keeps the offered button's context (and its live token).
      .filter(([key]) => !(b.action_key === 'choose' && key === 'answer'))
      .filter(([key]) => !(WORDS.includes(b.action_key) && key === 'word'))
      .sort(([a], [z]) => a.localeCompare(z)),
    b.detail_id?.startsWith('dream:') ? dreamAt(view, b.detail_id.slice('dream:'.length)) : null,
    view.actor_id,
    view.place.id,
    view.choice,
    view.scene,
    view.combat?.encounter_id, // a round changes the foe's condition and the queue, not the fight
    commandOf(b) === 'use_transport'
      ? view.notices?.find((n) => n.id === b.detail_id)?.transport
      : null,
    ['fill', 'pour', 'consume', 'use_service'].includes(commandOf(b))
      ? things(view)
          .filter((e) => b.target_ids.includes(e.id))
          .map((e) => [e.id, e.liquid, 'services' in e ? e.services : undefined])
      : null,
    ['stand', 'sit', 'rest', 'sleep'].includes(b.action_key) ? view.position : null,
    exit ? [exit.sight?.room, exit.door?.state] : null,
  ]);
}

export const intentOf = ({ action_key, target_ids, input, token }: Button): Intent => ({
  action_key: action_key as Key,
  target_ids: target_ids as EntityId[],
  input: input as ActionInput,
  ...(token && { view_freshness_token: token }),
});
