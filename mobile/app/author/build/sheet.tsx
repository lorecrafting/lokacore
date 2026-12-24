// The sheet stack's host (docs/system/book-ui.md#author-mode; design §5): the registry of sheet
// kinds, the frame with its one way back, and the scrolled body. Build.tsx owns the stack.
import { cloneElement, useRef, useState, type ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { motion, size, space, type } from '../../book/tokens.ts';
import { ink, PLACES, ROW, type Builder, sheets } from './build.ts';
import { act, greyed, main, pressing, rare, tabbed } from './act.tsx';
import { openSource } from './source.ts';
import { CONTROL, INSET, PANE } from './pane.tsx';

const WORDS = { back: (to: string) => `Back to ${to}`, page: 'Page', shut: 'Close' };
export { act, greyed, main, pressing, rare, tabbed };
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
  return s?.title(arg) ?? id;
};

const foot = (file?: string) => (file ? <Foot key="source" file={file} /> : null);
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
        <Text style={{ ...type.small, color: ink('dim') }}>{file}</Text>
      </Pressable>
      <Text aria-live="polite" style={{ ...type.small, color: ink('warning') }}>
        {note}
      </Text>
    </View>
  );
}
type Shown = { id: string; y?: number; scrolled: (y: number) => void };
/** Sheet `id`, scrolled back to `y` when it is drawn again, after a reload or a sheet over it closed. */
export function Sheet({ id, y, scrolled }: Shown) {
  const scroller = useRef<ScrollView>(null); // one across renders: a body's rows redraw it
  // Restored on each size change, its body's or its own, till the author's own scroll or press (a control must not
  // move under a finger): a body loads its rows in steps, and one part loaded stops the restore short.
  const want = useRef(y);
  const theirs = () => void (want.current = undefined);
  const restore = () =>
    want.current && scroller.current?.scrollTo({ y: want.current, animated: false });
  const [s, arg] = parts(id);
  return (
    <ScrollView
      ref={scroller}
      // A sheet is card paper (§5).
      style={[StyleSheet.absoluteFill, { backgroundColor: ink('card') }]}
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
      {s?.body(arg)}
      {foot(s?.file?.(arg))}
    </ScrollView>
  );
}
const FILL = { flexGrow: 1 }; // mutate-skip: layout

type Framed = {
  ids: string[]; // bottom first
  at?: Builder['at'];
  wide: boolean;
  scrolled: (id: string, y: number) => void;
  back: () => void;
  close: () => void;
  foot?: ReactNode; // under the sheet, out of its scroll
};
const called = (id: string) => TABS[id] ?? titled(id);
/** The one way back, and `Close` where it does not already lead to the page. */
const way = (under: string, back: () => void, close?: () => void) => (
  <View style={HEAD}>
    {cloneElement(tabbed(`‹ ${under}`, back, undefined, undefined, 'back'), {
      accessibilityLabel: WORDS.back(under),
    } as object)}
    {close && tabbed(WORDS.shut, close)}
  </View>
);
/** A new title takes the focus, and scrolls nothing: it rises from under the window, which would follow it. */
const arrive = (title: unknown) => (title as HTMLElement | null)?.focus?.({ preventScroll: true });
/** The title, with its sheet's controls beside it; a place's that says no more than its tab is only heard. */
function titling(id: string, title: string, wide: boolean) {
  const place = PLACES.includes(id);
  const plain = TABS[id] === title;
  const controls = parts(id)[0]?.controls?.();
  return (
    <View style={{ ...HEAD, ...(place && !plain && { minHeight: ROW }) }}>
      <Text
        key={id} // a new top sheet mounts a new title, which takes the focus; a place beside the page leaves it on its tab
        ref={wide && place ? undefined : arrive}
        {...({ tabIndex: -1 } as object)} // mutate-skip: any negative tabIndex is the same
        accessibilityRole="header"
        style={
          plain ? UNSEEN : { ...type.sectionTitle, color: ink('fg'), flexShrink: controls ? 0 : 1 }
        }
      >
        {title}
      </Text>
      {controls}
    </View>
  );
}
/** The pane (book-ui.md, Page and pane): the top sheet under one way back, which names where it goes. Wide, it is
 * always there beside the page, which stays playable; on a phone it covers the page, modal, and rises into
 * place (a cut under reduced motion). `Close` stands only where Back does not already lead to the page. */
export function Frame({ ids, at, wide, scrolled, back, close, foot }: Framed) {
  const id = ids.at(-1)!;
  const under = stepBack(id) ?? ids.at(-2); // a walk steps back along its trail first
  const to = under ? called(under) : WORDS.page;
  const place = PLACES.includes(id);
  const title = titled(id);
  return (
    <View
      role={wide && place ? 'region' : 'dialog'}
      aria-modal={wide ? undefined : true}
      aria-label={called(id)}
      style={[
        { backgroundColor: ink('card'), borderColor: ink('line') },
        wide ? { flex: 1, minWidth: PANE, borderLeftWidth: size.rule } : COVER,
        !wide && rise(),
      ]}
    >
      {way(to, back, under ? close : undefined)}
      {titling(id, title, wide)}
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
/** The places by the names on their tabs: what Back and a screen reader call them, whatever their titles add. */
export const TABS: Record<string, string> = {};
const UNSEEN = {
  position: 'absolute',
  width: size.unseen,
  height: size.unseen,
  overflow: 'hidden',
} as const;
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
