// The Dialogue sheet's choices block (slice 5.1a, the panel's Choices and Links cards): every choice
// drawn open under its label (builder UX audit F7.2); Add choice a typed key's least choice; each choice's own fields, an Add… of those
// the compiler takes (choice.ts `choiceMenu`), its links and a linked nested set read-only. Every
// write passes the sheet's gate (generic.tsx); a refused key, link or remove sends nothing.
// Labels are placeholders.
import { Text, TextInput, View } from 'react-native';
import { added, minimal } from '../../../../kernel/ts/play/card.ts';
import { choiceMenu, nested, refuseRemove, RENAME } from '../../../../kernel/ts/play/choice.ts';
import type { Defs } from '../../../../kernel/ts/play/generic.ts';
import { refuseLink } from '../../../../kernel/ts/play/link.ts';
import { choices as named, refuseKey } from '../../../../kernel/ts/play/world_card.ts';
import { space, type } from '../../book/tokens.ts';
import { unwritten } from '../prose_rules.ts';
import { ink } from './build.ts';
import { BLANK } from './fieldstyle.ts';
import { block, INPUT, LABEL } from './form.tsx';
import {
  drafts,
  keep,
  drop,
  id,
  opened,
  set,
  toggle,
  type At,
  type Block,
  type Obj,
  BUSY,
} from './formwrite.ts';
import { reveals } from './reveal.ts';
import { known } from './room.tsx';
import { ordered } from './refs.ts';
import { row, tell } from './roomedit.tsx';
import { act, greyed } from './sheet.tsx';
import { field } from './world.tsx';

export const WORDS = {
  add: 'Add choice',
  key: 'Choice key',
  rename: 'Rename',
  field: 'Add…',
  remove: 'Remove choice',
  clear: 'Clear',
  none: 'none',
  open: (k: string) => `Open ${k}`,
  flow: 'Flow',
  turned: 'Turned on conversations for this world.',
  unwritten: 'unwritten choice',
  ends: 'Ends the conversation',
  back: 'Back to these choices',
};
/** The dialogue files whose Add dialogue turned conversations on (thing.tsx `talk`), said atop their
 * choices. ponytail: this session's only; a page reload forgets it, as it forgets Undo. */
export const turned = new Set<string>();
const CHOICE = 'DialogueChoice';
const LINKS = ['then', 'then_failed'];
const ASKED = ['sitting', 'exchange']; // the compiler asks these at play: revealed, never written
const LINE = { ...type.small, color: ink('dim') };

/** The `choices` block of dialogue `doc`: `caps` the cartridge's capabilities (unread: no Add…),
 * `read` a linked file's document as last read. */
export const choices =
  (doc: Obj, caps: object | undefined, read: (file: string) => unknown): Block =>
  (at, path, node, value) =>
    block(
      at,
      path,
      node,
      value,
      false,
      () => listed(at, path, value, doc, caps, read),
      <Text style={LABEL}>{String(path.at(-1))}</Text>, // mutate-skip: the field's own key as its caption, display only
    );

/** Every choice open under its heading, then a key to Add a choice under. */
function listed(
  at: At,
  path: (string | number)[],
  value: unknown,
  doc: Obj,
  caps: object | undefined,
  read: (file: string) => unknown,
) {
  const all = (value ?? {}) as Record<string, Obj>;
  return [
    turned.has(at.file) ? (
      <Text key="turned" style={LINE}>
        {WORDS.turned}
      </Text>
    ) : null,
    ...Object.entries(all).map(([k, c]) =>
      block(
        at,
        [...path, k],
        { $ref: `#/$defs/${CHOICE}` },
        c,
        false,
        () => choice(at, [...path, k], doc, k, c, caps, read),
        heading(k, c, read),
      ),
    ),
    adder(at, path, all),
  ];
}

/** A key to type and Add choice: the schema's least choice at it (refuseKey checks the key). */
function adder(at: At, path: (string | number)[], all: Record<string, Obj>) {
  const typed = id(at, [...path, '+']);
  const add = () => {
    const k = (drafts.get(typed) ?? '').trim();
    const why = k && refuseKey(k, all);
    if (why) return tell(why);
    drafts.delete(typed);
    if (k)
      void set(at, [...path, k], minimal(at.defs[CHOICE]!, at.defs), BUSY)?.then(
        (ok) => ok || keep(typed, k), // not written: the typed key waits for another Add
      );
  };
  return (
    <View key={typed} style={row}>
      <TextInput
        accessibilityLabel={WORDS.key}
        placeholder={WORDS.key}
        placeholderTextColor={ink('dim')}
        style={INPUT}
        defaultValue={drafts.get(typed)}
        onChangeText={(t) => drafts.set(typed, t)}
        onSubmitEditing={add}
      />
      {act(WORDS.add, add, undefined, `add choice ${typed}`)}
    </View>
  );
}

/** A choice's heading: its label's words, an unwritten one a blank line (ruling 9), then its key. */
function heading(k: string, c: Obj, read: (file: string) => unknown) {
  const label = c.label;
  // a string label is a text.json key: its words, the key itself until the catalogue is read
  const text = typeof label === 'string' ? (read('text.json') as Obj | undefined) : undefined;
  const words = String(
    label && typeof label === 'object'
      ? ((label as Obj).prose ?? '')
      : (text?.[label as string] ?? label ?? ''),
  );
  const blank = !words || unwritten(words);
  const look = blank && BLANK; // mutate-skip: the unwritten ink, style only
  return [
    <Text key="label" style={[{ ...type.control, color: ink('fg') }, look]}>
      {blank ? WORDS.unwritten : words}
    </Text>,
    <Text key="key" style={LINE}>
      {k}
    </Text>,
  ];
}

/** Choice `k`'s Rename and Remove, its fields, Add… of the absent ones, its links and nested sets. */
function choice(
  at: At,
  path: (string | number)[],
  doc: Obj,
  k: string,
  c: Obj,
  caps: object | undefined,
  read: (file: string) => unknown,
) {
  const def = at.defs[CHOICE] as { properties: Obj; required: string[] };
  const shown = (f: string) => Object.hasOwn(c, f) || reveals().includes(id(at, [...path, f]));
  const fields = Object.keys(def.properties).filter((f) => !LINKS.includes(f));
  const absent = fields.filter((f) => !shown(f));
  const menu = id(at, [...path, '+']);
  const pick = (f: string) =>
    set(
      at,
      [...path, f],
      ASKED.includes(f) ? undefined : added(c, f, at.defs as Defs, CHOICE)?.[f],
    );
  const offered = caps ? choiceMenu(doc, k, absent, caps, known.hidden) : [];
  const links = LINKS.filter((f) => f === 'then' || c.check !== undefined || c[f] !== undefined);
  const ref = Object.keys(known.files).find((r) => known.files[r] === at.file); // the dialogue's node
  return [
    edits(at, path, doc, k, c, ref),
    ...fields
      .filter(shown)
      .map((f) =>
        block(at, [...path, f], def.properties[f] as Obj, c[f], !def.required.includes(f)),
      ),
    offered.length ? act(WORDS.field, () => toggle(menu), opened.has(menu), `add ${menu}`) : null,
    ...(opened.has(menu)
      ? offered.map((f) => act(f, () => pick(f), undefined, `add ${f} ${menu}`))
      : []),
    ...links.map((f) => link(at, [...path, f], doc, c, f as 'then' | 'then_failed', read, ref)),
  ];
}

/** Rename (a choice's key is its id: refused) and Remove (choice.ts `refuseRemove` checks it). */
function edits(
  at: At,
  path: (string | number)[],
  doc: Obj,
  k: string,
  c: Obj,
  ref: string | undefined,
) {
  const key = id(at, path);
  const remove = () => {
    const why = refuseRemove(doc, k);
    return why ? tell(why) : drop(at, path, c);
  };
  return (
    <View key={`edit ${key}`} style={row}>
      {greyed(WORDS.rename, RENAME, `rename ${key}`)}
      {act(WORDS.remove, remove, undefined, `remove choice ${key}`)}
      {ref ? act(WORDS.flow, () => known.open(`flow:${ref}`), undefined, `flow ${key}`) : null}
    </View>
  );
}

/** A link as a dialogue pick (world.tsx `field`; link.ts `refuseLink` checks it), with where an
 * unnamed or `end` link goes, and Clear; a nested set it names is drawn read-only below. */
function link(
  at: At,
  path: (string | number)[],
  doc: Obj,
  c: Obj,
  f: 'then' | 'then_failed',
  read: (file: string) => unknown,
  ref: string | undefined,
) {
  const key = id(at, path);
  const to = c[f] as string | undefined;
  const keys = named('dialogue', known.nodes);
  // `end` first, not last (book-ui.md:1490): a field shows only its first SHORT picks
  const pick = ordered(
    'dialogue',
    keys.filter((t) => !Object.hasOwn(known.unlinkable, t)),
    known.nodes,
    known.story,
    known.rooms,
    known.here(),
  );
  pick.keys.unshift('end');
  const send = (t: string, busy: string) => {
    const why = refuseLink(f, t, c, doc, keys, known.unlinkable);
    return why ? void tell(why) : set(at, path, t, busy);
  };
  const ends = to === 'end' || f === 'then_failed' || closes(doc, c, ref);
  return (
    <View key={key} style={{ paddingLeft: space.md }}>
      <Text style={LABEL}>{f}</Text>
      {field(key, f, to ?? '', { kind: 'dialogue', ...pick }, send)}
      {to && to !== 'end' ? null : <Text style={LINE}>{ends ? WORDS.ends : WORDS.back}</Text>}
      {to === undefined
        ? null
        : act(WORDS.clear, () => drop(at, path, to), undefined, `clear ${key}`)}
      {to ? linked(to, read) : null}
    </View>
  );
}

/** Whether a choice with no `then` ends the talk (behavior.ts `hub`; mechanics.md:504-507), as far
 * as the source tells: the dialogue does not reopen (selection.ts `reopens`), the choice is a check
 * or a patrol, or a `then` names this dialogue. At play a story point reached or nothing left to show
 * also ends it. */
function closes(doc: Obj, c: Obj, ref: string | undefined) {
  // selection.ts `reopens` also counts a lone choice's link; that choice shows no then caption, or a check
  const reopens = !doc.quest && !doc.riddle && Object.keys(doc.choices ?? {}).length > 1;
  const entered = known.story?.graph.edges.some(
    (e) => e.to === ref && /\.then(_failed)?$/.test(e.path),
  );
  return !reopens || c.check !== undefined || c.patrol !== undefined || !!entered;
}

/** Dialogue `to` when a nested set (choice.ts `nested`): Open, its prompt and choice labels read-only. */
function linked(to: string, read: (file: string) => unknown) {
  // ponytail: files only; a nested set inside an area bundle (story's `bundled`) draws no preview
  const ref = known.nodes.find((n) => n.ref.endsWith(`:dialogue/${to}`))?.ref;
  const file = ref && known.files[ref];
  const set = file ? nested(read(file) as Obj | undefined, to) : undefined;
  return set ? (
    <View style={{ paddingLeft: space.md }}>
      {act(WORDS.open(to), () => known.open(`def:${file}`), undefined, `open ${to}`)}
      <Text style={LINE}>{set.prompt}</Text>
      {set.choices.map((x, i) => (
        <Text key={i} style={LINE}>
          {x.label}
        </Text>
      ))}
    </View>
  ) : null;
}
