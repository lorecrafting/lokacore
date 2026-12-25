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
import * as quiet from './quiet.tsx';
import { openTray, trayKey } from './tray.ts';

/** `go`: where each part a sentence names, and does not hold, is opened. */
type Page = { file: string; go?: Record<string, (() => void) | undefined> };
/** The box that the value or the words at `path` stand open in. */
export const keyOf = (file: string, path: Step[]) => trayKey({ file } as At, path, 'talk');
/** `said` drawn, each value a press from its picker, or `fresh`, still being made, with its values ready to press; `rest`: the path of this sentence, its pencil's. */
export function sentence(
  { file, go }: Page,
  said: Piece[][],
  label: string,
  rest: Step[],
  picker: (at: Step[]) => ReactNode,
  fresh = false,
) {
  const [whole, at] = [keyOf(file, rest), (p: Step[]) => keyOf(file, [...rest, '', ...p])];
  const now = [...opened].find((k) => pathIn(k, file, rest));
  const editing = opened.has(whole) || !!now;
  const value = (p: Exclude<Piece, string>): quiet.Value => {
    if ('go' in p)
      return { text: p.text, key: `go ${p.go}`, open: false, press: () => go?.[p.go]?.() };
    const k = at(p.path);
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
  const turn = () => openTray(editing ? undefined : whole);
  // nothing in it to press: it is only read here
  const line = quiet.line(
    label,
    editing,
    said.flat().some((p) => typeof p !== 'string') ? turn : undefined,
    [
      quiet.sentence(pieces.slice(1), editing || fresh),
      now && quiet.picker(picker(pathIn(now, file, rest)!)),
    ],
  );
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
export function words(
  { file, f }: Page & { f: Form },
  path: Step[],
  label: string,
  shown: (words: string) => ReactNode,
  theirs?: unknown, // what its parent wrote there, read here alone
) {
  const v = path.reduce<unknown>((o, k) => Object(o)[k], f.doc);
  if (v === undefined && theirs !== undefined)
    return {
      line: quiet.line(label, false, undefined, shown(told(f.at, theirs) ?? '')),
      blank: false,
    };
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

const OUT = { marginHorizontal: -space.md } as const; // mutate-skip: layout
