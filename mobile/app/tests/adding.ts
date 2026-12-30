// size: allow 326, one harness presses, answers and compiles for every adds_*.test.ts
// Presses every Add, every New and every Turn on of a page of a blank world, one at a time, answers what each asks
// with the first thing it offers, and compiles what was written: what the adds_*.test.ts files share.
import assert from 'node:assert/strict';
import { basename } from 'node:path';
import { test } from 'node:test';
import {
  blank, buttons, compiles, cursor, draw, files, fold, holding, label, open, page, press, refused, reload, settle, take, words,
} from './blankworld.ts'; // prettier-ignore

type Files = Map<string, string>;
/** A page to press on: `via` is the presses that led to it. */
type State = { files: Files; at: string; via: string[] };
type Option = { name: string; path: string[] };
export type Tried = {
  tried: string[];
  refused: [string, string][]; // with the compiler's or the page's words
  nothing: string[]; // pressed and answered, and still nothing written
  later: string[]; // greyed, with why
  astray: string[]; // drew new boxes for words, and the cursor is in none
};
const FOLD =
  /^(＋ Add to it|＋ Add something|Everything else|More…|Add…|Turn one on|Exits|Edit .*)$/;
const ADD = /^(＋|Add |New |No exit north|\W*Turn on)/;
// New world writes nothing in this world, but opens another: the one `blank` starts from
const NOT = /^(Cancel|Close|Back|Not now|Done|Delete|Remove|Move|Open|Copy|New world$)/;
/** What a field that asks is given, by the words beside it; else the first number that is not nothing. */
const TYPED: [RegExp, string][] = [
  [/^From/, '0'],
  [/key|name|word|phrase|sound|answer|ending|action/i, 'zed'],
];
const typed = (field: string) => TYPED.find(([is]) => is.test(field))?.[1] ?? '1';
const pressed = async (at?: string) => buttons(await draw(at));
const isField = (n: any) => !!n?.props?.onChangeText;
/** The boxes the page draws, by key: each, and those of words not written yet. */
const boxes = async () => {
  const all = (await draw()).filter(isField).map((n) => n.props.dataSet ?? {});
  const keys = (of: any[]): string[] => of.map((d) => d.box);
  return { all: keys(all), blank: keys(all.filter((d) => d.first === '')) };
};
/** One that stands open: a press would shut it, and its name may change with the value it says. */
const shuts = (n: any) => !!n.props.accessibilityState?.expanded;

/** Opens the folds `path` names, and `want` in the last; a fold still open is not shut. */
async function unfold(at: string, path: string[], want?: string) {
  for (const [i, name] of path.entries()) {
    const all = await pressed(at);
    const next = path[i + 1] ?? want;
    if (next && all.some((n) => label(n) === next)) continue;
    const button = all.find((n) => label(n) === name);
    if (!button) return false;
    await press(button);
  }
  return true;
}
const greyed = (all: any[]) =>
  all
    .filter((n) => n?.props?.accessibilityState?.disabled && !n.props.onPress)
    .map((n) => [n.props.children].flat().slice(0, 2).filter(Boolean).map(words).join(', '));

/** Every option of page `at`, in whichever fold it stands; `grey` takes the ones that cannot be pressed yet. */
async function options(s: State, grey: (name: string) => void): Promise<Option[]> {
  const found: Option[] = [];
  const done = new Set<string>();
  const folds: string[][] = [[]];
  const why = await open(s.files);
  if (why) throw new Error(`${s.at} is not tried: ${why}`);
  while (folds.length) {
    const path = folds.shift()!;
    const last = path.at(-1);
    if (last && done.has(last)) continue;
    fold();
    page.at = s.at;
    if (!(await unfold(s.at, path.slice(0, -1)))) continue;
    const before = new Set((last ? await pressed(s.at) : []).map(label));
    if (last) {
      done.add(last);
      if (!(await unfold(s.at, [last])) || page.at !== s.at) continue;
      greyed(await draw(s.at)).forEach((n) => grey(n));
    }
    for (const n of await pressed(s.at)) {
      const name = label(n);
      if (before.has(name)) continue;
      if (FOLD.test(name)) folds.push([...path, name]);
      else if ((/Add|Turn one on/.test(last ?? '') || ADD.test(name)) && !NOT.test(name))
        if (!found.some((o) => o.name === name)) found.push({ name, path });
    }
  }
  return found;
}
async function type(field: any, words: string) {
  field.props.onChangeText(words);
  field.props.onBlur?.({});
  await settle();
  await settle();
  if (wrote() || !/^Key$|say/.test(label(field))) return; // a list's or a map's own field has its Add beside it
  const all = await draw();
  const at = all.findIndex((n) => isField(n) && label(n) === label(field));
  const add = all.slice(at).find((n) => n?.props?.onPress && /^Add/.test(label(n)));
  if (add) await press(add);
}
/** Types `name` in the field `asked` speaks of, where one stands. */
async function named(asked: string, name = 'zed') {
  const field = (await draw()).find((n) => isField(n) && asked.includes(label(n)));
  field?.props.onChangeText(name);
  await settle();
  return !!field;
}
/** Presses `name`, and the first answer to each thing it then shows, until something is written, refused or held. */
async function choose(at: string, name: string) {
  let next = (await pressed(at)).find((n) => label(n) === name);
  for (let i = 0; next && i < 7; i++) {
    const all = await draw(at);
    const before = new Set(buttons(all).map(label));
    const fields = new Set(all.filter(isField).map(label));
    await press(next);
    const first = /^Type (?:the|its) .*first/.test(refused() ?? '');
    const now = await draw();
    if (first && (await named(refused()!))) {
      const again = label(next);
      next = (await pressed(at)).find((n) => label(n) === again);
      continue;
    }
    if (page.at !== at || wrote() || refused() || holding.length) return;
    const fresh = buttons(now).filter(
      (n) => !before.has(label(n)) && !NOT.test(label(n)) && !shuts(n),
    );
    const answers = fresh.filter((n) => !/ talk$/.test(n.key ?? '')); // a word of the page's sentence opens another field
    next = answers.find((n) => /^New /.test(label(n))) ?? answers[0] ?? fresh[0];
    const field = now.find((n) => isField(n) && !fields.has(label(n)));
    if (!next && field) return type(field, typed(label(field)));
  }
}
let writes: ReturnType<typeof take> = [];
const wrote = () => ((writes = [...writes, ...take()]), writes.some(([, status]) => status < 300));
const sign = (n: any) =>
  `${n.key ?? ''}|${n.props.onPress ? label(n) : n.props.accessibilityLabel}`;
const isNew = (n: any) => !!n.props.onPress && /^New /.test(label(n));
/** The first of an empty list: its line draws it whether or not the list waits for one. */
const isAdd = (n: any) => !!n.props.onPress && /^Add /.test(label(n));
/** What stands open below the note that says what is still needed, less what was there before and what was given. */
function openBelow(all: any[], base: Set<string>, given: Set<string>, past = false) {
  const from = all.findIndex((n) => /It still needs/.test(String(n?.props?.children ?? '')));
  let filled = false; // the picks under a field that has its answer would only change it
  return all.slice(Math.max(from, 0)).filter((n) => {
    if (!n?.props || /\.json$/.test(n.key)) return false;
    if (isField(n)) filled = !!(n.props.value ?? n.props.defaultValue);
    else if (!n.props.onPress || shuts(n) || (filled && !past && !/^Add/.test(label(n))))
      return false;
    if (given.has(sign(n)) || (base.has(sign(n)) && !isNew(n) && !isAdd(n))) return false;
    return isField(n) ? !filled : !n.props.accessibilityState?.selected && !NOT.test(label(n));
  });
}
/** Gives what an Add that waits still needs: a new thing where one can be made there, else the first offered. */
async function answer(name: string) {
  if (!holding.length) return;
  const held = holding.splice(0);
  const base = new Set((await draw()).filter((n) => n?.props).map(sign));
  holding.push(...held);
  const given = new Set<string>();
  for (let i = 0; i < 60 && holding.length; i++) {
    const all = await draw();
    const below = openBelow(all, base, given);
    const open = below.length ? below : openBelow(all, base, given, true); // a pick may stand after a field
    const next = open.find(isNew) ?? open.find((n) => label(n) !== 'Add…') ?? open[0]; // Add… may go on for ever
    if (!next) return;
    given.add(sign(next));
    const lacked = JSON.stringify(holding[0]!.lacks);
    if (isField(next)) {
      await type(next, /Gear/.test(name) ? 'head' : typed(label(next)));
      if (JSON.stringify(holding[0]?.lacks) === lacked) next.props.onChangeText(''); // a name of nothing there: its picks stand again
    } else {
      await press(next);
      const asked = refused() ?? '';
      const again = label(next);
      if (/^Type the .*first/.test(asked) && (await named(asked)))
        await press(buttons(await draw()).find((n) => label(n) === again));
    }
    // a step on: what one thing was given may be the answer to the next, and a list may want another entry
    if (JSON.stringify(holding[0]?.lacks) !== lacked)
      for (const g of given) {
        const [key, name] = g.split('|');
        if (key === name || (/few/.test(JSON.stringify(holding[0]?.lacks)) && /^item /.test(g)))
          given.delete(g);
      }
    wrote();
  }
}
const kindOf = (id: string) => {
  const file = id.slice(id.indexOf(':') + 1);
  if (!id.startsWith('def:')) return id.split(':')[0]!;
  return file.includes('/') ? file.split('/').at(-2)! : basename(file, '.json');
};
const plain = (s: string) => s.replace(/\d+/g, '#').replace(/“[^”]*”/g, '“”');

/** Tries every option of `starts` whose name `only` takes, and those of each page one leads to while it is under
 * `depth` presses. An option of the same words on a page of the same kind is tried once. */
export async function adds(was: Files, starts: string[], depth = 1, only = /./): Promise<Tried> {
  const out: Tried = { tried: [], refused: [], nothing: [], later: [], astray: [] };
  const later = new Set<string>();
  const seen = new Set<string>();
  const states: State[] = starts.map((at) => ({ files: was, at, via: [] }));
  for (const s of states)
    for (const o of await options(s, (n) => later.add(`${kindOf(s.at)}: ${plain(n)}`))) {
      const name = `${kindOf(s.at)}: ${o.name}`;
      if (seen.has(plain(name))) continue;
      seen.add(plain(name));
      if (!s.via.length && !only.test(name)) continue;
      const via = [...s.via, plain(name)];
      const said = via.join(' > ');
      await open(s.files);
      page.at = s.at;
      await unfold(s.at, o.path, o.name);
      take();
      writes = [];
      const [were, before] = [await boxes(), cursor()];
      await choose(s.at, o.name);
      const now = await boxes();
      const made = now.blank.filter((b) => !were.blank.includes(b));
      const lost = cursor() !== before && !now.all.includes(cursor()!); // to a box not drawn
      if (lost || (made.length && !made.includes(cursor()!))) out.astray.push(said);
      await answer(o.name);
      out.tried.push(said);
      if (!wrote() || holding.length) {
        out.nothing.push(said);
        continue;
      }
      const why = (await compiles()) || refused();
      if (why) out.refused.push([said, why.split('\n').slice(0, 2).join(' ')]);
      else if (via.length < depth) states.push({ files: files(), at: page.at, via });
    }
  out.later = [...later];
  return out;
}
/** New `kind` on the contents, as a builder presses it. */
async function makes(kind: string) {
  const is = (n: any) => label(n).replace(/^\W+/, '').toLowerCase() === `new ${kind}`;
  let button = (await pressed('contents')).find(is);
  if (!button) await unfold('contents', ['＋ Add something']);
  button ??= (await pressed('contents')).find(is);
  await press(button);
  if (await named(`${kind} name`, kind)) await press((await pressed('contents')).find(is));
  const why = await compiles();
  if (why) throw new Error(`New ${kind}: ${why}`);
  await reload();
}
/** A blank world with one of each thing an Add can name in it, each made as a builder makes it. */
export async function peopled() {
  assert.equal(await open(await blank()), ''); // a compile that times out, by name
  for (const kind of ['person', 'item', 'pool', 'fact', 'room', 'area', 'topic']) await makes(kind);
  return files();
}

const t = { prose: '~' };
/** A blank world with an area in one file, a person and an item of its, and a template. */
async function bundled() {
  const mug = { keywords: ['mug'], name: t, room_line: t, description: t, location: { in: 'room', room: 'green' } }; // prettier-ignore
  const smith = { keywords: ['smith'], name: t, room_line: t, description: t, room: 'green' };
  const green = { name: t, description: t, exits: {} };
  return new Map([
    ...(await blank()),
    ['areas/village.json', JSON.stringify({ rooms: { green }, npcs: { smith }, items: { mug } })],
    ['layout.json', JSON.stringify([{ room: 'start', x: 0, y: 0, z: 0 }, { room: 'green', x: 5, y: 0, z: 0 }])],
    ['npcs/wild.json', JSON.stringify({ abstract: true, name: t })],
  ]); // prettier-ignore
}
let begun: Promise<Files> | undefined; // New world makes the one folder once
/** A blank world whose cartridge.json is changed by `edit`. */
const kept = async (edit: (cart: any) => void) => {
  const was = new Map(await (begun ??= blank()));
  const cart = JSON.parse(was.get('cartridge.json')!);
  edit(cart);
  return was.set('cartridge.json', JSON.stringify(cart));
};
/** A blank world with an action, `edit` made to it and to cartridge.json. */
const acting = async (edit: (action: any, cart: any) => void) => {
  await open(await kept((c) => (c.requires.capabilities.schedule = 1)));
  await makes('action');
  const was = files();
  const key = [...was.keys()].find((f) => f.startsWith('actions/'))!;
  const [action, cart] = [key, 'cartridge.json'].map((f) => JSON.parse(was.get(f)!));
  edit(action, cart);
  was.delete(key); // its number goes by what this process made before
  return was
    .set('actions/hum.json', JSON.stringify(action))
    .set('cartridge.json', JSON.stringify(cart));
};
const own = { start: 0, units_per_hour: 100, hours_per_day: 10, subdivisions_per_hour: 10 };
const WORLDS = {
  blank,
  peopled,
  bundled,
  'ten hours a day': () =>
    kept((c) => {
      c.calendar = own;
      Object.assign(c.requires.capabilities, { calendar: 1, schedule: 1 });
    }),
  clocked: () => acting((_, c) => (c.time_policy = { profile: 'real_elapsed', rate: 50 })),
  'action takes time': () => acting((a) => (a.duration = 60)),
  'nothing can be held': () => kept((c) => delete c.requires.capabilities.containment),
};
/** Nothing to write in: a transport's page opens at its guess (contents.tsx), the other two at a pick. */
const BOXLESS = ['contents: New transport', 'contents: New spawn', 'contents: New quest > quest: Rule that starts it']; // prettier-ignore
/** Breaks: an Add, a New or a Turn on that writes what the compiler refuses, so the world stops; or that draws a box for
 * words and leaves the cursor on the press, so what is typed next is lost. `cannot` lists by name what this presses and
 * cannot finish, finds greyed or knows to be refused, each with why: one more or fewer fails. */
export const guard = (
  world: keyof typeof WORLDS,
  starts: string[],
  cannot: Record<string, string> = {},
  only = /./,
  depth = 1,
) =>
  test(`every Add of ${starts.join(', ')} in a ${world} world leaves a world that runs: ${only}`, async () => {
    const got = await adds(await WORLDS[world](), starts, depth, only);
    assert.ok(got.tried.length, 'nothing was pressed');
    const astray = got.astray.filter((name) => !BOXLESS.includes(name));
    assert.deepEqual(astray, []);
    assert.deepEqual(
      got.refused.filter(([name]) => !(name in cannot)),
      [],
    );
    const left = [...got.nothing, ...got.later, ...got.refused.map(([name]) => name)];
    assert.deepEqual(left.sort(), Object.keys(cannot).sort());
  });
