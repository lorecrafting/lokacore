// The sheet stack's host (docs/system/book-ui.md#author-mode; design §5): the registry of sheet
// kinds, the frame with its one way back, and the scrolled body. Build.tsx owns the stack.
import { cloneElement, useRef, useState, type ReactElement, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { buildType, motion, size, space } from '../../book/tokens.ts';
import { ahead } from './focus.ts';
import { ink, isPage, PLACES, ROW, TOOLS, type Builder, sheets } from './build.ts';
import { act, greyed, main, pressing, rare, tabbed, unless } from './act.tsx';
import { openSource } from './source.ts';
import { CONTROL, INSET, PANE } from './pane.tsx';
import { known } from './known.ts';
import { remeasure } from './refused.tsx';
import { GROWS } from './arrive.ts';

const LATE = 500; // ms
const WORDS = { back: (to: string) => `Back to ${to}`, shut: 'Close', loading: 'Loading…' };
export { act, greyed, main, pressing, rare, tabbed, unless };
export { CONTROL }; // pane.tsx's: a control's touch target

export { sheets } from './build.ts';
export const parts = (id: string) => {
  const [kind, arg = ''] = id.split(/:(.*)/);
  return [sheets[kind], arg] as const;
};
/** The id Back shows in place of the top sheet `id`, when its kind steps back. */
export const stepBack = (id: string) => {
  const [s, arg] = parts(id);
  return s?.back?.(arg);
};
/** Build.tsx hands in `swap`: the top sheet becomes `id`, the stack does not grow (a jump: Find,
 * Referred to by, a palette pick; the Flow walk re-centring). */
export const stack = { swap: (_id: string) => {} };
const titled = (id: string) => {
  const [s, arg] = parts(id);
  if (arg && !known.story && !known.failed) return ''; // only its key is known: nothing to call it yet
  return s?.title(arg) ?? id;
};

/** A thing's file, among what is rare on its page: the path, a button that opens it in the owner's editor; a refusal under it
 * until the next press. */
export function Foot({ file }: { file: string }) {
  const [note, say] = useState('');
  return (
    <View style={{ padding: space.md }} /* mutate-skip: layout */>
      {/* a path keeps its case: buildType.note, not act's small caps (catalogue, the sheet foot's path) */}
      <Pressable
        accessibilityRole="button"
        onPress={() => (say(''), void openSource({ file }).then(say))}
        style={CONTROL}
      >
        <Text style={{ ...buildType.note, color: ink('dim') }}>For a programmer: {file}</Text>
      </Pressable>
      <Text aria-live="polite" style={{ ...buildType.note, color: ink('warning') }}>
        {note}
      </Text>
    </View>
  );
}
/** A page of Build's is the Book's paper; a list or a tool beside it is card (§5). */
const paper = (id: string) => ink(isPage(id) ? 'bg' : 'card');
type Shown = { id: string; y?: number; scrolled: (y: number) => void };
/** Sheet `id`, scrolled back to `y` when it is drawn again, after a reload or a sheet over it closed. Its
 * kind line stays with the title over it, however long the page. */
export function Sheet({ id, y, scrolled }: Shown) {
  const scroller = useRef<ScrollView>(null); // one across renders: a body's rows redraw it
  // Restored on each size change, its body's or its own, till the author's own scroll or press (a control must not
  // move under a finger): a body loads its rows in steps, and one part loaded stops the restore short.
  const want = useRef(y);
  const theirs = () => void (want.current = undefined);
  const restore = () =>
    want.current && (scroller.current?.scrollTo({ y: want.current, animated: false }), remeasure());
  const [s, arg] = parts(id);
  const drawn = s?.body(arg);
  const head = all(drawn).find((x) => x?.key === 'inspected');
  const body = less(drawn, head);
  return (
    <>
      {head && <View style={[INSET, { backgroundColor: paper(id) }]}>{head}</View>}
      <ScrollView
        ref={scroller}
        style={{ flex: 1, backgroundColor: paper(id), ...CLEAR, ...(want.current ? STILL : null) }}
        contentContainerStyle={s?.bleeds ? FILL : INSET}
        onContentSizeChange={restore}
        onLayout={restore}
        {...({
          onWheel: theirs,
          onTouchStart: theirs,
          onMouseDown: theirs,
          onKeyDown: theirs,
        } as object)}
        onScroll={(e) => {
          const now = e.nativeEvent.contentOffset.y;
          if (want.current && now <= want.current) return; // the restore's own, whole or cut short
          theirs();
          scrolled(now);
        }}
      >
        {isPage(id) ? page(body) : body}
      </ScrollView>
    </>
  );
}
// While a place is being gone back to, the browser does not keep a line in view by scrolling as rows load over it: that
// would pass for the author's own scroll, and leave the page further down (loka-pi0di).
const STILL = { overflowAnchor: 'none' } as object;
const all = (n: ReactNode) => [n].flat(9) as (ReactElement | undefined)[];
/** `n` without `head`, each other part in its place. */
const less = (n: ReactNode, head: ReactNode): ReactNode =>
  Array.isArray(n) ? n.map((x) => less(x, head)) : head && n === head ? null : n;
const FILL = { flexGrow: 1 }; // mutate-skip: layout
// what takes the focus stops short of what stays over the page: a rule's title, Project's foot
const CLEAR = {
  scrollPaddingTop: size.touch * 1.5,
  scrollPaddingBottom: size.touch * 1.5,
} as object;
/** Whether a page's file is still being read: a part of it is undefined yet, and no other stands but a refusal. */
const waits = (n: ReactNode) =>
  all(n).includes(undefined) && !all(n).some((e) => e && e.key !== 'said');
/** A page's body, or under its head that it loads. */
const page = (body: ReactNode) => (
  <View {...GROWS}>
    {waits(body)
      ? [
          body,
          <Text key="loading" testID="loka-loading" style={WAITS}>
            {WORDS.loading}
          </Text>,
        ]
      : body}
  </View>
);
/** Said only of a wait long enough to see (half a second): a page read sooner flashes no word. */
const WAITS = [
  { ...buildType.note, color: ink('dim'), textAlign: 'center' as const },
  StyleSheet.create({
    late: {
      animationKeyframes: [{ from: { opacity: 0 }, to: { opacity: 0 } }],
      animationDuration: `${LATE}ms`,
    } as object,
  }).late,
];

type Framed = {
  id: string; // the sheet it shows
  under?: string; // the sheet Back shows again, else the Book's page
  page: string; // the Book's page, by name
  at?: Builder['at'];
  wide?: 'over' | 'beside'; // the Book's page, on a wide window
  scrolled: (id: string, y: number) => void;
  back: () => void;
  close: () => void;
  foot?: ReactNode; // under the sheet, out of its scroll
};
export const called = (id: string) => TABS[id] ?? titled(id);
/** The one way back, and `Close`, straight to the page. */
const way = (under: string, back: () => void, close: () => void) => (
  <View style={{ ...HEAD, flexWrap: 'nowrap' }} /* mutate-skip: layout */>
    <View
      style={{
        flexShrink: 1,
      }} /* mutate-skip: layout; a long name is cut short, and Close keeps its place */
    >
      {cloneElement(tabbed(`‹ ${under}`, back, undefined, undefined, 'back'), {
        accessibilityLabel: WORDS.back(under),
      } as object)}
    </View>
    {tabbed(WORDS.shut, close)}
  </View>
);
/** What stands beside the page goes back nowhere: it shuts. */
const shutting = (back: () => void) => <View style={HEAD}>{tabbed(WORDS.shut, back)}</View>;
/** A new title takes the focus, unless its first box is to; and scrolls nothing: it rises from under the window, which would follow it. */
const arrive = (title: unknown) => {
  if (!ahead()) (title as HTMLElement | null)?.focus?.({ preventScroll: true });
};
/** The title, with its sheet's controls beside it; a place's that says no more than its tab is only heard. */
function titling(id: string, title: string, beside: boolean) {
  const place = PLACES.includes(id);
  const [s, arg] = parts(id);
  const heads = !!s?.heads?.(arg);
  const plain = heads || (beside && TOOLS.includes(id)) || TABS[id] === title;
  const controls = s?.controls?.();
  return (
    <View
      style={{
        ...HEAD,
        ...(place && !plain && { minHeight: ROW }),
        ...(!place && { justifyContent: 'center' }),
        ...(heads && { paddingBottom: 0 }), // its own title stands where another page's does
      }}
    >
      <Text
        key={id} // a new top sheet mounts a new title, which takes the focus; a place beside the page leaves it on its tab
        ref={beside && place ? undefined : arrive}
        {...({ tabIndex: -1 } as object)} // mutate-skip: any negative tabIndex is the same
        accessibilityRole="header"
        style={
          plain
            ? UNSEEN
            : !place
              ? TITLE
              : { ...buildType.paneTitle, color: ink('fg'), flexShrink: controls ? 0 : 1 }
        }
      >
        {title}
      </Text>
      {controls}
    </View>
  );
}
/** The frame of an open sheet (book-ui.md, Page and pane), under one way back, which names where it goes. On a wide window
 * a page of Build's stands in the Book's place, and a list or a tool beside it, with the Book still playable; on a phone
 * either covers it, modal, and rises into place (a cut under reduced motion). `Close` stands on each, always
 * in one place (loka-mgcff.27). */
export function Frame({ id, under: sheet, page, at, wide, scrolled, back, close, foot }: Framed) {
  const under = stepBack(id) ?? sheet; // a walk steps back along its trail first
  const title = titled(id);
  const beside = wide === 'beside';
  return (
    <View
      role={beside && PLACES.includes(id) ? 'region' : 'dialog'}
      aria-modal={wide ? undefined : true}
      aria-label={called(id)}
      {...({ dataSet: { spot: id } } as object)} // a refusal of a press in it stands in it (refused.tsx)
      style={[
        { backgroundColor: paper(id), borderColor: ink('line') },
        beside ? BESIDE : COVER,
        !wide && rise(),
      ]}
    >
      {beside && !under ? shutting(back) : way(under ? called(under) : page, back, close)}
      {titling(id, title, beside)}
      <View style={{ flex: 1 }} /* mutate-skip: layout */>
        <Sheet
          key={id} // its own scroll
          id={id}
          y={at?.[id]}
          scrolled={(y) => scrolled(id, y)}
        />
      </View>
      {foot}
    </View>
  );
}
const BESIDE = { flex: 1, minWidth: PANE, borderLeftWidth: size.rule } as const;
/** The places by the names on their tabs: what Back and a screen reader call them, whatever their titles add. */
export const TABS: Record<string, string> = {};
// as the Book's own; no ring: it takes the focus to be read out, and does nothing pressed
const TITLE = {
  ...buildType.title,
  ...{ color: ink('fg'), textAlign: 'center', flexShrink: 1 },
  outlineStyle: 'none',
} as object;
const UNSEEN = {
  position: 'absolute',
  width: size.unseen,
  height: size.unseen,
  overflow: 'hidden',
  outlineStyle: 'none', // it takes the focus, to be heard
} as object;
const HEAD = {
  flexDirection: 'row',
  flexWrap: 'wrap',
  alignItems: 'center',
  justifyContent: 'space-between',
  gap: space.md,
  paddingHorizontal: space.page,
  paddingBottom: space.xs, // the title's focus ring
} as const;
/** RN-web compiles keyframes only in StyleSheet.create, not inline. */
const SLIDE = StyleSheet.create({
  up: {
    animationKeyframes: [{ from: { transform: 'translateY(100%)' } }],
    animationDuration: `${motion.quick.duration}ms`,
  } as object,
});
const rise = () => !globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches && SLIDE.up;
const COVER = {
  position: 'absolute', // mutate-skip: layout, the page's whole room
  inset: 0,
  paddingBottom: 'env(safe-area-inset-bottom)' as never, // above the home bar (19.6)
} as const;
