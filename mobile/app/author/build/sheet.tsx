// The sheet stack's host (docs/system/book-ui.md#author-mode; design §5): the registry of sheet
// kinds, the frame with its breadcrumb and Back, and the scrolled body. Build.tsx owns the stack.
import { useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { focusTitle } from '../../book/title.ts';
import { motion, size, space, type } from '../../book/tokens.ts';
import { ink, type Builder } from './build.ts';
import { hint, note } from './note.tsx';
import { openSource } from './source.ts';
import { DOCK, usePane } from './pane.tsx';

const WORDS = { close: 'Back', grow: 'Full height', shut: 'Close' };
export { DOCK }; // pane.tsx's: where a sheet docks, and how wide

/** Sheet kinds by the id's head (`room:cellar` is `room` with `cellar`); `back`, the id Back shows
 * in this sheet's place instead of closing it (the Flow walk's trail); `file`, the source file its
 * foot names (the panel's source footer). */
export const sheets: Record<
  string,
  {
    title: (arg: string) => string;
    body: (arg: string) => ReactNode;
    back?: (arg: string) => string | undefined;
    file?: (arg: string) => string | undefined;
  }
> = {};
export const parts = (id: string) => {
  const [kind, arg = ''] = id.split(/:(.*)/);
  return [sheets[kind], arg] as const;
};
/** The id Back shows in place of the top sheet `id`, when its kind steps back. */
export const stepBack = (id: string) => {
  const [s, arg] = parts(id);
  return s?.back?.(arg);
};
/** Build.tsx hands in `swap`: the top sheet becomes `id`, the stack does not grow (Flow re-centring). */
export const stack = { swap: (_id: string) => {} };
/** The phone sheet's raise to full height (Frame sets both; docked, nothing); `on` while it is. */
export const raise = { full: () => {}, on: false };
const titled = (id: string) => {
  const [s, arg] = parts(id);
  return s?.title(arg) ?? id;
};

export const CONTROL = {
  minWidth: size.touch,
  minHeight: size.touch,
  justifyContent: 'center',
} as const;
// the current pick: Map's selected box, the action fill with its words in the background colour
const INSET = space.sm; // mutate-skip: layout only (the fill's inset)
const PICKED = { ...CONTROL, backgroundColor: ink('action'), paddingHorizontal: INSET };
/** The label of the act whose press is running: `run` names the Undo chip by it (roomedit.tsx). */
export let pressing = '';
// a long name (a file path) breaks where it would overflow the sheet, never past its edge (loka-hcnlh.68)
const WRAP = { wordBreak: 'break-word' } as object;
export const act = (
  label: string,
  run: () => void,
  expanded?: boolean,
  key = label,
  selected?: boolean,
  about?: string, // a field's schema description, beneath its name (form.tsx `about`)
) => {
  const name = (
    <Text key="n" style={{ ...type.control, ...WRAP, color: ink(selected ? 'bg' : 'action') }}>
      {label}
    </Text>
  );
  // one child without a description: tests and callers read `children.props` of a plain button
  return (
    <Pressable
      key={key}
      accessibilityRole="button"
      {...hint(label, about)}
      accessibilityState={
        expanded === undefined && selected === undefined
          ? undefined
          : {
              ...(expanded !== undefined && { expanded }),
              ...(selected !== undefined && { selected }),
            }
      }
      onPress={() => void ((pressing = label), run(), (pressing = ''))} // a write started later is unnamed
      style={selected ? PICKED : CONTROL}
    >
      {about ? [name, note(about)] : name}
    </Pressable>
  );
};

/** A control that cannot act yet, dim with why; pressable only given `run` (Add mechanic… turns one on). */
export const greyed = (
  label: string,
  why: string,
  key: string,
  run?: () => void,
  about?: string, // as `act`'s, beneath the reason
) => (
  <Pressable
    key={key}
    accessibilityRole="button"
    {...hint(`${label}, ${why}`, about)}
    accessibilityState={{ disabled: !run }}
    disabled={!run}
    onPress={run}
    style={CONTROL}
  >
    <Text style={{ ...type.control, color: ink('dim') }}>{label}</Text>
    <Text style={{ ...type.label, color: ink(run ? 'action' : 'dim') }}>{why}</Text>
    {note(about)}
  </Pressable>
);

const foot = (file?: string) => (file ? <Foot key="source" file={file} /> : null);
type Stack = { open: Builder; saved: (next: Builder) => void };
/** The source footer: the path, a button that opens it in the owner's editor; a refusal under it
 * until the next press. */
export function Foot({ file }: { file: string }) {
  const [note, say] = useState('');
  return (
    <View style={{ padding: space.md }} /* mutate-skip: layout */>
      {/* a path keeps its case: type.small, not act's small caps (catalogue, the sheet foot's path) */}
      <Pressable
        accessibilityRole="button"
        onPress={() => (say(''), void openSource({ file }).then(say))}
        style={CONTROL}
      >
        <Text style={{ ...type.small, color: ink('action') }}>{file}</Text>
      </Pressable>
      <Text aria-live="polite" style={{ ...type.small, color: ink('warning') }}>
        {note}
      </Text>
    </View>
  );
}
/** The open sheet, scrolled back to where it was when it is drawn again after a reload. */
export function Sheet({ open, saved }: Stack) {
  const scroller = useRef<ScrollView>(null); // one across renders: a body's rows redraw it
  // Restored on each size change till the first scroll, its own or the author's: a body loads its
  // rows after its first drawing. ponytail: a restore clamped short of the place by a part-loaded
  // body stops there; keep scrolling past such a scroll if a sheet loads in steps.
  const want = useRef(open.scroll);
  return (
    <ScrollView
      ref={scroller}
      // A sheet is card paper (§5).
      style={[StyleSheet.absoluteFill, { backgroundColor: ink('card') }]}
      onContentSizeChange={() =>
        want.current && scroller.current?.scrollTo({ y: want.current, animated: false })
      }
      onScroll={(e) => {
        want.current = undefined;
        saved({ ...open, scroll: e.nativeEvent.contentOffset.y });
      }}
    >
      {(([s, arg]) => (
        <>
          {s?.body(arg)}
          {foot(s?.file?.(arg))}
        </>
      ))(parts(open.sheets!.at(-1)!))}
    </ScrollView>
  );
}

let grabbed = NaN; // where a drag on the grip began
let dragged = false;
/** The phone sheet's grip: a drag up fills it, down halves it or from half closes it (as Back,
 * §5); a tap or key toggles the height. */
export function Grip({
  full,
  grow,
  back,
}: {
  full: boolean;
  grow: (full: boolean) => void;
  back: () => void;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={WORDS.grow}
      accessibilityState={{ expanded: full }}
      onPressIn={(e) => ((grabbed = e.nativeEvent.pageY), (dragged = false))}
      onPressOut={(e) => {
        const dy = e.nativeEvent.pageY - grabbed; // NaN from a key: not a drag
        if (Math.abs(dy) >= size.touch / 4)
          (dy < 0 || full ? grow(dy < 0) : back(), (dragged = true));
      }}
      onPress={() => dragged || grow(!full)}
      // RN-web's touchAction (untyped in RN): the browser must not take the drag as a scroll.
      style={{ ...CONTROL, alignSelf: 'center', ...({ touchAction: 'none' } as object) }}
    >
      <View
        style={{ width: size.touch, height: size.rule * 4, backgroundColor: ink('line') }} // mutate-skip: drawing
      />
    </Pressable>
  );
}

/** The sheet stack's frame: the breadcrumb, Back and the top sheet's title over its body. On a
 * phone it rises over the Book to half height, full on a drag up, modal; from DOCK.at it docks
 * beside the Book, which stays playable. It slides in, and cuts in under reduced motion (§5). */
export function Frame({ open, saved, back }: Stack & { back: () => void }) {
  const [ids, titles] = [open.sheets!, open.sheets!.map(titled)];
  const [docked, width, edge] = usePane(open.notebook !== undefined, ids.at(-1) === 'map');
  const [full, grow] = useState(false);
  [raise.full, raise.on] = [() => grow(true), full]; // docked, the sheet ignores full
  return (
    <View
      role="dialog"
      aria-modal={!docked}
      aria-label={titles.at(-1)}
      style={[
        { backgroundColor: ink('card'), borderColor: ink('line') },
        docked
          ? { width, borderLeftWidth: size.rule }
          : { ...FLOAT, height: full ? '100%' : '50%', borderTopWidth: size.rule },
        slide(docked ? 'side' : 'up'),
      ]}
    >
      {docked ? edge : <Grip full={full} grow={grow} back={back} />}
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md }}>
        {act(WORDS.close, back)}
        <Text style={{ ...type.small, color: ink('dim'), flexShrink: 1 }} /* mutate-skip: layout */>
          {titles.slice(0, -1).join(' › ')}
        </Text>
      </View>
      <Text
        key={ids.at(-1)} // a new top sheet mounts a new title, which takes the focus
        ref={focusTitle}
        {...({ tabIndex: -1 } as object)} // mutate-skip: any negative tabIndex is the same
        accessibilityRole="header"
        style={{ ...type.control, color: ink('fg'), paddingHorizontal: space.md }}
      >
        {titles.at(-1)}
      </Text>
      <View style={{ flex: 1 }} /* mutate-skip: layout */>
        <Sheet key={ids.at(-1)} open={open} saved={saved} /* a new top sheet starts at its top */ />
      </View>
    </View>
  );
}
type Column = Stack & { close: () => void; held: (inside: boolean) => void };
/** The notebook column (Wide layout): from DOCK.at, at the Book's left edge, not modal, never in the
 * stack; `Close` in Back's place, the header taking the focus as it opens. `open` holds only the
 * notebook, at the column's scroll. */
export function Column({ open, saved, close, held }: Column) {
  const title = titled(open.sheets![0]);
  return (
    <View
      role="region"
      aria-label={title}
      onFocus={() => held(true)} // React's focus events bubble: any control inside counts
      onBlur={() => held(false)}
      style={[
        { backgroundColor: ink('card'), borderColor: ink('line') },
        { width: DOCK.width, borderRightWidth: size.rule },
        slide('left'),
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.md }}>
        {act(WORDS.shut, close)}
      </View>
      <Text
        ref={focusTitle}
        {...({ tabIndex: -1 } as object)} // mutate-skip: any negative tabIndex is the same
        accessibilityRole="header"
        style={{ ...type.control, color: ink('fg'), paddingHorizontal: space.md }}
      >
        {title}
      </Text>
      <View style={{ flex: 1 }} /* mutate-skip: layout */>
        <Sheet open={open} saved={saved} />
      </View>
    </View>
  );
}
/** The slide in from the docked side; a cut under reduced motion. RN-web compiles keyframes only
 * in StyleSheet.create, not inline. */
const from = (transform: string) =>
  ({
    animationKeyframes: [{ from: { transform } }],
    animationDuration: `${motion.quick.duration}ms`,
  }) as object;
const SLIDE = StyleSheet.create({
  side: from('translateX(100%)'),
  up: from('translateY(100%)'),
  left: from('translateX(-100%)'),
});
const slide = (from: keyof typeof SLIDE) =>
  !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches && SLIDE[from];
const FLOAT = {
  position: 'absolute', // mutate-skip: layout
  left: 0, // mutate-skip: layout
  right: 0, // mutate-skip: layout
  bottom: 0, // mutate-skip: layout
  paddingBottom: 'env(safe-area-inset-bottom)' as never, // above the home bar (19.6)
} as const;
