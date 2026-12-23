// The notebook (design §7, slice 2.2; tabs, slice 5.4b): Contents lists every kind New makes (kernel/ts/play/new.json),
// each with its New, then its files; a person or item made, or a file, opens its sheet. Story is story.tsx's,
// World worldtab.tsx's (slice 6.1a), Recent recent.tsx's (slice 6.3b); Checks is the strip's (audit F2.5).
// Contents opens with Find (find.tsx).
import { cloneElement } from 'react';
import { Text, TextInput, View } from 'react-native';
import NEW from '../../../../kernel/ts/play/new.json' with { type: 'json' };
import { create, NAMED, nodeOf } from '../../../../kernel/ts/play/mapedit.ts';
import { space, type } from '../../book/tokens.ts';
import { unwritten } from '../prose_rules.ts';
import { ink } from './build.ts';
import { RULED } from './fieldstyle.ts';
import { opened, toggle } from './formwrite.ts';
import { fileName } from './refs.ts';
import { known } from './room.tsx';
import { inRow, io, refusal, row, run } from './roomedit.tsx';
import { act, rare, sheets, tabbed } from './sheet.tsx';
import { load } from './generic.tsx';
import { goTo, storyRows } from './story.tsx';
import { WORDS as WORLD, worldRows } from './worldtab.tsx';
import { WORDS as TOOLS, toolRows } from './tools.tsx';
import { findRows } from './find.tsx';
import { WORDS as RECENT, recentRows } from './recent.tsx';

const WORDS = {
  contents: 'Project',
  tabs: ['Contents', 'Story', WORLD.tab, RECENT.tab, TOOLS.tab],
  new: (kind: string) => `New ${kind}`,
  more: (n: number) => `More kinds (${n})`,
  fewer: 'Fewer kinds',
  all: (n: number, kind: string) => `All ${n} ${kind}`, // a long list, shut until pressed
  // placeholder: the owner writes these words
  go: (room: string) => `Go to ${room}`,
  there: 'Go there',
};
const TAB = 'loka-build-tab'; // the open tab survives a reload, as the stack does
let tab = WORDS.tabs.find((t) => t === globalThis.localStorage?.getItem(TAB)) ?? WORDS.tabs[0];
/** The palette's beat row: Contents opens on its Story tab. */
export const toStory = () => void (tab = WORDS.tabs[1]);
/** Add's More…: Contents opens on its own tab, where every kind's New is. */
export const toContents = () => void (tab = WORDS.tabs[0]);
const names = new Map<string, string>(); // a NAMED kind's key, as typed
/** `kind`'s JSON source files the last /story named (a `.scene` has no schema sheet): `<kind>.json`,
 * `<kind>/<key>.json` or `areas/<area>/<kind>/<key>.json` (guard.ts `placed`); a cutscene's dir is
 * `scenes` (guard.ts newRefused's map). */
const filesOf = (kind: string, dir = kind === 'cutscene' ? 'scenes' : kind) =>
  [...new Set(Object.values(known.files))]
    .filter((f) => f.endsWith('.json') && (f.split('/').at(-2) ?? f.split('.')[0]) === dir)
    .sort();

/** New `kind`: its starter under a free key (or the typed one), then its sheet: a person's or item's, else its file's. */
export const made = (kind: string) =>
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
    if (key && (kind === 'npcs' || kind === 'items')) known.open(`${nodeOf(kind)}:${key}`);
    else if (key && own) known.open(`def:${own}`);
  });

sheets.contents = {
  title: () => WORDS.contents,
  body: () => [
    <View key="tabs" style={row}>
      {WORDS.tabs.map((t) =>
        tabbed(
          t,
          () => ((tab = t), globalThis.localStorage?.setItem(TAB, t), known.redraw()),
          undefined,
          tab === t,
        ),
      )}
    </View>,
    ...(tab === WORDS.tabs[1]
      ? storyRows()
      : tab === WORLD.tab
        ? worldRows(load)
        : tab === TOOLS.tab
          ? toolRows()
          : tab === RECENT.tab
            ? recentRows()
            : [...findRows(), ...kinds()]),
  ],
};
/** Contents' groups (audit F11.4, loka-hcnlh.137): every New kind in one, by what the author is making. */
const GROUPS: [string, string[]][] = [
  ['Places', ['rooms', 'areas', 'layout', 'barriers', 'structures', 'transports']],
  ['People and things', ['npcs', 'items', 'populations', 'liquids']],
  ['Talk', ['dialogues', 'topics', 'emotes', 'cutscene', 'text']],
  [
    'Rules',
    [
      'actions',
      'reactions',
      'quests',
      'skills',
      'statuses',
      'bleeds',
      'behaviours',
      'services',
      'replenish',
    ],
  ],
  ['World settings', ['attributes', 'facts', 'resources', 'outline']],
];
let more = false; // More kinds open
/** Each group with the kinds this world has files of; every kind without one under `More kinds`, folded. */
const kinds = () => {
  const order = [...GROUPS.flatMap(([, ks]) => ks), ...NEW].filter(
    (k, i, a) => NEW.includes(k) && a.indexOf(k) === i,
  );
  const empty = order.filter((k) => !filesOf(k).length);
  const head = {
    ...type.label,
    color: ink('dim'),
    paddingHorizontal: space.md,
    paddingTop: space.xl,
  };
  return [
    refusal(),
    ...GROUPS.flatMap(([title, ks]) => {
      const here = ks.filter((k) => NEW.includes(k) && filesOf(k).length);
      return here.length
        ? [
            <Text key={`group ${title}`} accessibilityRole="header" style={head}>
              {title}
            </Text>,
            ...here.flatMap(kindRows),
          ]
        : [];
    }),
    empty.length ? (
      <View key="more" style={row}>
        {act(more ? WORDS.fewer : WORDS.more(empty.length), () => ((more = !more), known.redraw()))}
      </View>
    ) : null,
    ...(more ? empty.flatMap(kindRows) : []),
  ];
};
const SHORT = 8; // a list no longer than this is always open. mutate-skip: uncalibrated design value
const long = (kind: string) => `long ${kind}`; // a longer one's key while open, kept over a reload
const roomsIn = (file: string) => known.rooms.filter((r) => r.file === file); // play from here
const name = (file: string) => fileName(file, known.files, known.story, known.rooms);
/** `kind`'s files, unless there are many and it is shut: a place on a row of its own, with the way there; anything
 * else beside its like. */
const listed = (kind: string, its = filesOf(kind)) =>
  its.length > SHORT && !opened.has(long(kind))
    ? []
    : its.some((f) => roomsIn(f).length)
      ? its.map((f) => [f])
      : [its];
const kindRows = (kind: string) => [
  <View key={kind} style={row}>
    {NAMED.includes(kind) ? (
      <TextInput
        accessibilityLabel={kind}
        placeholder={kind}
        defaultValue={names.get(kind)}
        onChangeText={(v) => void names.set(kind, v)}
        style={{ ...inRow, flex: 1, ...RULED }} // mutate-skip: layout; ruled as the Room sheet's Move field
      />
    ) : null}
    {act(WORDS.new(kind), () => void made(kind))}
    {filesOf(kind).length > SHORT &&
      act(
        WORDS.all(filesOf(kind).length, kind),
        () => toggle(long(kind)),
        opened.has(long(kind)),
        `all ${kind}`,
      )}
  </View>,
  ...listed(kind).map((files) => (
    <View key={`${kind}/ ${files[0]}`} style={row}>
      {files.flatMap((f) => [
        act(name(f), () => known.open(`def:${f}`), undefined, f),
        ...roomsIn(f).map((r, _, all) => {
          const to = unwritten(r.title) ? r.key : r.title;
          // beside its own name the words need not say it again; a screen reader still hears which
          return all.length > 1
            ? rare(WORDS.go(to), () => goTo(r.key), `go ${r.key}`)
            : cloneElement(
                rare(WORDS.there, () => goTo(r.key), `go ${r.key}`),
                {
                  accessibilityLabel: `${WORDS.there}: ${to}`,
                } as object,
              );
        }),
      ])}
    </View>
  )),
];
export { WORDS as CONTENTS };
