// The Project panel's search (docs/system/book-ui.md, Project, Search), drawn by mobile/app/author/build/search.tsx:
// the commands, the lines /find answers with, and how rows are ranked. Tested from kernel/ts/test/palette.test.ts.
import { KINDS, makes } from './kinds.ts';

/** A row: `label` its words, `detail` said beside it, `id` what it opens or runs; `key` is matched as the label is. */
export type Item = {
  kind: 'thing' | 'words' | 'beat' | 'command';
  label: string;
  detail: string;
  id: string;
  key?: string;
  ref?: string; // the thing it names, for one whose page others share
};

export const COMMANDS: Item[] = [
  // a starter of every editable kind (`bin/loka new`; test/loka/content_starters_test.exs compiles each)
  ...KINDS.filter(makes).map((k) => [`new-${k.dir}`, `New ${k.one}`]),
  ['new-world', 'New world'],
  ['hold', 'Pause or resume updates'],
  ['undo', 'Undo the last edit'],
  ['go', 'Go to the room selected on the map'],
  // the map's edits on the selected room (roomedit.tsx)
  ['map-grow', 'New room next to the selected one'],
  ['map-area', 'Move the selected room to an area'],
  ['map-npc', 'New person in the selected room'],
  ['map-item', 'New item in the selected room'],
  ['map-exits', "The selected room's exits, doors and locks"],
].map(([id, label]) => ({ kind: 'command', label, detail: 'Command', id }));

/** A line /find answered with: its words, and the text key they are written under or the file they stand in. */
export type Line = { words: string; key?: string; file?: string };
const NAME = /^[a-z0-9_./:@-]*$/; // a key, a path or a number: names a thing, and says nothing to the player
// a .scene's direction (scene_files.ex `line`): what is not a line of it spoken or an answer
const DIRECTION = /^(npc|when|with|needs|then|gives|sets|quest|once|asked)(:|$)/;
/** The words holding `q` among /find's hits: a text.json line's under its key, any other file's by its place; a line
 * holding `q` in a key or a reference only has none. */
export function lines(hits: { at: string; text: string }[], q: string): Line[] {
  const has = (s: string) => s.toLowerCase().includes(q.trim().toLowerCase());
  return hits.flatMap(({ at, text }): Line[] => {
    const file = at.slice(0, at.lastIndexOf(':'));
    if (/\.(scene|cut)$/.test(file))
      return NAME.test(text) || (file.endsWith('.scene') && DIRECTION.test(text))
        ? []
        : [{ words: text, file }];
    if (!file.endsWith('.json')) return []; // an index or a transcript: the player reads neither
    const said = (text.match(/"(?:[^"\\]|\\.)*"/g) ?? []).flatMap((s) => {
      try {
        return [JSON.parse(s) as string];
      } catch {
        return []; // a value over several lines
      }
    });
    if (file === 'text.json')
      return said.length === 2 && has(said[1]!) ? [{ words: said[1]!, key: said[0]! }] : [];
    return said.filter((s) => has(s) && !NAME.test(s)).map((words) => ({ words, file }));
  });
}

const ORDER = ['thing', 'beat', 'words', 'command'];
/** The rows holding `q`, best first: one called just that, then a name that starts with it, then one holding it, then
 * its detail; among equals a thing, then a beat, then words, then a command. */
export function rank(
  q: string,
  all: Item[],
  max = 50 /* mutate-skip: list length, a design value */,
) {
  const find = q.trim().toLowerCase();
  const score = (i: Item) => {
    const names = [i.label, i.key ?? ''].map((s) => s.toLowerCase());
    if (names.includes(find)) return 0;
    if (names.some((n) => n.startsWith(find))) return 1;
    if (names.some((n) => n.includes(find))) return 2;
    return i.detail.toLowerCase().includes(find) ? 3 : 4;
  };
  return all
    .map((i) => [score(i), i] as const)
    .filter(([n]) => n < 4)
    .sort((a, b) => a[0] - b[0] || ORDER.indexOf(a[1].kind) - ORDER.indexOf(b[1].kind))
    .slice(0, max)
    .map(([, i]) => i);
}
