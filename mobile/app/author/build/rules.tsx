// The Rules block (slice 5.3, the panel's blocks/Rules.tsx): Policy, Steps, Trigger and Check are one
// union picker told apart by their tag (`op`, `event`, `kind`), and every other union in the generic
// form is drawn by it too (form.tsx `field`). It offers only the branches the compiler takes in the
// sheet's kind (rules.ts `offered`), plus the one picked; a switch keeps the tag and the shared
// fields (generic.ts `picked`); a `wait` item gets the divider before the rules that run later (`later`).
// Labels are placeholders.
import { Text, View } from 'react-native';
import { branchOf, constraintOnly } from '../../../../kernel/ts/play/card.ts';
import { picked, resolve } from '../../../../kernel/ts/play/generic.ts';
import { offered } from '../../../../kernel/ts/play/rules.ts';
import { titles } from '../../../../kernel/ts/play/ui_schema.ts';
import { pickable, reachable } from '../../../../kernel/ts/play/world_card.ts';
import { size, space, type } from '../../book/tokens.ts';
import { ink } from './build.ts';
import { field } from './form.tsx';
import { id, set, type At, type Obj, type Step } from './formwrite.ts';
import { reveal } from './reveal.ts';
import { known } from './room.tsx';
import { row } from './roomedit.tsx';
import { act } from './sheet.tsx';

export const WORDS = {
  later: 'later rules',
  // an item's location picks by their `in` tag (loka-hcnlh.131, audit F5.4), not the engine's words
  in: {
    room: 'In a room',
    npc: 'Carried by a person',
    item: 'Inside an item',
    template: 'Copy source only',
  } as Record<string, string>,
};
const LATER = {
  marginTop: space.sm, // mutate-skip: layout
  marginLeft: space.md, // mutate-skip: layout; the rule starts at the item's name, the label at its picks
  paddingTop: space.sm, // mutate-skip: layout
  borderTopWidth: size.rule, // mutate-skip: layout
  borderStyle: 'dashed', // mutate-skip: layout
  borderColor: ink('dim'), // mutate-skip: layout
} as const;

/** The divider above a `wait` list item (form.tsx `array`): the steps after it run later. */
export const later = (at: At, path: Step[], value: unknown) =>
  (value as Obj | undefined)?.op === 'wait' ? (
    <View key={`later ${id(at, path)}`} style={LATER}>
      <Text style={{ ...type.label, color: ink('dim'), paddingLeft: space.md }}>{WORDS.later}</Text>
    </View>
  ) : null;

/** A branch switch's write; a required field it could not seed (no npc yet) is drawn open, not behind Add…. */
function switched(at: At, path: Step[], branch: Obj, v: unknown) {
  const req = (resolve(branch, at.defs, [])?.[0].required ?? []) as string[];
  for (const f of req) if (!Object.hasOwn(Object(v), f)) reveal(id(at, [...path, f]), true);
  set(at, path, v);
}

/** The fields `branch` fixes (required, one value: an `op`, a step's `type`), with those `at` hides: the
 * picker names them, so the form does not draw them again under it (loka-hcnlh.57). */
export function fixed(at: At, path: Step[], branch: Obj | undefined) {
  const [b] = resolve(branch, at.defs, []) ?? [{} as Obj];
  const props = (b.properties ?? {}) as Record<string, Obj>;
  const one = ((b.required ?? []) as string[]).filter((k) =>
    Object.hasOwn(props[k] ?? {}, 'const'),
  );
  return [...(at.hide ?? []), ...one.map((k) => id(at, [...path, k]))];
}

const ROOMED: unknown[] = ['entity_entered_room', 'rested'];
/** A union's branch picker, titled as the panel's: the branches offered and the one picked. */
export function picker(at: At, path: Step[], branches: Obj[], value: unknown) {
  const i = branchOf(branches, value);
  const tag = (b: Obj) => (b.properties as { in?: { const?: string } } | undefined)?.in?.const;
  const names = titles(branches, at.defs as never).map((n, j) => WORDS.in[tag(branches[j])!] ?? n);
  // a reference's first key from the story graph (the first room, npc…), never the item itself (an item in
  // itself): the file's name, or in an area bundle its entry's key (`items.<key>`)
  const area = /^areas\/[^/]+\.json$/.test(at.file);
  const self = area ? String(path[1]) : at.file.replace(/^.*\//, '').replace(/\.json$/, '');
  const keys = (f: string) =>
    (pickable([...path, f], reachable(known.nodes, known.story, at.file), {})?.keys ?? []).filter(
      (k) => k !== self,
    );
  const key = (f: string): string | undefined => keys(f)[0];
  const kind = (at.kind ?? '').replace(/s$/, ''); // the file's dir is its node kind plural (`reactions`)
  const start = (b: number) => {
    const v = picked(branches, b, value, at.defs, key);
    // these events need a `room` too, a rule the schema keeps on the reaction, not on the branch: the Book's
    // ponytail: a rule with a `zone` takes none; switched to one of these it is refused until Room is removed
    if (kind !== 'reaction' || !ROOMED.includes((v as Obj)?.event) || (v as Obj).room) return v;
    const here = keys('room').find((k) => k === known.here()) ?? key('room');
    return here ? { ...(v as Obj), room: here } : v;
  };
  return (
    <View key={`pick ${id(at, path)}`} style={row}>
      {names.map((n, j) =>
        j === i || offered(branches[j] as never, kind)
          ? act(
              n,
              () => switched(at, path, branches[j], start(j)),
              undefined,
              `branch ${j}`,
              j === i,
            )
          : null,
      )}
    </View>
  );
}

/** A union's branch picker, then the picked branch's own fields. */
export function rules(at: At, path: Step[], branches: Obj[], value: unknown) {
  if (constraintOnly(branches)) return null; // the compiler reports a missing or second subject
  const i = branchOf(branches, value);
  const hide = i >= 0 ? fixed(at, path, branches[i]) : [];
  return [
    picker(at, path, branches, value),
    i >= 0 ? field({ ...at, hide }, path, branches[i], value) : null,
  ];
}
