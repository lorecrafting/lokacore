// The Project page (loka-mgcff.10; the mock-up, docs/design/build-quiet.html): the search (search.tsx), then, while nothing is
// searched for, the ways to the Story, the Facts and the World settings, and every kind of thing the world has with its
// count, opening to their names. At the foot, New for every kind, and what was changed and opened last (recent.tsx).
import { Pressable, Text, TextInput, View } from 'react-native';
import { KINDS, makes, type Kind } from '../../../../kernel/ts/play/kinds.ts';
import { create, NAMED, nodeOf } from '../../../../kernel/ts/play/mapedit.ts';
import { size, space, type } from '../../book/tokens.ts';
import { ink, standing } from './build.ts';
import { RULED } from './fieldstyle.ts';
import { opened, toggle } from './formwrite.ts';
import { heading } from './homes.tsx';
import { known } from './known.ts';
import { nameList } from './namelist.tsx';
import { note } from './note.tsx';
import { commandListed, laidOut, pick } from './palette.tsx';
import * as quiet from './quiet.tsx';
import { recentRows, saidInRow } from './recent.tsx';
import { inRow, io, refusal, row, run, tell } from './roomedit.tsx';
import { searchRows, seek, sought } from './search.tsx';
import { act, sheets } from './sheet.tsx';
import { asName, lately, things, visit, type Thing } from './things.ts';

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
  lately: 'Recently opened',
  new: (kind: string) => `New ${kind}`,
  typed: (k: Kind) => (k.dir === 'spell' ? 'the word that casts it' : `${k.one} name`),
  first: (k: Kind) =>
    `Type ${k.dir === 'spell' ? WORDS.typed(k) : `the ${WORDS.typed(k)}`} first, then press New ${k.one}.`,
};
const names = new Map<string, string>(); // a NAMED kind's key, as typed
const [ADD, RECENT] = ['project add', 'project recent']; // the foot's two folds, kept over a reload

/** New `kind`: its starter under a free key (or the typed one), then its sheet: a person's or item's, else its file's. */
export const made = (kind: string) =>
  NAMED.includes(kind) && !names.get(kind)?.trim() ? asked(kind) : making(kind);
/** Asks for the name `kind` needs first: the Project panel at its field, saying so (New pressed, or picked by its words). */
function asked(kind: string) {
  opened.delete(RECENT);
  opened.add(ADD);
  seek('');
  known.open('contents');
  tell(WORDS.first(KINDS.find((k) => k.dir === kind)!));
}
const making = (kind: string) =>
  run(async () => {
    const [, all] = (await known.api?.('/templates')) ?? []; // the templates' keys are taken too
    const temps: { dir: string; key: string }[] = Array.isArray(all) ? all : []; // a refusal is words
    const held = temps.filter((t) => t.dir === kind).map((t) => t.key);
    let files: string[] = []; // the files /new wrote (create keeps only the key)
    const post: typeof io.post = async (route, sent) => {
      const told = await io.post(route, sent);
      files = (told.told as { files?: string[] })?.files ?? [];
      return told;
    };
    const here = known.here(); // a cutscene plays on entering it, when this world defines it
    const room = kind === 'cutscene' && known.rooms.some((r) => r.key === here) ? here : undefined;
    const key = await create({ ...io, post }, kind, known.nodes, held, names.get(kind), room);
    names.delete(kind);
    // its own file (a cutscene's scenes/<key>.json, not its quest), else the one it changed (facts.json)
    const own =
      files.find((f) => f.endsWith(`/${key}.json`)) ?? files.find((f) => f !== 'cartridge.json');
    if (key && own && kind === 'quests') known.made[key] = own;
    if (key && ['npcs', 'items', 'quests'].includes(kind))
      known.open((known.born = `${nodeOf(kind)}:${key}`));
    else if (key && kind === 'facts') known.open(`facts:${key}`);
    else if (key && own) known.open(`def:${own}`);
  });

/** New for `kind`; one whose key is the author's takes it in a field first. */
const maker = (k: Kind) => [
  NAMED.includes(k.dir) ? (
    <TextInput
      key={`name ${k.dir}`}
      accessibilityLabel={WORDS.typed(k)}
      placeholder={WORDS.typed(k)}
      autoCapitalize="none"
      defaultValue={names.get(k.dir)}
      onChangeText={(v) => void names.set(k.dir, v)}
      style={{ ...inRow, width: (k.dir === 'spell' ? 5 : 3) * size.touch, ...RULED }} // mutate-skip: layout; ruled as about.tsx's Move field
    />
  ) : null,
  act(WORDS.new(k.one), () => void made(k.dir), undefined, `new ${k.dir}`),
];
/** The kinds in the order an author looks for them; a kind left out comes after these. The facts and the outline have pages. */
const ORDER = 'rooms npcs items dialogues quests cutscene reactions actions statuses skills populations liquids'; // prettier-ignore
const PAGES = ['facts', 'outline', 'spell']; // a spell is among the actions
const place = (k: Kind) => (ORDER.split(' ').indexOf(k.dir) + 1 || KINDS.length) - 1;
const cap = (s: string) => s[0]!.toUpperCase() + s.slice(1);
/** The things of kind `k`, by name; two of one name each say where they are. */
function listed(k: Kind, its: Thing[]) {
  const many = new Map<string, number>();
  const bare = (t: Thing) => t.name.replace(/ \(\d+ of \d+\)$/, ''); // without things.ts's number for a twin
  for (const t of its) many.set(bare(t), (many.get(bare(t)) ?? 0) + 1);
  const names = its.map((t): quiet.Value => {
    const go = () => visit(t.page, t.ref);
    const where = many.get(bare(t))! > 1 && t.where;
    const twin = t.name === bare(t) ? `${t.name} (${where})` : `${t.name.slice(0, -1)}, ${where})`;
    const text = where ? twin : t.name;
    return { text, key: t.ref, open: false, press: go, leads: go };
  });
  return nameList(`project ${k.dir}`, names);
}
/** A kind's row, its name and how many there are, which a press opens to their names. */
function kindRow(k: Kind, its: Thing[]) {
  const id = `project ${k.dir}`;
  const open = opened.has(id);
  const name = k.dir === 'actions' ? WORDS.spells : cap(k.many);
  return (
    <View key={id} style={KIND}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${name} ${its.length}`}
        aria-expanded={open}
        onPress={() => toggle(id)}
        style={ROW}
      >
        <Text style={{ ...type.log, color: ink('fg') }}>{name}</Text>
        <Text style={{ ...type.log, color: ink('dim') }}>{its.length}</Text>
      </Pressable>
      {open && <View style={NAMES}>{listed(k, its)}</View>}
    </View>
  );
}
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
  return KINDS.filter((k) => !PAGES.includes(k.dir) && of(k).length)
    .sort((a, b) => place(a) - place(b))
    .map((k) => kindRow(k, of(k)));
}
/** The foot, one of its two folds open at a time. */
function foot() {
  const turn = (id: string, other: string) => () => (opened.delete(other), toggle(id));
  const dim = (words: string, id: string, other: string) =>
    act(words, turn(id, other), opened.has(id), id, undefined, undefined, 'rare');
  const last = lately();
  return [
    <View key="foot" style={{ ...row, paddingTop: space.md }}>
      {dim(WORDS.add, ADD, RECENT)}
      {dim(WORDS.recent, RECENT, ADD)}
    </View>,
    opened.has(ADD) && (
      <View key="new" style={row}>
        {KINDS.filter(
          (k) => makes(k) && k.dir !== 'outline' && !(k.dir === 'layout' && laidOut()),
        ).flatMap(maker)}
      </View>
    ),
    ...(opened.has(RECENT) ? recentRows() : []),
    ...(opened.has(RECENT) && last.length
      ? [
          heading(WORDS.lately),
          <View key="last" style={NAMES}>
            {nameList(
              'lately',
              last.map((t) => asName(t.ref) as quiet.Value),
            )}
          </View>,
        ]
      : []),
  ];
}
const browse = () => [
  <View key="ways" style={WAYS}>
    {[
      [WORDS.story, 'story'],
      [WORDS.facts, 'facts'],
      [WORDS.world, 'def:cartridge.json'],
    ].map(([words, page]) => (
      <Text key={page} style={{ ...type.log, color: ink('fg') }}>
        {quiet.name(words!, () => known.open(page!))}
      </Text>
    ))}
  </View>,
  ...kinds(),
  ...foot(),
];
// mutate-skip: layout and looks, all of it below
const WAYS = {
  ...row,
  justifyContent: 'center',
  columnGap: space.lg,
  paddingBottom: space.md,
} as const;
const KIND = { marginHorizontal: space.md, borderTopWidth: 1, borderColor: ink('line') } as const;
const ROW = {
  minHeight: size.touch,
  flexDirection: 'row',
  alignItems: 'center',
  justifyContent: 'space-between',
} as const;
const NAMES = { paddingBottom: space.md } as const;

sheets.contents = {
  title: () => WORDS.contents,
  body: () => [
    opened.has(RECENT) && !sought() && saidInRow() ? null : refusal(),
    ...searchRows(commandListed, pick),
    ...(sought() ? [] : browse()),
  ],
};
export { WORDS as CONTENTS };
