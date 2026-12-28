// What every sheet reads of the world being written: the last /story, and Build's own open, redraw and api.
// A leaf: it imports no sheet, so any of them may read it (Build.tsx and room.tsx `story` fill it).
import type { ReactNode } from 'react';
import type { MapRoom } from '../../../../kernel/ts/play/map.ts';
import type { Story as Told } from '../../../../kernel/ts/play/storylist.ts';
import { unwritten } from '../prose_rules.ts';
import { oneName } from './refs.ts';
import type { Hooks } from './field.tsx';
import type { Value } from './quiet.tsx';
import type { Node, Template } from './roomedit.tsx';

export type Room = MapRoom; // /story's `map` (kernel/ts/play/story.ts `rooms`)
/** The last /story (the notebook's Story tab reads it whole), its rooms, graph nodes (the keys a new definition must not take) and source file
 * per node ref; /templates' abstract definitions; the Book's redraw, a sheet's open and the api. */
export const known = {
  rooms: [] as Room[],
  nodes: [] as Node[],
  files: {} as Record<string, string>,
  story: undefined as Told | undefined,
  failed: false, // the last /story could not be read
  said: [] as unknown[], // the last pushed compile's diagnostics, a new file's too (Build.tsx hear; the Checks tab's)
  hidden: [] as string[], // skills no add menu offers (story.ts `hidden`)
  unlinkable: {} as Record<string, string>, // dialogues no then may name, with why (story.ts `unlinkable`)
  held: [] as Template[],
  made: {} as Record<string, string>, // the file of each thing made since the page loaded, by its sheet: no /story names it before it compiles
  born: '', // the sheet of the thing just made, until a /story lists it or it is taken back (fresh.tsx)
  redraw: () => {},
  open: (_id: string) => {},
  close: (_id: string) => {},
  sheets: (): string[] => [], // the open ones' ids (Build.tsx sets it)
  here: (): string | undefined => undefined, // the Book's room key (Build.tsx sets it)
  first: (
    _file: string,
    _fields?: string[],
    _spot?: string,
    _empty?: string[],
    _open?: string,
  ): ReactNode[] | undefined => [], // a sheet's Name and Description fields (or those named), undefined while read (generic.tsx sets it)
  caption: (_kind: string | undefined, _path: (string | number)[]): string | undefined => undefined, // a field's own label (captions.ts sets it)
  titled: (file: string) => file, // the title of a source file's page (things.ts sets it)
  inParts: (why: string): (string | Value)[] => [why], // a write's refusal in the page's words, each thing it names a way to it (things.ts sets it)
  name: ((text) => text) as (text: string, run: () => void, key?: string) => ReactNode, // a thing's name that leads to it (quiet.tsx sets it)
  api: undefined as Hooks['api'] | undefined,
};
let listed: object | undefined; // the /story the templates were asked under

/** /templates' abstract definitions, asked again once under each new /story; then the Book redraws. */
export function held() {
  if (listed !== known.files) {
    listed = known.files;
    void known.api?.('/templates').then(
      ([status, all]) =>
        status === 200 && Array.isArray(all) && ((known.held = all), known.redraw()),
      () => {}, // the server down: Add offers no templates until the next /story
    );
  }
  return known.held;
}
export const find = (key: string | undefined) => known.rooms.find((x) => x.key === key);
// An unwritten title shows the key as words, never `~` (ruling 9).
export const named = (r: Room) =>
  unwritten(r.title)
    ? r.key.replaceAll('_', ' ')
    : known.rooms.some((o) => o.key !== r.key && o.title === r.title)
      ? oneName(r.ref, known.files, known.story, known.rooms) // two rooms in the same words
      : r.title;
const down = (folder: string) =>
  `Build’s server has stopped. Start it in a terminal, then try again: bin/author.sh${folder}`;
/** Said wherever a write or a read meets a stopped author server; here, as this file imports no other of Build's.
 * Without a folder the command opens the world last open. */
export let DOWN = down('');
const silent = (folder: string) =>
  `Build’s server did not answer. If it has stopped, start it in a terminal: bin/author.sh${folder}`;
/** Said where a call got no answer at all: the server and its preview stopped, or this device lost its network. */
export let SILENT = silent('');
/** Whether `note` says either: it stands until the server answers. */
export const unheard = (note: string) => note === DOWN || note === SILENT;
/** The open world's `folder`, as the server names it (page.ts): the command's own. */
export const worldIn = (folder: string) =>
  void ([DOWN, SILENT] = [down(` ${folder}`), silent(` ${folder}`)]);
