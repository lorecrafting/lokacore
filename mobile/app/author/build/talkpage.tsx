// A line of a conversation as the player meets it (loka-mgcff.5; the mock-up, docs/design/build-quiet.html): what they say, then
// each answer; a press on one plays its reply, with a sentence for what it does. Each has its pencil. Drawn with quiet.tsx's
// parts alone; an answer's own fields and writes are choices.tsx's.
import type { ReactNode } from 'react';
import { Text, View } from 'react-native';
import { say, told as inOne, type Obj as Said } from '../../../../kernel/ts/play/say.ts';
import { space, type } from '../../book/tokens.ts';
import { arrive } from './arrive.ts';
import { ink } from './build.ts';
import { nameOf } from './captions.ts';
import * as answers from './choices.tsx'; // a cycle: read at render time only
import { lineWords, spot } from './conversation.tsx'; // a cycle: read at render time only
import { deep, formOf, type Form } from './first.tsx';
import { block } from './form.tsx';
import { opened, toggle, type At, type Obj, type Step } from './formwrite.ts';
import { caps } from './generic.tsx'; // a cycle: read at render time only
import { inWords, told } from './itempage.tsx'; // a cycle: read at render time only
import type { Named, Piece } from './itemsaid.ts';
import { known } from './known.ts';
import { HEADED, TALK } from './order.ts';
import * as quiet from './quiet.tsx';
import { row } from './roomedit.tsx';
import { names } from './sentencepick.tsx';
import { openTray, trayKey } from './tray.ts';
import { act } from './sheet.tsx';
import { answerSaid, type Way } from './talksaid.ts';

const WORDS = {
  says: 'Edit what they say',
  opens: 'Edit when it opens',
  answer: 'Edit the answer',
  reply: 'Edit the reply',
  failed: 'Edit the reply to a failed test',
  fails: 'If failed:',
  does: 'Edit what it does',
  every: 'Show every answer',
  one: 'One answer at a time',
  fields: 'Fields',
};
type Line = { ref: string; file: string; f: Form };
const keyOf = (file: string, path: Step[]) => trayKey({ file } as At, path, 'talk');
const played = (file: string, k: string) => `play ${file} ${k}`;
const every = (file: string) => `every ${file}`;
/** Plays answer `k` of the line in `file`, and no other of its answers; none, shuts them. */
export function play(file: string, k?: string) {
  for (const o of [...opened]) if (o.startsWith(played(file, ''))) opened.delete(o);
  if (k) opened.add(played(file, k));
}
const naming =
  (doc: Obj): Named =>
  (kind, v) => {
    if (kind === 'condition') return inWords(v);
    if (kind === 'step') return inOne(say(v as Said, names));
    if (kind !== 'role') return nameOf(kind, v);
    const role = (doc.roles as Record<string, Record<string, string>> | undefined)?.[String(v)];
    return role ? nameOf(role.role!, role[role.role!]) : String(v);
  };
/** `said` drawn, each value a press from its picker, or `fresh`, still being made, with its values ready to press; `rest`: the path of this sentence, its pencil's. */
function sentence(
  l: Line,
  said: Piece[][],
  label: string,
  rest: Step[],
  picker: (at: Step[]) => ReactNode,
  fresh = false,
) {
  const { file } = l;
  const [whole, at] = [keyOf(file, rest), (p: Step[]) => keyOf(file, [...rest, '', ...p])];
  const now = [...opened].find((k) => pathIn(k, file, rest));
  const editing = opened.has(whole) || !!now;
  const value = (p: Exclude<Piece, string>): quiet.Value => {
    const k = at('path' in p ? p.path : [p.go]);
    return {
      text: p.text,
      key: k,
      open: opened.has(k),
      press: () => openTray(opened.has(k) ? whole : k),
    };
  };
  const pieces = said.flatMap((s) => [
    ' ',
    ...s.map((p) => (typeof p === 'string' ? p : value(p))),
  ]);
  const line = quiet.line(label, editing, () => openTray(editing ? undefined : whole), [
    quiet.sentence(pieces.slice(1), editing || fresh),
    now && quiet.picker(picker(pathIn(now, file, rest)!)),
  ]);
  return { line, editing };
}
/** The path of the value that key `k` stands open for, within `rest` of `file`; none for another's. */
function pathIn(k: string, file: string, rest: Step[]): Step[] | undefined {
  const head = `tray ${file}:`;
  if (!k.startsWith(head) || !k.endsWith(' talk')) return undefined;
  const path = JSON.parse(k.slice(head.length, -' talk'.length)) as Step[];
  const own = path.length > rest.length + 1 && path[rest.length] === '';
  return own && rest.every((s, i) => path[i] === s) ? path.slice(rest.length + 1) : undefined;
}
const TEXT = { $ref: '#/$defs/TextKey' }; // words within a test, whose kind `deep` cannot tell
/** Words the player reads at `path`, a pencil away from their box, which stands open while they are unwritten. */
function words(
  { file, f }: Line,
  path: Step[],
  label: string,
  shown: (words: string) => ReactNode,
) {
  const v = path.reduce<unknown>((o, k) => Object(o)[k], f.doc);
  const now = told(f.at, v);
  const [key, blank] = [keyOf(file, path), now === undefined || now === '~'];
  const open = blank || opened.has(key);
  const line = quiet.line(label, open, blank ? undefined : () => openTray(open ? undefined : key), [
    open ? (
      <View style={OUT}>{deep(f, path) ?? block(f.at, path, TEXT, v, false)}</View>
    ) : (
      shown(now!)
    ),
  ]);
  return { line, blank };
}

/** Where link `to` of answer `c` leads, in a sentence. */
function leads({ ref, f }: Line, c: Obj, link: 'then' | 'then_failed'): Way {
  const to = c[link] as string | undefined;
  if (to && to !== 'end')
    return {
      line: lineWords(known.nodes.find((n) => n.ref.endsWith(`:dialogue/${to}`))?.ref ?? ''),
    };
  const over = c.story_point !== undefined; // it ends the talk at play
  return to || over || answers.closes(f.doc, c, ref) ? 'end' : 'back';
}

type Answer = {
  l: Line;
  k: string;
  c: Obj;
  path: Step[];
  of: { doc: Obj; caps?: object; ref: string };
};
/** Field `p` of the answer, drawn while it has none too. */
function part({ l, c, path }: Answer, p: string) {
  const def = l.f.at.defs.DialogueChoice as { properties: Record<string, Obj>; required: string[] };
  const gone = c[p] === undefined || def.required.includes(p); // nothing there to remove
  return block(l.f.at, [...path, p], def.properties[p], c[p], !gone);
}
/** What the answer does, each value over its field, or over the ways it may lead. */
function does(a: Answer, fresh: boolean) {
  const { l, c, path, of } = a;
  const fails = c.check || c.then_failed ? leads(l, c, 'then_failed') : undefined;
  const said = answerSaid(c, naming(l.f.doc), leads(l, c, 'then'), fails).map((s) => s.said);
  return sentence(
    l,
    said,
    WORDS.does,
    path,
    ([p]) =>
      p === 'then' || p === 'then_failed' ? (
        <View style={INSET}>{answers.goes(l.f.at, [...path, p], c, p, of)}</View>
      ) : (
        part(a, String(p))
      ),
    fresh,
  );
}
/** Under what it does, while that is being changed: what it may also have, then its place, its Flow and Remove. */
function foot(a: Answer, editing: boolean) {
  const { l, k, c, path, of } = a;
  const [adds, rest] = [`adds ${l.file} ${k}`, `rest ${l.file} ${k}`];
  if (!editing && !opened.has(adds) && !opened.has(rest)) return null;
  const lacks = (p: string) => c[p] === undefined || (Array.isArray(c[p]) && !c[p].length);
  const all = Object.keys((l.f.at.defs.DialogueChoice as { properties: Obj }).properties);
  const takes = answers.offered(of, k, all.filter(lacks)).filter((p) => !p.startsWith('then')); // its sentence says where it leads
  const pick = (p: string) => {
    const open = () => openTray(keyOf(l.file, [...path, '', p]));
    opened.delete(adds);
    open(); // before the write: web reloads on it
    if (answers.ALWAYS.includes(p)) return; // written as it is filled
    void answers.give(l.f.at, path, c, p)?.then((ok) => ok || openTray());
  };
  const picks = () => (
    <View style={row}>
      {takes.map((p) => act(TALK[p] ?? HEADED[p] ?? p, () => pick(p), undefined, `add ${p} ${k}`))}
    </View>
  );
  const others = () => [
    c.order === undefined ? null : part(a, 'order'),
    <View key="acts" style={INSET}>
      {answers.acts(l.f.at, path, c, of, [])}
    </View>,
  ];
  return quiet.foot(
    { open: opened.has(adds), turn: () => toggle(adds), body: picks },
    { open: opened.has(rest), turn: () => toggle(rest), body: others },
  );
}
/** Answer `k`: its words, which play it, and played, its reply and what it does. */
function answer(l: Line, k: string, c: Obj) {
  const path = ['choices', k];
  const a = { l, k, c, path, of: { doc: l.f.doc, caps: caps(), ref: l.ref } };
  const reply = words(l, [...path, 'narration'], WORDS.reply, quiet.words);
  const mine = opened.has(played(l.file, k));
  const check = c.check as Obj | undefined;
  const failed =
    check?.failure !== undefined &&
    words(l, [...path, 'check', 'failure'], WORDS.failed, quiet.words);
  const all = opened.has(every(l.file));
  const on = mine || all || reply.blank || (failed && failed.blank);
  // with every answer shown, it is shown alone
  const press = () => {
    opened.delete(every(l.file));
    play(l.file, mine && !all ? undefined : k);
    known.redraw();
  };
  const label = words(l, [...path, 'label'], WORDS.answer, (w) => quiet.ask(w, k, press, !!on));
  const effect = (on || label.blank) && does(a, label.blank || reply.blank);
  const failing = failed && [
    <Text key="fails" style={{ ...INSET, ...type.small, color: ink('dim') }}>
      {WORDS.fails}
    </Text>,
    failed.line,
  ];
  return (
    <View key={k} ref={arrive(spot(l.file, k))}>
      {label.line}
      {effect && quiet.reply([reply.line, failing, effect.line, foot(a, effect.editing)])}
    </View>
  );
}

/** When the line opens, for one the player's own talk may open; else only what its condition asks. */
function opening(doc: Obj, named: Named, opener: boolean): Piece[][] {
  const v = (text: string, p: string): Piece => ({ path: [p], text });
  const when = doc.policy === undefined ? undefined : named('condition', doc.policy);
  const settles =
    doc.quest === undefined ? [] : [['It settles ', v(named('quest', doc.quest), 'quest'), '.']];
  const riddle = doc.riddle === undefined ? [] : [['It is ', v('a riddle', 'riddle'), '.']];
  const how =
    doc.entry === true
      ? ['It ', v('always opens first', 'entry'), ', ']
      : doc.keyword !== undefined
        ? ['It opens on the word “', v(named('text', doc.keyword), 'keyword'), '”, ']
        : ['It opens when the player talks to them, '];
  const at = v(when ? `only if ${when}` : 'whenever they like', 'policy');
  return [
    ...(opener ? [[...how, at, '.']] : when ? [['Only if ', v(when, 'policy'), '.']] : []),
    ...settles,
    ...riddle,
  ];
}

/** What is rare of a line, and its own file; before it, whether its answers all stand played. */
function lineFoot({ file, f }: Line, several: boolean) {
  const [rest, all] = [`rest ${file}`, every(file)];
  const shown = opened.has(all);
  const more = ['name', 'entry', 'keyword'].filter((p) => f.doc[p] !== undefined);
  const body = () => [
    ...(known.first(file, more) ?? []),
    <View key="fields" style={row}>
      {act(WORDS.fields, () => known.open(`def:${file}`))}
    </View>,
  ];
  const turn = act(shown ? WORDS.one : WORDS.every, () => toggle(all), shown, 'every');
  return quiet.foot(
    undefined,
    { open: opened.has(rest), turn: () => toggle(rest), body },
    several && turn,
  );
}
/** Line `ref`, written in `file`; `opener`: the player's talk may open it. Undefined where its fields cannot be read. */
export function linePage(ref: string, file: string, opener: boolean): ReactNode {
  const f = formOf(file);
  // one that extends another has words and answers its own file does not: it keeps its plain form
  if (!f || f.doc.extends !== undefined) return undefined;
  const { at, doc, props } = f;
  const l = { ref, file, f };
  const all = answers.inOrder((doc.choices ?? {}) as Record<string, Obj>);
  const said = opening(doc, naming(doc), opener);
  const field = ([p]: Step[]) => block(at, [p!], props[p!], doc[p!], doc[p!] !== undefined);
  const add = doc.quest === undefined ? answers.adding : answers.keyed;
  return (
    <View style={[OUT, { marginBottom: space.lg }]}>
      {answers.turned.has(file) && (
        <Text style={{ ...INSET, ...type.small, color: ink('dim') }}>{answers.WORDS.turned}</Text>
      )}
      {words(l, ['prompt'], WORDS.says, quiet.words).line}
      {all.map(([k, c]) => answer(l, k, c))}
      <View style={INSET}>{add(at, ['choices'], Object.fromEntries(all))}</View>
      {said.length > 0 && sentence(l, said, WORDS.opens, [], field).line}
      {lineFoot(l, all.length > 1)}
    </View>
  );
}
const INSET = { paddingHorizontal: space.md } as const; // mutate-skip: layout
const OUT = { marginHorizontal: -space.md } as const; // mutate-skip: layout
