// The Project panel (docs/design/build-open-page.md, Project; slice 10): the search (search.tsx), then, while nothing is
// searched for, the things last opened and every thing of the world in shut groups by what it is (kernel kinds.ts), each
// kind with its New. The Story group is story.tsx's, World's settings worldtab.tsx's, Recent changes recent.tsx's.
import { cloneElement, type ReactNode } from 'react';
import { Text, TextInput, View } from 'react-native';
import { GROUPS, makes, type Kind } from '../../../../kernel/ts/play/kinds.ts';
import { create, NAMED, nodeOf } from '../../../../kernel/ts/play/mapedit.ts';
import { size, space, type } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { RULED } from './fieldstyle.ts';
import { opened, toggle } from './formwrite.ts';
import { known } from './known.ts';
import { load } from './generic.tsx';
import { areaName } from './homes.tsx';
import { note } from './note.tsx';
import { commandListed, pick } from './palette.tsx';
import { recentRows } from './recent.tsx';
import { inRow, io, refusal, row, run, tell } from './roomedit.tsx';
import { searchRows, seek, sought } from './search.tsx';
import { act, rare, sheets } from './sheet.tsx';
import { goTo, storyRows } from './story.tsx';
import { lately, things, visit, type Thing } from './things.ts';
import { worldRows } from './worldtab.tsx';

const WORDS = {
  contents: 'Project',
  lately: 'Recently opened',
  recent: 'Recent changes',
  held: (name: string, n: number) => `${name} · ${n}`,
  new: (kind: string) => `New ${kind}`,
  typed: (k: Kind) => (k.dir === 'spell' ? 'the word that casts it' : `${k.one} name`),
  first: (k: Kind) =>
    `Type ${k.dir === 'spell' ? WORDS.typed(k) : `the ${WORDS.typed(k)}`} first, then press New ${k.one}.`,
  more: (n: number) => `Show ${Math.min(n, PAGE)} more`,
  nowhere: 'In no area',
  page: (area: string) => `About ${area}`,
  there: 'Go there',
};
const names = new Map<string, string>(); // a NAMED kind's key, as typed
const PAGE = 20; // names shown at a time. mutate-skip: uncalibrated design value
const fold = (name: string) => `project ${name}`; // an open fold's key, kept over a reload
/** Opens the panel's Story group, for a beat found. */
export const toStory = () => void opened.add(fold('Story'));

/** New `kind`: its starter under a free key (or the typed one), then its sheet: a person's or item's, else its file's. */
export const made = (kind: string) =>
  NAMED.includes(kind) && !names.get(kind)?.trim() ? asked(kind) : making(kind);
/** Asks for the name `kind` needs first: the Project panel at its field, saying so (New pressed, or picked by its words). */
function asked(kind: string) {
  const [title, kinds] = GROUPS.find(([, all]) => all.some((k) => k.dir === kind))!;
  opened.add(fold(title));
  seek('');
  known.open('contents');
  tell(WORDS.first(kinds.find((k) => k.dir === kind)!));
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
    else if (key && own) known.open(`def:${own}`);
  });

const shown = new Map<string, number>(); // how many names of a long list are shown, once more were asked for
/** `all`, a page at a time. */
function paged(id: string, all: Thing[], line: (t: Thing) => ReactNode) {
  const n = shown.get(id) ?? PAGE;
  const more = () => (shown.set(id, n + PAGE), known.redraw());
  return [
    ...all.slice(0, n).map(line),
    all.length > n ? (
      <View key={`more ${id}`} style={row}>
        {rare(WORDS.more(all.length - n), more, `more ${id}`)}
      </View>
    ) : null,
  ];
}
const DIM = { ...type.label, color: ink('dim') };
/** A thing by its name, with where it is; a room, with the way there. */
const thing = (t: Thing) => (
  <View key={t.ref} style={row}>
    {act(t.name, () => visit(t.page, t.ref), undefined, t.ref)}
    {t.kind.node === 'room' ? there(t) : note(t.where)}
  </View>
);
const there = (t: Thing) =>
  // beside its own name the words need not say it again; a screen reader still hears which
  cloneElement(
    rare(WORDS.there, () => goTo(t.key), `go ${t.key}`),
    {
      accessibilityLabel: `${WORDS.there}: ${t.name}`,
    } as object,
  );
/** A fold, `name` with how many it holds. */
const folded = (name: string, n: number | undefined, id: string, body: () => ReactNode[]) => {
  const open = opened.has(fold(id));
  return [
    <View key={id} style={row}>
      {act(
        n === undefined ? name : WORDS.held(name, n),
        () => toggle(fold(id)),
        open,
        `fold ${id}`,
      )}
    </View>,
    open ? (
      <View key={`${id} body`} style={INSIDE}>
        {body()}
      </View>
    ) : null,
  ];
};
const INSIDE = { paddingLeft: space.lg, paddingBottom: space.md }; // mutate-skip: layout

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
/** The rooms, by area once there is more than one place to look: each area's fold leads to its page too. */
function rooms(all: Thing[]) {
  const areas = [...new Set(all.map((t) => t.area))].sort((a, b) =>
    (a ?? '~').localeCompare(b ?? '~'),
  );
  if (areas.length < 2) return paged('rooms', all, thing);
  return areas.flatMap((area) => {
    const [name, its] = [area ? areaName(area) : WORDS.nowhere, all.filter((t) => t.area === area)];
    const about = area && (
      <View key="about" style={row}>
        {rare(WORDS.page(name), () => known.open(`area:${area}`))}
      </View>
    );
    return folded(name, its.length, `area ${area ?? ''}`, () => [
      about,
      ...paged(`area ${area}`, its, thing),
    ]);
  });
}
/** `kind`'s things under its name, where its group holds more than one kind; then its New. */
function kindRows(k: Kind, its: Thing[], alone: boolean) {
  if (!its.length) return [];
  return [
    alone ? null : (
      <Text key={`kind ${k.dir}`} accessibilityRole="header" style={{ ...DIM, ...HEAD }}>
        {k.many[0]!.toUpperCase() + k.many.slice(1)}
      </Text>
    ),
    ...(k.dir === 'rooms' ? rooms(its) : paged(k.dir, its, thing)),
    makes(k) ? (
      <View key={`make ${k.dir}`} style={row}>
        {maker(k)}
      </View>
    ) : null,
  ];
}
const HEAD = { paddingHorizontal: space.md, paddingTop: space.md } as const;
/** What stands in a group before its things. */
const FIRST: Record<string, () => ReactNode[]> = {
  Story: storyRows,
  World: () => worldRows(load),
};
/** A group: its kinds that have things, then a New for each that has none. */
function group(title: string, kinds: Kind[]) {
  // an area is its rooms' fold, and Story's one file is what its rows write
  const own = things().filter((t) => kinds.includes(t.kind) && t.kind.dir !== 'areas');
  const of = (k: Kind) => own.filter((t) => t.kind === k);
  const none = kinds.filter((k) => makes(k) && !of(k).length && k.dir !== 'outline');
  return folded(title, FIRST[title] ? undefined : own.length, title, () => [
    ...(FIRST[title]?.() ?? []),
    ...kinds.flatMap((k) => kindRows(k, of(k), kinds.length === 1)),
    none.length ? (
      <View key="none" style={row}>
        {none.flatMap(maker)}
      </View>
    ) : null,
  ]);
}
/** Before a search: what was opened last, the groups, and the changes to undo. */
function browse() {
  const last = lately();
  return [
    ...(last.length
      ? [
          <Text key="lately" accessibilityRole="header" style={{ ...DIM, ...HEAD }}>
            {WORDS.lately}
          </Text>,
          ...last.map(thing),
          <View key="end" style={{ height: space.lg }} />, // mutate-skip: layout
        ]
      : []),
    ...GROUPS.flatMap(([title, kinds]) => group(title, kinds)),
    ...folded(WORDS.recent, undefined, WORDS.recent, recentRows),
  ];
}
sheets.contents = {
  title: () => WORDS.contents,
  body: () => [refusal(), ...searchRows(commandListed, pick), ...(sought() ? [] : browse())],
};
export { WORDS as CONTENTS };
