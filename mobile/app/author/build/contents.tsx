// size: allow 316, the Project page with the New of every kind, whose foot and rows share one state
// The Project page (loka-mgcff.10; the mock-up, docs/design/build-quiet.html): the search (search.tsx), then, while nothing is
// searched for, the ways to the Story, the Facts and the World settings, what was opened last, and every kind of thing the
// world has with its count, one open at a time to its names. At the foot, always in sight, New for every kind and what was
// changed last (recent.tsx): either stands in the place of the kinds.
import type { ReactNode } from 'react';
import { Pressable, Text, TextInput, View } from 'react-native';
import { KINDS, makes, type Kind } from '../../../../kernel/ts/play/kinds.ts';
import { create, NAMED, nodeOf } from '../../../../kernel/ts/play/mapedit.ts';
import { buildType, size, space } from '../../book/tokens.ts';
import { ink, standing } from './build.ts';
import { RULED } from './fieldstyle.ts';
import { nameFirst, opened, toggle } from './formwrite.ts';
import { waitGoes } from './given.ts';
import { areaName, heading } from './homes.tsx';
import { known } from './known.ts';
import { note } from './note.tsx';
import { commandListed, laidOut, pick } from './palette.tsx';
import * as quiet from './quiet.tsx';
import { recentRows, saidInRow } from './recent.tsx';
import { inRow, io, noted, refusal, row, run, tell } from './roomedit.tsx';
import { keyOf } from './saidline.tsx';
import { searchRows, seek, sought } from './search.tsx';
import { act, CONTROL, sheets } from './sheet.tsx';
import { newWorld } from './worlds.tsx';
import { asName, lately, things, visit, type Thing } from './things.ts';
import { openTray } from './tray.ts';

const WORDS = {
  contents: 'Project',
  story: 'Story',
  facts: 'Facts',
  world: 'World settings',
  spells: 'Actions and spells',
  add: '＋ Add something',
  recent: 'Recent changes',
  loading: 'Loading…',
  failed: 'The world could not be read.',
  lately: 'Lately: ',
  rest: (n: number) => `${n} more kinds`,
  nowhere: 'In no area',
  new: (kind: string) => `New ${kind}`,
  typed: (k: Kind) => (k.dir === 'spell' ? 'the word that casts it' : `${k.one} name`),
  first: (k: Kind) =>
    `Type ${k.dir === 'spell' ? WORDS.typed(k) : `the ${WORDS.typed(k)}`} first, then press New ${k.one}.`,
};
const names = new Map<string, string>(); // a NAMED kind's key, as typed: its field stands from the press that asks for it
let wanted = ''; // whose field takes the cursor when it is next drawn
/** What the starter guessed of a thing just made: its picker stands open on the page, the stop and the field. */
const GUESSED: Record<string, string[]> = {
  transports: ['is', '', 'destination'],
  quests: ['goal', '', 'objective'],
};
const [ADD, RECENT] = ['project add', 'project recent']; // the foot's two folds, kept over a reload
/** New for every kind, in the Project panel. */
export const adding = () => {
  opened.delete(RECENT);
  opened.add(ADD);
  seek('');
  known.open('contents');
};

/** New `kind`: its starter under a free key (or the typed one), then its sheet: a person's or item's, else its file's. */
export const made = (kind: string) =>
  NAMED.includes(kind) && !names.get(kind)?.trim() ? asked(kind) : making(kind);
/** Asks for the name `kind` needs first: the Project panel at its field, saying so (New pressed, or picked by its words). */
function asked(kind: string) {
  for (const [k, typed] of names) if (!typed.trim()) names.delete(k); // asked for before, and left
  names.set((wanted = kind), '');
  adding();
  tell(WORDS.first(KINDS.find((k) => k.dir === kind)!));
}
const making = (kind: string) =>
  run(async () => {
    const [, all] = (await known.api?.('/templates')) ?? []; // the templates' keys are taken too
    const temps: { dir: string; key: string }[] = Array.isArray(all) ? all : []; // a refusal is words
    const held = temps.filter((t) => t.dir === kind).map((t) => t.key);
    let files: string[] = []; // the files /new wrote (create keeps only the key)
    const post: typeof io.post = async (route, sent) => {
      const told = await noted.post(route, sent);
      files = (told.told as { files?: string[] })?.files ?? [];
      return told;
    };
    const here = known.here(); // a cutscene plays on entering it, when this world defines it
    const room = kind === 'cutscene' && known.rooms.some((r) => r.key === here) ? here : undefined;
    const key = await create({ ...noted, post }, kind, known.nodes, held, names.get(kind), room);
    names.delete(kind);
    if (key) opened.delete(ADD); // made: the page is its contents again
    // its own file (a transport's, not its action's of the same key; a cutscene's scenes/<key>.json), else the one it changed
    const own =
      files.find((f) => f.endsWith(`${kind}/${key}.json`)) ??
      files.find((f) => f.endsWith(`/${key}.json`)) ??
      files.find((f) => f !== 'cartridge.json');
    if (key && own && kind === 'quests') known.made[key] = own;
    if (key && own && !GUESSED[kind]) nameFirst(own); // else the guess takes the author, not the name
    if (key && ['npcs', 'items', 'quests'].includes(kind))
      known.open((known.born = `${nodeOf(kind)}:${key}`));
    else if (key && own) known.open(kind === 'facts' ? `facts:${key}` : `def:${own}`);
    if (key && own && GUESSED[kind]) openTray(keyOf(own, GUESSED[kind]));
  });

/** New for `kind`; one whose key is the author's takes it in a field once pressed. */
const maker = (k: Kind) => [
  names.has(k.dir) ? (
    <TextInput
      key={`name ${k.dir}`}
      ref={(e) => void (e && wanted === k.dir && ((wanted = ''), e.focus()))}
      accessibilityLabel={WORDS.typed(k)}
      placeholder={WORDS.typed(k)}
      placeholderTextColor={ink('dim')}
      autoCapitalize="none"
      defaultValue={names.get(k.dir)}
      onChangeText={(v) => void names.set(k.dir, v)}
      onSubmitEditing={() => void made(k.dir)}
      style={{ ...inRow, width: (k.dir === 'spell' ? 5 : 3) * size.touch, ...RULED }} // mutate-skip: layout; ruled as about.tsx's Move field
    />
  ) : null,
  act(WORDS.new(k.one), () => void made(k.dir), undefined, `new ${k.dir}`, undefined, k.dir === 'populations' ? waitGoes() : undefined), // prettier-ignore
];
/** What may be made where a search finds nothing. */
const offered = () => (
  <View key="offered" style={row}>
    {KINDS.filter((k) => ['rooms', 'npcs', 'items'].includes(k.dir)).flatMap(maker)}
  </View>
);
/** The kinds in the order an author looks for them; a kind left out comes after these. The facts and the outline have pages. */
const ORDER = 'rooms npcs items dialogues quests cutscene reactions actions statuses skills populations liquids'; // prettier-ignore
const COMMON = 8; // the first of them stand in sight, the others under one row. mutate-skip: uncalibrated design value
const PAGES = ['facts', 'outline', 'spell']; // a spell is among the actions
const place = (k: Kind) => (ORDER.split(' ').indexOf(k.dir) + 1 || KINDS.length) - 1;
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
/** Things of one kind, by name, a long list by area; two of one name each say where they are. */
function listed(its: Thing[]) {
  const many = new Map<string, number>();
  const bare = (t: Thing) => t.name.replace(/ \(\d+ of \d+\)$/, ''); // without things.ts's number for a twin
  for (const t of its) many.set(bare(t), (many.get(bare(t)) ?? 0) + 1);
  const named = its.map((t) => {
    const where = many.get(bare(t))! > 1 && t.where;
    const twin = t.name === bare(t) ? `${t.name} (${where})` : `${t.name.slice(0, -1)}, ${where})`;
    return { t, text: where ? twin : t.name };
  });
  if (its.length <= LONG || !its.some((t) => t.area)) return named.map(nameRow);
  const areas = [...new Set(its.map((t) => t.area ?? ''))].sort((x, y) => +!x - +!y || x.localeCompare(y)); // prettier-ignore
  let n = 0;
  return areas.flatMap((area) => [
    <View key={`area ${area}`} style={OUT}>
      {heading(area ? areaName(area) : WORDS.nowhere)}
    </View>,
    ...named.filter(({ t }) => (t.area ?? '') === area).map((x) => nameRow(x, n++)),
  ]);
}
const LONG = 20; // a longer list stands by area. mutate-skip: uncalibrated design value
/** A name in an open kind. The list is one stop of Tab: Up and Down go along it. */
const nameRow = ({ t, text }: { t: Thing; text: string }, i: number) => (
  <Pressable
    key={t.ref}
    accessibilityRole="link"
    accessibilityLabel={text}
    onPress={() => visit(t.page, t.ref)}
    {...({ tabIndex: i ? -1 : 0, onKeyDown: along } as object)}
    style={{ ...CONTROL, alignItems: 'flex-start' }}
  >
    <Text style={{ ...buildType.note, color: ink('fg') }}>{text}</Text>
  </Pressable>
);
function along(e: KeyboardEvent) {
  const by = { ArrowDown: 1, ArrowUp: -1 }[e.key];
  if (!by) return;
  const at = (e.preventDefault(), e.currentTarget as HTMLElement);
  const all = [...at.parentElement!.querySelectorAll<HTMLElement>('[role=link]')];
  const next = all[all.indexOf(at) + by] ?? at;
  [at.tabIndex, next.tabIndex] = [-1, 0]; // the list's one stop is where it was left
  next.focus();
}
/** A row that opens: what it is, and how many it holds. One row of a set is open at a time; its `under` is the row it stands within. */
function kindRow(id: string, name: string, n: number, body: () => ReactNode, under = '') {
  const open = opened.has(id);
  const turn = () => {
    for (const k of [...opened])
      if (k.startsWith(KIND) && k !== id && k !== under) opened.delete(k);
    toggle(id);
  };
  return (
    <View key={id} style={SET}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name} ${n}`}
        aria-expanded={open}
        onPress={turn}
        style={ROW}
      >
        <Text style={{ ...buildType.note, color: ink('fg') }}>{name}</Text>
        <Text style={{ ...buildType.note, color: ink('dim') }}>{n}</Text>
      </Pressable>
      {open && <View style={NAMES}>{body()}</View>}
    </View>
  );
}
const KIND = 'project kind ';
const REST = `${KIND}rest`;
/** What stands for a world not read yet; '' once it is, and for one that does not compile: the strip says why. */
export const unread = () =>
  known.story || standing({ diagnostics: known.said })
    ? ''
    : known.failed
      ? WORDS.failed
      : WORDS.loading;
function kinds() {
  if (unread())
    return [
      <View key="loading" style={row}>
        {note(unread())}
      </View>,
    ];
  const all = things();
  const of = (k: Kind) =>
    all.filter((t) => t.kind === k || (k.dir === 'actions' && t.kind.dir === 'spell'));
  const some = KINDS.filter((k) => !PAGES.includes(k.dir) && of(k).length).sort((a, b) => place(a) - place(b)); // prettier-ignore
  const draw = (under?: string) => (k: Kind) =>
    kindRow(
      `${KIND}${k.dir}`,
      k.dir === 'actions' ? WORDS.spells : cap(k.many),
      of(k).length,
      () => listed(of(k)),
      under,
    );
  const rest = some.filter((k) => place(k) >= COMMON);
  if (rest.length < 3) return some.map(draw());
  const many = rest.reduce((n, k) => n + of(k).length, 0);
  return [
    ...some.filter((k) => !rest.includes(k)).map(draw()),
    kindRow(REST, WORDS.rest(rest.length), many, () => rest.map(draw(REST))),
  ];
}
/** The foot, one of its two folds open at a time. */
function foot() {
  const turn = (id: string, other: string) => () => (
    opened.delete(other),
    sought() ? (opened.add(id), seek('')) : toggle(id)
  ); // over a search, it opens
  const dim = (words: string, id: string, other: string) =>
    act(words, turn(id, other), opened.has(id), id, opened.has(id) || undefined, undefined, 'rare');
  return (
    <View key="foot" style={FOOT}>
      {dim(WORDS.add, ADD, RECENT)}
      {dim(WORDS.recent, RECENT, ADD)}
    </View>
  );
}
/** What was opened last, in a line of text. */
function last() {
  const all = lately().flatMap((t, i) => [i ? ', ' : '', asName(t.ref)]);
  return all.length ? <View key="last" style={LAST}>{quiet.sentence([WORDS.lately, ...all], false)}</View> : null; // prettier-ignore
}
const offers = (k: Kind) => makes(k) && k.dir !== 'outline' && !(k.dir === 'layout' && laidOut());
const makers = () => (
  <View key="new" style={row}>
    {KINDS.filter(offers).flatMap(maker)}
    {newWorld()}
  </View>
);
const browse = () => [
  <View key="ways" style={WAYS}>
    {[
      [WORDS.story, 'story'],
      [WORDS.facts, 'facts'],
      [WORDS.world, 'def:cartridge.json'],
    ].map(([words, page]) => (
      <Text key={page} style={{ ...buildType.note, color: ink('fg'), lineHeight: size.touch }}>
        {quiet.name(words!, () => known.open(page!))}
      </Text>
    ))}
  </View>,
  last(),
  ...kinds(),
];
// mutate-skip: layout and looks, all of it below
const WAYS = { ...row, justifyContent: 'center', columnGap: space.lg } as const;
const SET = { marginHorizontal: space.md, borderTopWidth: 1, borderColor: ink('line') } as const;
const OUT = { marginHorizontal: -space.md } as const; // a heading's own padding, within the row's
const LAST = { marginHorizontal: space.md, marginBottom: space.md } as const;
const ROW = {
  minHeight: size.touch,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
} as const;
const NAMES = { paddingBottom: space.md } as const;

const FOOT = {
  ...row,
  marginHorizontal: space.md,
  paddingHorizontal: 0,
  position: 'sticky' as 'relative', // web: in sight however long the list
  bottom: 0,
  backgroundColor: ink('card'),
  borderTopWidth: size.rule,
  borderColor: ink('line'),
} as const;

sheets.contents = {
  title: () => WORDS.contents,
  body: () => [
    opened.has(RECENT) && !sought() && saidInRow() ? null : refusal(),
    ...searchRows(commandListed, pick, offered),
    ...(sought()
      ? []
      : opened.has(ADD)
        ? [makers()]
        : opened.has(RECENT)
          ? recentRows()
          : browse()),
    foot(),
  ],
};
export { WORDS as CONTENTS };
