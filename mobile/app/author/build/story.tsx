// The Story page (loka-mgcff.10; the mock-up, docs/design/build-quiet.html): each part's beats as a path read downwards, what
// a beat holds by name and how far its words are. A part and a beat have one pencil each, whose trays are storytray.tsx's;
// what a thing is followed by (Trace, Consequences, Knowledge, Pacing) is follow.tsx's.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import * as L from '../../../../kernel/ts/play/storylist.ts';
import { buildType, space, type } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { unread } from './contents.tsx'; // a cycle: read at render time only
import './facts.tsx'; // the Facts page
import './follow.tsx'; // Trace, Consequences, Knowledge and Pacing
import { drafts, opened, over, toggle } from './formwrite.ts';
import { heading } from './homes.tsx';
import { known } from './known.ts';
import { nameList } from './namelist.tsx';
import { note } from './note.tsx';
import * as quiet from './quiet.tsx';
import { PROSE } from './sentence.tsx';
import { ed, refusal, run } from './roomedit.tsx';
import { act, rare, sheets } from './sheet.tsx';
import {
  ACTS,
  beatTray,
  next,
  nodeActs,
  partTray,
  STORY as WORDS,
  title,
  toWrite,
  unreached,
} from './storytray.tsx';
import { asName, plain } from './things.ts';
import { openTray } from './tray.ts';
export { goTo, sheetOf, STORY, storySheet } from './storytray.tsx';

let picked: string | undefined; // the thing not in the story whose actions show
const INSET = { paddingHorizontal: space.md } as const; // mutate-skip: layout
const HEAD = { ...buildType.heading, color: ink('dim'), lineHeight: type.body.lineHeight } as const; // mutate-skip: layout
/** The tray, its rows in from its edges as a form's are. */
const inTray = (rows: ReactNode) => quiet.picker(<View style={INSET}>{rows}</View>);
const trayOf = (id: string) => `tray story ${id}`;
/** A line whose pencil opens `tray` under it. */
function line(id: string, label: string, said: ReactNode, tray: () => ReactNode) {
  const open = opened.has(trayOf(id));
  const turn = () => openTray(open ? undefined : trayOf(id));
  return quiet.line(label, open, turn, [said, open && inTray(tray())]);
}
/** How far a beat is, in words: what is wrong or gone, then what is unwritten, else that it is written. */
function state(b: L.Beat, s: L.Story) {
  const sum = (of: (ref: string) => number) => b.nodes.reduce((n, ref) => n + of(ref), 0);
  const wrong = sum((ref) => s.diagnostics[ref]?.length ?? 0);
  const lines = sum((ref) => toWrite(ref, s));
  const all = [
    b.missing?.length && WORDS.gone(b.missing),
    wrong && WORDS.refused(wrong),
    lines && WORDS.unwritten(lines),
    b.nodes.length && b.nodes.every((ref) => unreached(ref, s)) && WORDS.unreached,
  ].filter(Boolean);
  return all.join(' · ') || (b.nodes.length ? WORDS.written : WORDS.empty);
}
/** A beat's stop on its part's path: the things it holds by name, then how far it is. */
const beat = (b: L.Beat, s: L.Story): quiet.Stop => {
  const holds = b.nodes.flatMap((ref, i) => (i ? [' · ', asName(ref)] : [asName(ref)]));
  const said = [
    holds.length ? <View key="holds">{quiet.sentence(holds, false)}</View> : null,
    <View key="state">{quiet.sentence([state(b, s)], false)}</View>,
  ];
  return {
    key: `beat ${b.n}`,
    head: b.title ?? WORDS.beat(b.n),
    children: line(`beat:${b.n}`, WORDS.editBeat(b.n), said, () => beatTray(b, s)),
  };
};
function part(name: string | null, i: number, s: L.Story) {
  const beats = L.outlineOf(s)!.beats.filter((b) => b.part === i);
  // level with its pencil, which stands on the line's first row (quiet.tsx)
  const head = (
    <Text key="head" accessibilityRole="header" style={HEAD}>
      {WORDS.part(i + 1, name)}
    </Text>
  );
  return (
    <View key={`part ${i}`} style={{ paddingTop: space.lg }}>
      {line(`part:${i}`, WORDS.editPart(i + 1), head, () => partTray(i, s))}
      {beats.length ? (
        <View style={INSET}>{quiet.path(beats.map((b) => beat(b, s)))}</View>
      ) : (
        <View style={INSET}>{note(WORDS.noBeat)}</View>
      )}
    </View>
  );
}

const addPart = (s: L.Story) =>
  s.outline ? ed.addPart() : ed.call('new', { kind: 'outline', name: 'outline' });

/** A typed title is kept until the story shows it, not until its write: typed on or pressed again meanwhile,
 * it still counts. Every row's, as a reload forgets which was picked. */
function settled(o: ReturnType<typeof L.outlineOf>) {
  const shown = (id: string, now: string) =>
    drafts.get(id) === now && (drafts.delete(id), over.delete(id));
  o?.parts.forEach((name, i) => shown(title(`part:${i}`), name ?? ''));
  o?.beats.forEach((b) => shown(title(`beat:${b.n}`), b.title ?? ''));
}

/** The things no beat holds: each a press that shows what may be done with it. */
function loose(s: L.Story) {
  const held = new Set(L.outlineOf(s)?.beats.flatMap((b) => b.nodes));
  const refs = s.graph.nodes.filter((n) => L.KINDS.includes(n.kind) && !held.has(n.ref));
  const pick = (ref: string) => {
    picked = picked === ref ? undefined : ref;
    known.redraw();
  };
  const names = refs.map(({ ref }): quiet.Value => {
    const press = () => pick(ref);
    return { text: plain(ref), key: ref, open: picked === ref, press, leads: press };
  });
  return refs.length
    ? [
        heading(WORDS.loose(refs.length)),
        nameList('story loose', names),
        picked && !held.has(picked) ? inTray(nodeActs(picked)) : null,
      ]
    : [];
}
/** The seeds nothing pays off, and what is paid off with no seed. */
function seeds(s: L.Story) {
  const { unpaid = [], unseeded = [], beats = [] } = L.outlineOf(s) ?? {};
  const at = (n: number) => beats.find((b) => b.n === n)?.title ?? WORDS.beat(n);
  const said = [
    ...unpaid.map((u) => WORDS.unpaid(u.seed, at(u.n))),
    ...unseeded.map((u) => WORDS.unseeded(u.pays, at(u.n))),
  ];
  return said.length
    ? [heading(WORDS.seeds), ...said.map((w) => <View key={w}>{quiet.sentence([w], false)}</View>)]
    : [];
}
/** The foot: a beat for the last part, a part, and all that is rare. Add a part starts the outline when there is none, and
 * is not offered over one the last /story refused. */
function foot(s: L.Story, refused: boolean) {
  const last = (L.outlineOf(s)?.parts.length ?? 0) - 1;
  const add = () => void run(() => ed.addBeat(last, next(s)));
  const rest = {
    open: opened.has('story rest'),
    turn: () => toggle('story rest'),
    body: () => [
      <View key="pacing" style={ACTS}>
        {act(WORDS.pacing, () => known.open('pacing:'))}
      </View>,
      ...seeds(s),
      ...loose(s),
    ],
  };
  return quiet.foot(undefined, rest, [
    last >= 0 && rare(WORDS.addBeat, add, 'beat'),
    !refused && rare(WORDS.addPart, () => void run(() => addPart(s)), 'part'),
  ]);
}
const empty = (words: string) => (
  <View key="none" style={{ ...INSET, paddingBottom: space.lg }}>
    <Text style={PROSE}>{words}</Text>
  </View>
);
function body(): ReactNode[] {
  const s = known.story;
  if (!s) return [refusal(), empty(unread() || WORDS.none)];
  const o = L.outlineOf(s);
  settled(o);
  const why = s.outline && 'refused' in s.outline ? s.outline.refused : undefined;
  return [
    refusal(),
    why ? <View key="why">{note(why)}</View> : null,
    why || o?.parts.length ? null : empty(WORDS.noPart),
    ...(o?.parts ?? []).map((name, i) => part(name, i, s)),
    foot(s, !!why),
  ];
}
sheets.story = { title: () => WORDS.title, body };
