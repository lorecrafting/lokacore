// A behaviour's own page (loka-mgcff.23; docs/design/build-quiet.html): each of its rules as a rule's page reads (rulepage.tsx),
// what whoever takes it must say, and who has it, each a way there.
import { Fragment, type ReactNode } from 'react';
import { madeFrom } from './find.tsx';
import { runs, type Obj } from './formwrite.ts';
import { atOf, load } from './generic.tsx'; // a cycle: read at render time only
import { pathOf } from './abilitypage.tsx';
import { standsIn } from './held.ts';
import { heading, listed } from './homes.tsx'; // a cycle: read at render time only
import type { Piece } from './itemsaid.ts';
import {
  ending,
  filled,
  part,
  pathsOf,
  plainly,
  saying,
  unsaid,
  valued,
  type Made,
} from './madepage.tsx';
import { HEADED } from './order.ts';
import { FEW, row } from './patterns.tsx';
import * as quiet from './quiet.tsx';
import { say, told } from '../../../../kernel/ts/play/say.ts';
import { names } from './sentencepick.tsx';
import { roomy } from './turns.ts';
import { holdsThen, oftenSaid, WORDS as RULE } from './rulepage.tsx';

const WORDS = {
  rules: 'Edit its rules',
  holder: 'The holder is each person or item that has it.',
  unheld: 'No person and no item has it yet.',
  has: 'Who has it',
  takes: 'Edit what it asks for',
};
const RULES = { $ref: '#/$defs/source.ReactionRule' }; // what its compile makes of each (cartridge.md): its own schema says only `object`

/** Rule `key` of `m`, as a rule's own page has one. */
function ruleOf({ file, f, whole: all }: Made, key: string): Made {
  const doc = Object(Object(f.doc.reactions)[key]) as Obj;
  const at = { ...f.at, kind: 'reactions', entry: 2, ...runs('reactions', doc) };
  const def = (f.at.defs as Record<string, Obj>)['source.ReactionRule']!;
  const form = { at, doc, props: def.properties as Record<string, Obj>, need: def.required as string[] }; // prettier-ignore
  return { file, f: form, whole: Object(Object(all.reactions)[key]), unread: false, under: ['reactions', key] }; // prettier-ignore
}
/** Rule `key` of `m`, drawn; headed by its name where it has `others` beside it. */
function drawnRule(m: Made, key: string, others: boolean) {
  const rule = ruleOf(m, key);
  const name = key.replaceAll('_', ' ');
  const after = others ? `, ${name}` : '';
  const v = valued(m);
  const often = oftenSaid(rule.whole, (text, ...path) => v(text, 'reactions', key, ...path));
  const missing = !rule.whole.on || standsIn(rule.f.at, ['reactions', key, 'on'], rule.f.props.on!, rule.whole.on); // prettier-ignore
  const on = plainly([missing ? '…' : told(say(rule.whole.on as Obj, names))]);
  const when = {
    ...{ key: 'on', head: HEADED.on! },
    children: part(rule, 'on', RULE.when + after, on, missing),
  };
  return (
    <Fragment key={key}>
      {others && heading(name)}
      {pathOf([when, ...holdsThen(rule, unsaid(rule, rule.whole.steps), after)])}
      {often.length > 0 && saying(m, `${key} often`, RULE.often + after, often).line}
    </Fragment>
  );
}
/** `list` in words: `a, b and c`. */
const each = (list: string[]) => list.join(', ').replace(/, ([^,]*)$/, ' and $1').replaceAll('_', ' '); // prettier-ignore

/** The rules whose event is told of no room, none of which can be one for every room of a zone: as `RULES`, with no `zone`. */
function roomless({ at, doc }: Made['f']) {
  const { zone: _, ...properties } = (at.defs as Record<string, Obj>)['source.ReactionRule']!.properties as Obj; // prettier-ignore
  const its = Object.entries(Object(doc.reactions) as Record<string, any>).filter(
    ([, r]) => r?.on?.event && r.zone === undefined && !roomy(r.on.event, at.defs),
  );
  return Object.fromEntries(
    its.map(([key]) => [key, { ...at.defs['source.ReactionRule'], properties }]),
  );
}

const plain = (words: string) =>
  quiet.line(words, false, undefined, quiet.sentence([words], false));

export function behaviourPage(made: Made, drop: ReactNode): ReactNode {
  const { f } = made;
  const reactions = { ...f.props.reactions, properties: roomless(f), additionalProperties: RULES };
  const props = { ...f.props, reactions };
  const root = { type: 'object', properties: props, required: f.need };
  const g = load(made.file)!; // read already: it is what `made` is of
  const at = { ...f.at, sends: atOf(made.file, { ...g, root }).sends }; // a rule it lacks something of is held too
  const m = { ...made, whole: filled(f.doc), f: { ...f, at, props } };
  const keys = Object.keys(Object(f.doc.reactions));
  const params = (f.doc.params ?? []) as string[];
  const takes: Piece[][] = params.length
    ? [['It asks each holder for ', { path: ['params'], text: each(params) }, '.']]
    : [];
  const count = `${keys.length || 'no'} rule${keys.length > 1 ? 's' : ''}`;
  const about: Piece[][] = [
    ['It has ', { path: ['reactions'], text: count }, keys.length ? '.' : ' yet, so it does nothing.'], // prettier-ignore
    ...(keys.length ? [[WORDS.holder]] : []),
  ];
  const has = madeFrom(m.file, 'behaviour')?.map(row);
  return (
    <>
      {saying(m, 'rules', WORDS.rules, about).line}
      {keys.map((key) => drawnRule(m, key, keys.length > 1))}
      {takes.length > 0 && saying(m, 'takes', WORDS.takes, takes).line}
      {has && !has.length && plain(WORDS.unheld)}
      {has && has.length > 0 && heading(WORDS.has)}
      {has && listed(`has ${m.file}`, has, FEW)}
      {ending(m, { places: {}, said: pathsOf([...about, ...takes]) }, drop)}
    </>
  );
}
