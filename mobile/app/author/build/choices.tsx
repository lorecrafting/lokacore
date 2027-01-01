// A line's answers (slice 6; docs/system/book-ui.md, Build: a conversation), in the order the player reads them:
// what the answer says, the reply, `Only if` and `Then` as sentences, where it goes, and the rarer fields, waiting in
// `More…` until picked. Every write passes the sheet's gate (generic.tsx); a refused key, link or remove sends nothing.
import { Text, TextInput, View } from 'react-native';
import { minimal } from '../../../../kernel/ts/play/card.ts';
import { choiceMenu, refuseRemove } from '../../../../kernel/ts/play/choice.ts';
import type { Defs } from '../../../../kernel/ts/play/generic.ts';
import { refuseLink } from '../../../../kernel/ts/play/link.ts';
import { freeKey } from '../../../../kernel/ts/play/mapedit.ts';
import { choices as named, refuseKey } from '../../../../kernel/ts/play/world_card.ts';
import { buildType, size, space } from '../../book/tokens.ts';
import { arrive, ask as arriving } from './arrive.ts';
import { ink } from './build.ts';
import { beside, lineName, making, spot, toLine } from './conversation.tsx'; // a cycle: read at render time only
import { leastPart } from './cast.ts';
import { block, field as drawn, INPUT, LABEL } from './form.tsx';
import { drafts, drop, id, isSaved, keep, opened, sends, set, toggle, unsent } from './formwrite.ts'; // prettier-ignore
import type { At, Block, Obj } from './formwrite.ts';
import { patrols, pays, refKey, world } from './given.ts';
import { setNew } from './newstep.ts';
import { TALK } from './order.ts';
import { reveals } from './reveal.ts';
import { known } from './known.ts';
import { ordered, stem } from './refs.ts';
import { ed, row, tell } from './roomedit.tsx';
import { act, rare } from './sheet.tsx';
import { field } from './world.tsx';

export const WORDS = {
  add: 'Add answer',
  key: 'Ending', // a quest's conversation: an answer's key is the ending it settles the quest with
  answer: (n: number) => `Answer ${n}`,
  field: 'More…',
  remove: 'Remove answer',
  flow: 'Flow',
  goes: 'Goes to',
  failed: 'On a failed test, goes to',
  back: 'Back to the answers',
  end: 'The end',
  line: 'A new line',
  other: 'Another conversation…',
  show: 'Show that line',
  saved: 'Saved',
  turned: 'Turned on conversations for this world.',
};
/** The dialogue files whose Add dialogue turned conversations on (thing.tsx `talk`), said atop their
 * choices. ponytail: this session's only; a page reload forgets it, as it forgets Undo. */
export const turned = new Set<string>();
const CHOICE = 'DialogueChoice';
const LINKS = ['then', 'then_failed'] as const;
type Link = (typeof LINKS)[number];
export const ALWAYS = ['policy', 'steps']; // drawn while empty: `Always`, and no step yet
const FIRST = ['label', 'narration', ...ALWAYS];
const LINE = { ...buildType.note, color: ink('dim') };
type Path = (string | number)[];
/** What an answer is drawn with: its line's document, the world's capabilities (unread: no More…), its dialogue's ref. */
type Of = { doc: Obj; caps?: object; ref?: string };

/** The `choices` block of dialogue `doc`. */
export const choices =
  (doc: Obj, caps: object | undefined): Block =>
  (at, path, node, value) =>
    block(at, path, node, value, false, () => listed(at, path, value, { doc, caps }), <></>);

/** The answers as the player reads them: by `order`, then by key (selection.ts). */
export const inOrder = (all: Record<string, Obj>) =>
  Object.entries(all).sort(
    ([a, x], [b, y]) =>
      Number(x.order ?? Infinity) - Number(y.order ?? Infinity) || (a < b ? -1 : 1),
  );
function listed(at: At, path: Path, value: unknown, from: Of) {
  const all = (value ?? {}) as Record<string, Obj>;
  const ref = Object.keys(known.files).find((r) => known.files[r] === at.file); // the dialogue's node
  return [
    turned.has(at.file) ? (
      <Text key="turned" style={LINE}>
        {WORDS.turned}
      </Text>
    ) : null,
    ...inOrder(all).map(([k, c], i) => (
      <View key={k} style={ANSWER} ref={arrive(spot(at.file, k))}>
        {choice(at, [...path, k], i + 1, c, { ...from, ref })}
      </View>
    )),
    from.doc.quest === undefined ? adding(at, path, all) : keyed(at, path, all),
  ];
}
const ANSWER = {
  marginTop: space.lg,
  paddingTop: space.sm,
  borderTopWidth: size.rule,
  borderColor: ink('line'),
} as const; // mutate-skip: layout

/** Answer `k`, its least: come to, what is typed next its own. */
const least = (at: At, path: Path, k: string) => (
  arriving(spot(at.file, k)),
  setNew(at, [...path, k], minimal(at.defs[CHOICE]!, at.defs))
);
/** Add answer, under a key of its own: the author never needs one. */
export function adding(at: At, path: Path, all: Record<string, Obj>) {
  const free = () => {
    for (let n = 1; ; n++) if (!Object.hasOwn(all, `answer_${n}`)) return `answer_${n}`;
  };
  return (
    <View key="add" style={{ ...row, paddingHorizontal: 0, marginTop: space.lg }}>
      {act(WORDS.add, () => void least(at, path, free()), undefined, `add answer ${at.file}`)}
    </View>
  );
}
/** In a quest's conversation an answer's key names the ending: typed, then Add answer (refuseKey checks it). */
export function keyed(at: At, path: Path, all: Record<string, Obj>) {
  const typed = id(at, [...path, '+']);
  const text = unsent(typed, (k) => Object.hasOwn(all, k));
  const add = () => {
    const k = (drafts.get(typed) ?? '').trim();
    const why = k && refuseKey(k, all);
    if (why) return tell(why);
    drafts.delete(typed);
    if (!k) return;
    const s = { key: typed, v: k, was: '' };
    void sends(least(at, path, k), s)?.then((ok) => ok || keep(typed, k)); // not written: the typed key waits for another Add
  };
  return (
    <View key={typed} style={{ ...row, paddingHorizontal: 0 }}>
      <TextInput
        accessibilityLabel={WORDS.key}
        placeholder={WORDS.key}
        placeholderTextColor={ink('dim')}
        style={INPUT}
        defaultValue={text}
        onChangeText={(t) => drafts.set(typed, t)}
        onSubmitEditing={add}
      />
      {act(WORDS.add, add, undefined, `add answer ${at.file}`)}
    </View>
  );
}

/** Which of the parts answer `k` lacks it can take. */
export const offered = ({ doc, caps, ref }: Of, k: string, lacks: string[]) => {
  if (!caps) return [];
  const no = {
    sitting: entered(ref),
    exchange: (refKey(world().quests?.[refKey(doc.quest)!]?.exchange?.npc) ?? '') !== refKey(doc.npc), // prettier-ignore
    patrol: !patrols().length,
    lesson_payment: !pays(doc.npc).length,
  } as Record<string, boolean>;
  // the modules of a condition and of `once` are turned on with them (turns.ts), so both are there without
  const at = Object.keys(TALK); // in its order; `Only if` and `Then`, no words of it, first
  return choiceMenu(doc, k, lacks, { ...caps, policy: 1, fact: 1 }, known.hidden)
    .filter((f) => !no[f])
    .sort((a, b) => at.indexOf(a) - at.indexOf(b));
};

/** Answer `n` (`c`, at `path`): its words, its parts, More… of those it lacks, where it goes, and Remove. */
function choice(at: At, path: Path, n: number, c: Obj, from: Of) {
  const k = String(path.at(-1));
  const def = at.defs[CHOICE] as { properties: Obj; required: string[] };
  const has = (f: string) => Object.hasOwn(c, f) || reveals().includes(id(at, [...path, f]));
  const all = Object.keys(def.properties).filter((f) => !LINKS.includes(f as Link));
  const takes = offered(
    from,
    k,
    all.filter((f) => !has(f)),
  );
  const shown = (f: string) => has(f) || (ALWAYS.includes(f) && takes.includes(f));
  const none = (v: unknown) => Array.isArray(v) && !v.length; // an empty Then has nothing to remove
  const part = (f: string) =>
    block(
      at,
      [...path, f],
      def.properties[f] as Obj,
      c[f],
      has(f) && !def.required.includes(f) && !none(c[f]),
    );
  const label = [...path, 'label'];
  return [
    <Text key="n" style={LABEL}>
      {isSaved(id(at, label)) ? `${WORDS.answer(n)} · ${WORDS.saved}` : WORDS.answer(n)}
    </Text>,
    <View key="label">{drawn(at, label, def.properties.label as Obj, c.label)}</View>,
    <View key="parts" style={{ marginLeft: -space.md /* mutate-skip: layout; a block is inset */ }}>
      {FIRST.slice(1).filter(shown).map(part)}
    </View>,
    ...LINKS.filter((f) => f === 'then' || c.check !== undefined || c[f] !== undefined).map((f) =>
      goes(at, [...path, f], c, f, from),
    ),
    <View key="rare" style={{ marginLeft: -space.md /* mutate-skip: layout */ }}>
      {all.filter((f) => !FIRST.includes(f) && has(f)).map(part)}
    </View>,
    acts(at, path, c, from, takes),
  ];
}

/** Gives answer `c` part `f`, its least. */
export const give = (at: At, doc: Obj, path: Path, c: Obj, f: string) =>
  setNew(
    at,
    [...path, f],
    leastPart(doc, `${stem(at.file)}/${path.at(-1)}`, c, f, at.defs as Defs),
  );
/** More… (the parts the compiler takes here), Remove (choice.ts `refuseRemove` checks it) and Flow. */
export function acts(at: At, path: Path, c: Obj, { doc, ref }: Of, takes: string[]) {
  const more = takes.filter((f) => !ALWAYS.includes(f));
  const [key, k] = [id(at, path), String(path.at(-1))];
  const menu = id(at, [...path, '+']);
  const remove = () => {
    const why = refuseRemove(doc, k);
    return why ? tell(why) : drop(at, path, c);
  };
  const pick = (f: string) => (opened.delete(menu), void give(at, doc, path, c, f));
  return [
    <View key="acts" style={{ ...row, paddingHorizontal: 0 }}>
      {more.length ? act(WORDS.field, () => toggle(menu), opened.has(menu), `more ${menu}`) : null}
      {ref ? act(WORDS.flow, () => known.open(`flow:${ref}`), undefined, `flow ${key}`) : null}
      {rare(WORDS.remove, remove, `remove choice ${key}`)}
    </View>,
    opened.has(menu) ? (
      <View key="more" style={{ ...row, paddingHorizontal: 0 }}>
        {more.map((f) => act(TALK[f] ?? f, () => pick(f), undefined, `add ${f} ${menu}`))}
      </View>
    ) : null,
  ];
}

/** Where the answer goes: this conversation's other lines, a new one, back to the answers or the end; any other
 * conversation is searched for. What the compiler refuses says why (link.ts `refuseLink`). */
export function goes(at: At, path: Path, c: Obj, f: Link, { doc, ref }: Of) {
  const [key, to, k] = [id(at, path), c[f] as string | undefined, String(path.at(-2))];
  const ends = f === 'then_failed' || closes(doc, c, ref); // what no link means here
  const keys = named('dialogue', known.nodes);
  const refused = (t: string, all = keys) => refuseLink(f, t, c, doc, all, known.unlinkable);
  const send = (t: string, busy = '') => {
    const why = refused(t);
    return why ? void tell(why) : set(at, path, t, busy);
  };
  const keyOf = (r: string) => r.slice(r.lastIndexOf('/') + 1);
  const refTo = to && known.nodes.find((n) => n.kind === 'dialogue' && keyOf(n.ref) === to)?.ref;
  const lines = (ref ? beside(ref) : []).map((l) => l.ref).filter((r) => r !== ref || r === refTo);
  if (refTo && !lines.includes(refTo)) lines.push(refTo); // another conversation's: named here too
  const none = to === undefined ? undefined : () => drop(at, path, to);
  const search = `other ${key}`;
  return (
    <View key={key} style={{ marginTop: space.lg /* mutate-skip: layout */ }}>
      <Text style={LABEL}>{f === 'then' ? WORDS.goes : WORDS.failed}</Text>
      <View style={{ ...row, paddingHorizontal: 0 }}>
        {lines.map((r) =>
          act(lineName(r), () => send(keyOf(r)), undefined, `goes ${r}`, r === refTo),
        )}
        {act(WORDS.line, () => fresh(at, k, f, ref, refused), undefined, `new ${key}`)}
        {ends ? null : act(WORDS.back, () => none?.(), undefined, `back ${key}`, !to)}
        {act(
          WORDS.end,
          () => (ends ? none?.() : send('end')),
          undefined,
          `end ${key}`,
          to === 'end' || (!to && ends),
        )}
        {act(WORDS.other, () => toggle(search), opened.has(search), search)}
      </View>
      {refTo ? act(WORDS.show, () => toLine(refTo), undefined, `show ${key}`) : null}
      {opened.has(search) ? others(key, to, keys, send) : null}
    </View>
  );
}
/** Any other conversation, by its name or key. */
const others = (
  key: string,
  to: string | undefined,
  keys: string[],
  send: (t: string, busy: string) => Promise<boolean> | undefined,
) => {
  const linkable = keys.filter((t) => !Object.hasOwn(known.unlinkable, t));
  const { nodes, story, rooms } = known;
  const pick = ordered('dialogue', linkable, nodes, story, rooms, known.here());
  return field(key, WORDS.other, to ?? '', { kind: 'dialogue', ...pick }, send);
};
/** A new line after answer `k`, left open: one gesture (talkedit.ts `line`). */
function fresh(at: At, k: string, f: Link, ref: string | undefined, refused: Refuse) {
  const name = freeKey('dialogue', 'dialogue', known.nodes, []);
  const why = refused(name, [name]);
  if (why) return tell(why);
  void making(ref ?? '', name, () => ed.line({ file: at.file, choice: k, link: f }, name));
}
type Refuse = (t: string, all?: string[]) => string | undefined;

/** Whether a line or an answer leads to the conversation `ref`. */
const entered = (ref: string | undefined) =>
  !!known.story?.graph.edges.some((e) => e.to === ref && /\.then(_failed)?$/.test(e.path));

/** Whether a choice with no `then` ends the talk (behavior.ts `hub`; mechanics.md:504-507), as far
 * as the source tells: the dialogue does not reopen (selection.ts `reopens`), the choice is a check
 * or a patrol, or a `then` names this dialogue. At play a story point reached or nothing left to show
 * also ends it. */
export function closes(doc: Obj, c: Obj, ref: string | undefined) {
  // selection.ts `reopens` also counts a lone choice's link; that choice shows no then caption, or a check
  const reopens = !doc.quest && !doc.riddle && Object.keys(doc.choices ?? {}).length > 1;
  return !reopens || c.check !== undefined || c.patrol !== undefined || entered(ref);
}
