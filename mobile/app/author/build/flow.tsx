// The Flow focus walk on the phone (design §7 5.5, slice 5.5b): a node centred, what leads to it above,
// what it unlocks below (kernel/ts/play/flowwalk.ts `walk`); a tap re-centres, Back steps back along
// the walk's trail, kept in the sheet id (`flow:<ref> <ref> …`) so the stack does not grow.
import { Text, type TextStyle, useWindowDimensions, View } from 'react-native';
import { FILTERS } from '../../../../kernel/ts/play/flow.ts';
import { walk } from '../../../../kernel/ts/play/flowwalk.ts';
import { buildType, size, space } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { answerWords } from './conversation.tsx';
import { known } from './known.ts';
import { inRow, refusal, row } from './roomedit.tsx';
import { WIDE } from './pane.tsx';
import { act, sheets, stack } from './sheet.tsx';
import { goTo } from './story.tsx';
import { kindOf, leads, plain } from './things.ts';

const WORDS = {
  of: (name: string) => `Flow of ${name}`,
  filters: 'Filters…',
  above: 'Leads here',
  below: 'Unlocks',
  setters: 'Set by',
  readers: 'Read by',
  far: '2 steps away',
  sheet: 'Edit',
  go: (room: string) => `Go to ${room}`,
  nothing: 'Nothing here.',
  choices: 'Answers',
  rest: (n: number, more: boolean) => `${n} ${more ? 'more ' : ''}with nothing after`,
  // flow.ts's FILTERS: a kind is hidden, the last two keep only their own
  filter: {
    story: 'Hide story points',
    quest: 'Hide quests',
    dialogue: 'Hide conversations and cutscenes',
    reaction: 'Hide rules and actions',
    fact: 'Hide facts and topics',
    condition: 'Hide conditions',
    'needs words': 'Only what needs words',
    'potential problems': 'Only potential problems',
  } as Record<string, string>,
};
let filters: string[] = []; // the Flow filters on (a lane's nodes hidden; flow.ts `shownOf`)
let folded = true; // the Filters… fold

const line = (words: string, key: string, color = ink('fg'), look: TextStyle = inRow) => (
  <View key={key} style={row}>
    <Text style={{ ...look, color }}>{words}</Text>
  </View>
);
const heading = { ...buildType.heading, color: ink('dim') }; // a band's heading: the field caption
// mutate-skip: layout; the centre stands between two rules across the sheet
const ruled = {
  borderTopWidth: size.rule,
  borderBottomWidth: size.rule,
  borderColor: ink('line'),
  paddingVertical: space.sm,
  rowGap: space.sm,
} as const;

/** The centre's people, items and rooms (not nodes: walk() leaves them out); a room is Go there. */
function around(ref: string) {
  const rooms = new Map(known.rooms.map((r) => [r.ref, r]));
  const things = new Map(known.nodes.map((n) => [n.ref, n.kind]));
  const others = new Set(
    known.story?.graph.edges.flatMap((e) =>
      e.from === ref ? [e.to] : e.to === ref ? [e.from] : [],
    ),
  );
  return [...others].flatMap((o) => {
    const room = rooms.get(o);
    if (room) return [act(WORDS.go(plain(o)), () => goTo(room.key), undefined, `go ${o}`)];
    const open = ['npc', 'item'].includes(things.get(o)!) && leads(o);
    return open ? [act(plain(o), open, undefined, `thing ${o}`)] : [];
  });
}
/** What kind of thing `ref` is, beside its name. */
const kind = (ref: string) => (
  <Text key="kind" style={{ ...inRow, color: ink('dim') }}>
    {kindOf(ref)}
  </Text>
);
/** A drawn node: its name re-centres the walk on it; Edit opens its page. */
const node = (trail: string[], ref: string) => {
  const open = leads(ref);
  return (
    <View key={ref} style={row}>
      {act(
        plain(ref),
        () => stack.swap(`flow:${trailTo(trail, ref).join(' ')}`),
        undefined,
        `at ${ref}`,
      )}
      {kind(ref)}
      {open ? act(WORDS.sheet, open, undefined, `sheet ${ref}`) : null}
    </View>
  );
};
/** The trail on to `ref`; back to a ref already on it, cut there (no loop to step back through). */
const trailTo = (trail: string[], ref: string) =>
  trail.includes(ref) ? trail.slice(0, trail.indexOf(ref) + 1) : [...trail, ref];
const band = (title: string, trail: string[], refs: string[], key = title) =>
  refs.length ? [line(title, key, ink('dim'), heading), ...refs.map((r) => node(trail, r))] : [];

const toggle = (f: string) =>
  act(
    WORDS.filter[f] ?? f,
    () => (
      (filters = filters.includes(f) ? filters.filter((x) => x !== f) : [...filters, f]),
      known.redraw()
    ),
    undefined,
    `filter ${f}`,
    filters.includes(f),
  );
/** The Filters… fold: shut, each filter on (one press turns it off); open, every filter as a toggle. */
const toggles = () => (
  <View key="filters" style={row}>
    {act(WORDS.filters, () => ((folded = !folded), known.redraw()), !folded, 'filters')}
    {(folded ? filters : FILTERS).map(toggle)}
  </View>
);
// a choice's link edge (storyknow.ts `choiceOf`): `.choices.<c>.then`, `.choices["c"].then_failed`
const LINK = /^\.choices(?:\.([^.[]+)|\["([^"]+)"\])\.then(?:_failed)?$/;
/** A dialogue's choices that lead on, each its words and the node it opens (a tap re-centres there);
 * the choices with no then draw no edge, so are only counted. */
function choices(trail: string[], ref: string) {
  const links = known.story!.graph.edges.flatMap((e) => {
    const m = e.from === ref ? LINK.exec(e.path) : null;
    return m ? [{ c: m[1] ?? m[2]!, to: e.to, at: e.path }] : [];
  });
  const rest = (known.story!.choices[ref] ?? 0) - new Set(links.map((l) => l.c)).size;
  return links.length || rest > 0
    ? [
        line(WORDS.choices, 'choices', ink('dim'), heading),
        ...links.map((l) => (
          <View key={`choice ${l.at}`} style={row}>
            <Text style={{ ...inRow, color: ink('dim') }}>{answerWords(ref, l.c)}</Text>
            {node(trail, l.to)}
          </View>
        )),
        rest > 0 ? line(WORDS.rest(rest, links.length > 0), 'rest', ink('dim')) : null,
      ]
    : [];
}
/** The centred node: its Sheet, people, items and rooms, and a dialogue's choices. */
const centre = (trail: string[], ref: string) => {
  const open = leads(ref);
  return (
    <View key="centre" style={ruled}>
      {line(plain(ref), 'centre', ink('fg'), buildType.strip)}
      <View style={row}>
        {kind(ref)}
        {open ? act(WORDS.sheet, open, undefined, 'sheet') : null}
        {around(ref)}
      </View>
      {choices(trail, ref)}
    </View>
  );
};

function Walk({ arg }: { arg: string }) {
  const wide = useWindowDimensions().width >= WIDE;
  const s = known.story;
  const trail = arg.split(' ');
  const ref = trail.at(-1)!;
  if (!s) return line(WORDS.nothing, 'none');
  const w = walk(s, ref, filters);
  const fact = kindOf(ref) === 'fact';
  const near = new Set([ref, ...w.above, ...w.below]);
  // the second hop by direction, through shown nodes only: what leads to the nodes above, and so on
  const far = (side: 'above' | 'below') =>
    wide
      ? [...new Set(w[side].flatMap((r) => walk(s, r, filters)[side]))].filter((r) => !near.has(r))
      : [];
  return (
    <View style={{ rowGap: size.rule }}>
      {trail.length > 1 ? line(trail.map(plain).join(' › '), 'trail', ink('dim')) : null}
      {toggles()}
      {band(WORDS.far, trail, far('above'), 'far above')}
      {band(fact ? WORDS.setters : WORDS.above, trail, w.above)}
      {centre(trail, ref)}
      {band(fact ? WORDS.readers : WORDS.below, trail, w.below)}
      {band(WORDS.far, trail, far('below'), 'far below')}
    </View>
  );
}

sheets.flow = {
  title: (arg) => WORDS.of(plain(arg.split(' ').at(-1)!)),
  body: (arg) => [refusal(), <Walk key="walk" arg={arg} />],
  back: (arg) => (arg.includes(' ') ? `flow:${arg.slice(0, arg.lastIndexOf(' '))}` : undefined),
};
