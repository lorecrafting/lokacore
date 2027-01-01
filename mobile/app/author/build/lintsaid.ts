// What the check of a world that compiles finds (`mix loka.lint`, pushed as `lint`), in Build's words, for Checks
// (checks.tsx; docs/system/build/strip.md). The linter's sentences name files and fields, which Build has none of.
import { KINDS } from '../../../../kernel/ts/play/kinds.ts';
import { say as asks, told } from '../../../../kernel/ts/play/say.ts';
import type { Message } from '../live.ts';
import { keyOf, tidy } from './checksaid.ts';
import { hasName, toName } from './conversation.tsx';
import { aimAt, id, opened, type At, type Step } from './formwrite.ts';
import { given, refKey, said } from './given.ts';
import { rootDoc } from './generic.tsx'; // a cycle: read at press time only
import { fileOf } from './homes.tsx';
import { addsKey } from './itempage.tsx'; // a cycle, as generic.tsx's
import { known } from './known.ts';
import type { Value } from './quiet.tsx';
import { stem } from './refs.ts';
import { reveal } from './reveal.ts';
import { unwritten } from '../prose_rules.ts';
import { asName, fileSaid, leads, led } from './things.ts';

/** A yes/no fact’s value, as Build says it elsewhere. */
const YES_NO: Record<string, string> = { true: 'yes', false: 'no' };
type Part = string | Value;
/** One finding: the source it is of, by where a thing in a shared file would stand alone; `detail`, of a room. */
export type Finding = { file: string; key: string; detail?: string; words: string };
/** What opens the line of a text key that is of no thing with a page (checks.tsx). */
type Opens = (key: string) => () => void;
type About = Finding & { opens: Opens };

const spaced = (key: string) => key.replaceAll('_', ' ');
const refIn = (node: string, key: string) =>
  known.nodes.find((n) => n.ref.endsWith(`:${node}/${key}`))?.ref;
const named = (node: string, key: string, to?: (ref: string) => void): Part => {
  const ref = refIn(node, key);
  return ref ? asName(ref, to && (() => to(ref))) : spaced(key);
};
/** The thing finding `f` is of, by its name. */
function me({ file, key }: Finding): Part {
  const dir = file.endsWith('.scene') ? 'dialogues' : file.split('/').at(-2);
  const node = dir === 'scenes' ? 'scene' : KINDS.find((k) => k.dir === dir)?.node;
  const ref = node && refIn(node, key);
  return ref ? asName(ref) : fileSaid(file);
}
const its = (f: Finding) => (f.detail ? `, “${spaced(f.detail)}”` : '');
const inArea = (file: string) => /^areas\/\w+\.json$/.test(file);
/** Opens the page of `ref` at the field at `path`; in an area's one file (homes.tsx) that is under its kind and key. */
export function openAt(ref: string, path: Step[]) {
  const file = fileOf(ref);
  const [node, key = ''] = ref.split(':').at(-1)!.split('/');
  const dir = KINDS.find((k) => k.node === node)?.dir;
  aimAt(file, inArea(file) && dir ? [dir, key, ...path] : path);
  known.open(`def:${file}`);
}
/** Opens field `key`, at `path` of `file`, with the words left in it; of a part the file has not, at the Add that has them again. */
export function openLeft(l: { ref: string; key: string; file: string; path: Step[] }) {
  if (l.path.join() === 'name' && hasName(l.ref)) return toName(l.ref);
  reveal(l.key, true); // typed in on a page that draws it unwritten, as All settings does not
  aimAt(l.file, l.path);
  const its = l.path.slice(0, inArea(l.file) ? 2 : 0); // where the thing is in its file
  const part = l.path.slice(0, its.length + 1);
  const has = part.reduce((v: any, s) => v?.[s], rootDoc(l.file)) !== undefined;
  if (!has && l.path.length > part.length)
    opened.add(addsKey(l.file)).add(id({ file: l.file } as At, [...its, '+'])); // whichever its page has
  known.open(`def:${l.file}`);
}
type Talk = {
  choices?: Record<string, { label?: string }>;
  roles?: Record<string, { item?: unknown }>;
};
const talks = () =>
  (given?.canon?.() as { dialogues?: Record<string, Talk> } | undefined)?.dialogues ?? {};
const talk = (f: Finding) => talks()[refIn('dialogue', f.key) ?? ''];
/** Answer `key` of the conversation `f` is of, by its words. */
const answer = (f: Finding, key: string) => {
  const label = talk(f)?.choices?.[key]?.label;
  const words = label && said(label);
  return `“${!words || unwritten(words) ? spaced(key) : words}”`;
};
const field = (file: string, path: string[], words: string) =>
  led(words, path.join('.'), () => (aimAt(file, path), known.open(`def:${file}`)));
const line = (key: string, opens: Opens) => {
  const { ref, name, field: of } = keyOf(key);
  return led(`${name}, ${of}`, key, leads(ref) ?? opens(key));
};
const list = (all: Part[]) => all.flatMap((p, i) => (i ? [', ', p] : [p]));
const more = (keys: string) => `${keys.split(', ').length} more`;
/** The condition a quest's goal is, as the picker of conditions words it. */
const goalMet = (quest: string) => {
  const name = named('quest', quest);
  return told(
    asks({ op: 'quest_ready', quest }, () => (typeof name === 'string' ? name : name.text)),
  );
};
const nth = (i: string) => `number ${Number(i) + 1}`;
const t = (words: TemplateStringsArray, ...parts: Part[]): Part[] =>
  words.flatMap((w, i) => (i ? [parts[i - 1]!, w] : [w]));

/** What Build says of each finding, by the linter's words (lib/loka/content/lint*.ex): the quests no one can finish first. */
const SAID: [RegExp, (f: About, ...m: string[]) => Part[]][] = [
  [
    /^the player can give this away, and then quest (\S+) can never/,
    (f, quest) =>
      t`${me(f)}: the player can give it away, and then ${named('quest', quest!)} can never be finished. Turn on “Cannot be given away”.`,
  ],
  [
    /^choice \S+ hands over (\S+), which quest (\S+) still/,
    (f, item, quest) =>
      t`${me(f)}: the player has just handed over ${named('item', item!)}, which ${named('quest', quest!)} still looks for, so it can never be finished. Hand it in through a conversation of its own that names the quest.`,
  ],
  [
    /^roles\.(\S+) is an item, so choice (\S+) cannot accept/,
    (f, role, choice) =>
      t`${me(f)}: the player cannot take the quest with ${answer(f, choice!)} until they hold ${named('item', refKey(talk(f)?.roles?.[role!]?.item) ?? role!)}. Name that item only in the conversation where it is handed in.`,
  ],
  [
    /^(\S+)'s capacity is (\d+), .* so choice (\S+) could/,
    (f, npc, most, choice) =>
      t`${named('npc', npc!)}: the player can give them other things first, and they hold ${most!} at most, so ${answer(f, choice!)} could never be picked. Empty “Most items they hold”.`,
  ],
  [
    /^resolves quest (\S+) without asking for its goal/,
    (f, quest) =>
      t`${me(f)}: this rule finishes the quest “${named('quest', quest!)}” without asking whether its goal is met. While it is not, nothing in the rule happens. Add the condition “${goalMet(quest!)}”.`,
  ],
  [
    /^sets (\S+), which quiets a pack by rule (\S+), and/,
    (f, fact, rule) =>
      t`${me(f)}: this rule sets ${named('fact', fact!)}, but ${named('reaction', rule!)} quiets a pack only when the player’s own action sets it, never a rule. Set it in an action instead.`,
  ],
  [
    /^nothing resolves or fails this quest/,
    (f) => t`${me(f)}: nothing finishes or fails it. Add a rule that does, or a deadline.`,
  ],
  [
    /^on\.story_point (\S+)\/\S+ is claimed only/,
    (f, point) =>
      t`${me(f)}: it waits for ${named('story_point', point!)}, which only what it starts itself brings about, so it never plays.`,
  ],
  [
    /^\S+ (\S+) tests "?(.+?)"?; (?:nothing|no value|its one)/,
    (f, fact, value) =>
      t`${me(f)}: it looks for ${named('fact', fact!)} at ${YES_NO[value!] ?? value!}, which the game never reaches.`,
  ],
  [
    /^fact_changed cycle, .*: (.+)$/,
    (f, rules) => [
      ...t`${me(f)}: rules that set each other off without end: `,
      ...list(rules!.split(', ').map((key) => named('reaction', key))),
      '. Give one an “Only if”.',
    ],
  ],
  [
    /^every choice is gated/,
    (f) =>
      t`${me(f)}: every answer has an “Only if”, so the player may have none to give. Leave one without.`,
  ],
  [
    /^(ambient|variants)\[(\d+)\] is shadowed by \w+\[(\d+)\]/,
    (f, list, later, first) =>
      t`${me(f)}${its(f)}: ${nth(later!)} of its ${list === 'ambient' ? 'lines told now and then' : 'other descriptions'} is never used, as ${nth(first!)} always fits before it.`,
  ],
  [
    /^variants\[(\d+)\] has no when/,
    (f, i) =>
      t`${me(f)}${its(f)}: ${nth(i!)} of its other descriptions has no “Only if”, so the main one is never used.`,
  ],
  [
    /^story point (\S+) outcome (\S+); nothing/,
    (f, point, outcome) =>
      t`${me(f)}: nothing follows from ${named('story_point', point!)} (${spaced(outcome!)}).`,
  ],
  [
    /^facts\.(\S+) has no meaning/,
    (_, fact) => t`${named('fact', fact!)}: nothing says what it means.`,
  ],
  [
    /^(?:world\.bands|(\S+) bands) have no normal/,
    (_, pool) =>
      t`${pool ? named('resource', pool) : field('cartridge.json', ['world', 'bands'], 'World settings')}: less than full already shows as a warning. Give it a normal band that starts below 100%.`,
  ],
  [
    /^policy refuses with no reason/,
    (f) =>
      t`${me(f)}: nothing tells the player why it cannot be done. Fill in “Words when it cannot be done”.`,
  ],
  [
    /^draws "(.+)" like (.+) in room (\S+)$/,
    (f, drawn, others, room) =>
      t`${me(f)}: it reads “${drawn!}”, the same as ${more(others!)} in ${named('room', room!)}.`,
  ],
  [
    /^every exit leads into areas\/(\w+);/,
    (f, area) =>
      t`${me(f)}: every way out leads into ${asName(`area:${area}`)}, so it may belong there.`,
  ],
  [
    /^has no name, and text\.json/,
    (f) =>
      t`${named('dialogue', f.key, toName)}: the player is offered it with no words of its own. Fill in “Words the player presses”.`,
  ],
  [
    /^(readable )?details\.(\S+) (?:is a scripted.* and )?has no title/,
    (f, read, detail) =>
      t`${me(f)}: the page of “${spaced(detail!)}” has no title. Fill in “${read ? 'Title” under “Can be read' : 'Title of its page'}”.`,
  ],
  [
    /^details\.(\S+) has a page and no prose link/,
    (f, detail) =>
      t`${me(f)}: no word of its description leads to “${spaced(detail!)}”, so the player cannot press it.`,
  ],
  [
    / always holds; omit it$/,
    (f) => t`${me(f)}: one of its conditions is always true. Take it out.`,
  ],
  [/^nothing puts it in play/, (f) => t`${me(f)}: nothing brings it into the game.`],
  [
    / burn it; it starts empty/,
    (f) => t`${me(f)}: it starts empty and nothing fills it, so nothing can burn it.`,
  ],
  [/ want it; no vessel/, (f) => t`${me(f)}: something needs it, and the player can find none.`],
  [
    /^label (\S+) (ends in a period|is not lowercase)/,
    (f, key, how) =>
      t`${line(key!, f.opens)}: ${how === 'is not lowercase' ? 'write it with no capital.' : 'a button does not end in a full stop.'}`,
  ],
  [
    /^(\S+) opens a sentence with a colon label/,
    (f, key) => t`${line(key!, f.opens)}: it reads as a form, with a label and a colon.`,
  ],
  [
    /^choice (\S+) only leaves/,
    (f, choice) =>
      t`${me(f)}: ${answer(f, choice!)} only leaves, as the page’s own Leave does. Take it out.`,
  ],
];
const place = ({ words }: Finding) => {
  const i = SAID.findIndex(([is]) => is.test(words));
  return i < 0 ? SAID.length : i;
};
const LINE = /^(\S+?)(?: \((\w+)\))?(?: details\.(\w+))?: (.+)$/;
/** The findings Checks lists: one it has no words for too. A check that did not run is one, of no file. */
export const findings = ({ lint = [] }: Pick<Message, 'lint'>): Finding[] =>
  lint
    .map((said): Finding => {
      const [, file = '', key = stem(file), detail, words = ''] = LINE.exec(said) ?? [];
      return { file, key, ...(detail && { detail }), words };
    })
    .sort((a, b) => place(a) - place(b));
/** Finding `f` as a sentence, its names the way to their pages. */
export function findingSaid(f: Finding, opens: Opens): Part[] {
  if (!f.file) return ['The world could not be looked over for warnings this time.'];
  const [is, say] = SAID[place(f)] ?? [];
  return say
    ? say({ ...f, opens }, ...is!.exec(f.words)!.slice(1))
    : t`${me(f)}: ${tidy(f.words)}.`;
}
