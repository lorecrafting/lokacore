// A page's lines, each a pencil away from being changed (loka-mgcff): a sentence whose values open their fields under it, and
// words the player reads. A conversation's (talkpage.tsx) and a quest's (questpage.tsx) are made of them.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { space } from '../../book/tokens.ts';
import { deep, type Form } from './first.tsx';
import { block } from './form.tsx';
import { opened, type At, type Step } from './formwrite.ts';
import { told } from './itempage.tsx'; // a cycle: read at render time only
import type { Piece } from './itemsaid.ts';
import type { Leads } from './leads.ts';
import * as quiet from './quiet.tsx';
import { inUse, openTray, trayKey } from './tray.ts';

/** `go`: where each part a sentence names, and does not hold, is opened; `leads`: the page of a value that is a thing's name. */
type Page = { file: string; go?: Record<string, (() => void) | undefined>; leads?: Leads };
/** What a page's title says already, in a sentence only while its pencil is open, or where there is no other. */
type Also = { also?: Piece[][] };
/** The box that the value or the words at `path` stand open in. */
export const keyOf = (file: string, path: Step[]) => trayKey({ file } as At, path, 'talk');
/** The values of a sentence, as quiet.tsx draws them: each opens its box, kept under `at` its path, whose second press goes back to `whole`. */
const drawing =
  ({ go, leads }: Page, whole: string, at: (p: Step[]) => string) =>
  (p: Exclude<Piece, string>): quiet.Value => {
    const { text } = p;
    if ('go' in p) {
      const to = go?.[p.go];
      return { text, key: `go ${p.go}`, open: false, press: () => to?.(), leads: to };
    }
    const key = at(p.path);
    const open = opened.has(key);
    return { text, key, open, press: () => openTray(open ? whole : key), leads: leads?.(text) };
  };
/** `said` drawn, each value a press from its picker, or `fresh`, still being made, with its values ready to press; `rest`: the
 * path of this sentence, its pencil's. `any`: something in it can be changed; `turn` and `body`: for a line that shares its pencil. */
export function sentence(
  page: Page & Also,
  resting: Piece[][],
  label: string,
  rest: Step[],
  picker: (at: Step[]) => ReactNode,
  fresh = false,
) {
  const { file } = page;
  const whole = keyOf(file, rest);
  const now = [...opened].find((k) => pathIn(k, file, rest));
  const editing = opened.has(whole) || !!now;
  const said = editing || !resting.length ? [...resting, ...(page.also ?? [])] : resting;
  const value = drawing(page, whole, (p) => keyOf(file, [...rest, '', ...p]));
  const pieces = said.flatMap((s) => [
    ' ',
    ...s.map((p) => (typeof p === 'string' ? p : value(p))),
  ]);
  // nothing in it to change: it is only read here, and what it names leads there
  const any = [...said, ...(page.also ?? [])]
    .flat()
    .some((p) => typeof p !== 'string' && 'path' in p);
  const turn = () => openTray(editing ? undefined : whole);
  const box = now && picker(pathIn(now, file, rest)!); // none once its value is taken out, or was never written
  const body = [quiet.sentence(pieces.slice(1), editing || fresh), box && quiet.picker(box)];
  const line = quiet.line(label, editing, any ? turn : undefined, body);
  return { line, editing, any, turn, body };
}
export type Words = { body: ReactNode; own: boolean } | null;
/** Words the player reads, `read` there, and sentence `s` under them, both under one pencil; the sentence alone where it has none. */
export function both(
  s: ReturnType<typeof sentence>,
  label: string,
  read: (open: boolean) => Words,
) {
  const has = read(s.editing);
  if (!has) return s.line;
  const turn = s.any || has.own ? s.turn : undefined;
  return quiet.line(label, s.editing, turn, [has.body, quiet.under(s.body)]);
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
/** Words the player reads at `path`, a pencil away from their box, which stands open while they are unwritten; `body`: them
 * alone, for a line that has another part under the same pencil, whose `open` they take. */
export function words(
  { file, f }: Page & { f: Form },
  path: Step[],
  label: string,
  shown: (words: string) => ReactNode,
  { theirs, open: also }: { theirs?: unknown; open?: boolean } = {}, // what its parent wrote there, read here alone
) {
  const v = path.reduce<unknown>((o, k) => Object(o)[k], f.doc);
  if (v === undefined && theirs !== undefined) {
    const body = shown(told(f.at, theirs) ?? '');
    return { line: quiet.line(label, false, undefined, body), blank: false, body, own: false };
  }
  const now = told(f.at, v);
  const [key, blank] = [keyOf(file, path), now === undefined || now === '~'];
  const open = blank || (also ?? opened.has(key)) || inUse(file, path, v);
  const body = open ? (
    <View key="box" style={OUT}>
      {deep(f, path) ?? block(f.at, path, TEXT, v, false)}
    </View>
  ) : (
    shown(now!)
  );
  const turn = blank ? undefined : () => openTray(open ? undefined : key);
  return { line: quiet.line(label, open, turn, body), blank, body, own: true };
}

const OUT = { marginHorizontal: -space.md } as const; // mutate-skip: layout
