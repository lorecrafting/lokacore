// The book's page shell and its shared controls (the room page: Body.tsx; the Contents sections:
// sections.tsx; the thing page: Menu.tsx; the title's arriving focus: title.ts).
// Each is only drawing; what a tap does is passed in by Book.tsx.
import { type ComponentProps, type ReactNode, useEffect, useRef, useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { staysPut, Text } from './Text.tsx';
import type { GameView } from '../../packages/game-view/session.ts';
import { InkText, Reanimated, useAnimatedStyle } from './fade.ts';
import { LevelWash } from './LevelWash.tsx';
import { plain, type Pool } from './model.ts';
import { useDrying, useInk, usePress, useThin } from './press.ts';
import { tapSpace } from './reading.ts';
import { usePalette, useType, type Palette } from './palette.ts';
import { motion, opacity, size, space } from './tokens.ts';
import { useTitleFocus } from './title.ts';
import { LABEL } from './labels.ts';
export { useTitleFocus };

type Say = (key: string) => string;
export type { Thing } from './model.ts';

// Tones are projected by the kernel from the cartridge's band table.
export const band = (c: Palette, tone: Pool['tone']): string =>
  ({ normal: c.fg, warning: c.warning, danger: c.danger })[tone];

// Exposed as disabled, still pressable. Web: aria-disabled by hand; as a prop RN web also sets the
// native `disabled`, which drops the press.
export const refusedProps = (hint: string) => ({
  accessibilityRole: 'button' as const,
  ref: (n: unknown) => (n as Element | null)?.setAttribute?.('aria-disabled', 'true'),
  accessibilityHint: hint || undefined,
  accessibilityState: { disabled: true },
});
/**
 * A text pressable with its own touch-high box: no other press's box meets it (BOOK-UI-COMPONENTS.md,
 * Where each fact lives).
 * - Use: entity lines, verb lines, the room title, the status position.
 * - Rules: a line in a run brings half of `tapSpace` above it and half below. Pressed, its ink thins at `opacity.press`, whatever colours the words inside it hold (a
 *   nested Text cannot animate on native); no haptic unless `pulse` says (on commit), none refused and no thinning.
 * - Story: VerbLine.stories.tsx
 */
export function Tap(p: {
  label: string;
  onPress: () => void;
  children: ReactNode;
  shrink?: boolean; // may give up width in a row, down to a touch (the status position truncates)
  flush?: boolean; // no space of its own past the touch height (the room title)
  refused?: string; // an unavailable line (book-ui.md, Unavailable actions): disabled yet pressable, this its hint
  pulse?: 'selection'; // the entity line's press
}) {
  const press = usePress(p.refused === undefined ? p.pulse : undefined);
  const ink = useThin(press, p.refused !== undefined);
  const line = useType().body.lineHeight;
  const shrink = p.shrink && { flexShrink: 1, minWidth: size.touch, alignItems: 'center' as const };
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={p.label}
      {...(p.refused === undefined ? {} : refusedProps(p.refused))}
      onPress={press.commit(p.onPress)}
      {...press.handlers}
      style={{
        minHeight: size.touch,
        justifyContent: 'center',
        paddingVertical: p.flush ? 0 : tapSpace(line) / 2,
        ...shrink,
      }}
    >
      <Reanimated.View style={[p.shrink && { maxWidth: '100%' }, ink]}>
        {p.children}
      </Reanimated.View>
    </Pressable>
  );
}

/**
 * Local navigation that is not an offered action (Leave, Back to ..., Close, Got it, Start over).
 * - Use: PageFoot returns and local buttons.
 * - Rules: Start over is a Control wherever it appears: its confirmation carries the weight, never
 *   `action` or `danger`. `onInk` sets the label in `bg` on an ink fill. An ink press on press-in, a
 *   selection haptic on commit.
 * - States: enabled; disabled.
 * - Story: Control.stories.tsx
 */
export function Control(p: {
  label: Extract<(typeof LABEL)[keyof typeof LABEL], string>;
  onPress: () => void;
  disabled?: boolean;
  onInk?: true;
}) {
  const { label, onPress, disabled, onInk } = p;
  const c = usePalette();
  const t = useType();
  const press = usePress('selection');
  const ink = useInk(press, disabled ? c.dim : onInk ? c.bg : c.fg, onInk ? c.dim : c.action);
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled} // also sets accessibilityState.disabled (aria-disabled on web)
      onPress={press.commit(onPress)}
      {...press.handlers}
      style={{
        minHeight: size.touch,
        minWidth: size.touch,
        justifyContent: 'center',
        alignItems: 'center',
        paddingHorizontal: space.md,
        opacity: disabled ? opacity.disabled : 1,
      }}
    >
      <InkText style={[t.control, ink]}>{label}</InkText>
    </Pressable>
  );
}

type PageProps = {
  title?: string;
  fixedTitle?: boolean;
  onTitlePress?: () => void;
  scrollToEnd?: boolean;
  centred?: boolean; // centres the blocks vertically: the save error, the chapter card
  fills?: boolean; // the content fills the page, so a block's `marginTop: 'auto'` stands it low: Contents
  low?: boolean; // the title and blocks stand at the bottom, the newest line just above what is under them: a fight's dock
  over?: ReactNode; // laid over the scroll, which keeps its place under it: the dock's open list
  paperless?: boolean; // its owner paints the paper, with something on it under the ink
  foot?: ReactNode;
  strip?: ReactNode; // fixed under the scroll, above the foot: the Combat hotbar or dock
  children: ReactNode;
};

/**
 * One shell for every page: the title, the blocks, and the PageFoot.
 * - Use: every page.
 * - Rules: a run of rows of one kind is one block; a heading is its own block. The title is the
 *   page header with the arriving focus; without one, the first block takes it. The room's fixed
 *   title is the only pressable title. The title is `pageTitle`, scaled with the Reading size: centred
 *   when fixed (the room), left-aligned on every other page. A page that grows at the end follows
 *   its end while the reader is there (within `size.touch`); a reader scrolled up stays put until
 *   they press anywhere on the page, which follows its own result.
 * - States: scrolling title; fixed title; no title; centred (no game behind it); filled (Contents:
 *   its lines stand low); low (a fight's log over its dock); a list over the scroll.
 * - Story: Page.stories.tsx
 */
export function Page(p: PageProps) {
  const c = usePalette();
  const scroll = useRef<ScrollView>(null);
  const { laid, track, grown, press } = useFollow();
  const toEnd = () => scroll.current?.scrollToEnd({ animated: false });
  const title = p.title !== undefined && (
    <Title title={p.title} fixed={p.fixedTitle} onPress={p.onTitlePress} />
  );
  return (
    <View
      style={{ flex: 1, backgroundColor: p.paperless ? undefined : c.bg }}
      onStartShouldSetResponderCapture={press}
    >
      <LevelWash />
      {p.fixedTitle && <View style={fixedBar}>{title}</View>}
      <View style={{ flex: 1 }}>
        <ScrollView
          ref={scroll}
          style={{ flex: 1 }}
          contentContainerStyle={blocks(p)}
          onContentSizeChange={(_, h) => p.scrollToEnd && grown(h) && toEnd()}
          onLayout={(e) => laid(e.nativeEvent.layout.height) && p.scrollToEnd && toEnd()} // a line arriving in the foot shortens the view
          scrollEventThrottle={motion.quick.duration} // web sends one onScroll without it
          onScroll={track}
          onScrollEndDrag={track} // a sampled scroll can miss where it stopped
          onMomentumScrollEnd={track}
        >
          {!p.fixedTitle && title}
          {p.children}
        </ScrollView>
        {p.over}
      </View>
      {p.strip}
      {p.foot && <PageFoot>{p.foot}</PageFoot>}
    </View>
  );
}

const blocks = (p: PageProps) => ({
  padding: space.page,
  ...(p.fixedTitle && { paddingTop: space.xs }), // the title's own space.md below it, then this: 12 to the description
  gap: space.xl,
  ...((p.centred || p.fills || p.low) && { flexGrow: 1 }),
  ...(p.centred && { justifyContent: 'center' as const }),
  ...(p.low && { justifyContent: 'flex-end' as const, paddingBottom: space.md }),
});

// A reader scrolled up to an earlier line is not pulled down; a press anywhere on the page (a Here
// exit, a card, the foot) follows its own result.
function useFollow() {
  const atEnd = useRef(true);
  const seen = useRef(0); // the bottom of the view at the last sample
  const tall = useRef(0); // the view, as last laid out
  const near = (h: number) => (atEnd.current = seen.current >= h - size.touch);
  const track: ComponentProps<typeof ScrollView>['onScroll'] = ({ nativeEvent: e }) => {
    seen.current = e.contentOffset.y + e.layoutMeasurement.height;
    // A late sample of a view that just got shorter is no reader scrolling up; `laid` follows it.
    if (e.layoutMeasurement.height >= tall.current) near(e.contentSize.height);
  };
  const laid = (h: number) => ((tall.current = h), atEnd.current);
  // A log that shrinks to the view sends no scroll; its size alone re-arms the follow.
  const grown = (h: number) => atEnd.current || near(h);
  const press = (e?: { target: unknown }) => ((atEnd.current = !staysPut(e?.target)), false);
  return { laid, track, grown, press };
}

const fixedBar = {
  paddingHorizontal: space.page,
  paddingTop: space.xl,
  minHeight: space.xl + size.touch, // as high when it cannot be pressed
  justifyContent: 'center',
} as const;

// A header that takes the arriving focus; the room's is fixed, and a tap on it looks.
function Title(p: { title: string; fixed?: boolean; onPress?: () => void }) {
  const heading = (
    <Text
      {...useTitleFocus()}
      accessibilityRole="header"
      style={{
        color: usePalette().fg,
        ...useType().pageTitle,
        // a scrolling title is a block: the page's gap alone is its space below
        ...(p.fixed && { paddingBottom: space.md, textAlign: 'center' }),
      }}
    >
      {p.title}
    </Text>
  );
  return p.onPress ? (
    <Tap label={LABEL.look(p.title)} onPress={p.onPress} flush>
      {heading}
    </Tap>
  ) : (
    heading
  );
}

/**
 * The page's local returns, nearest first: Controls centred under a hairline.
 * - Use: every page with a return; outside the scroll, above any status line.
 * - Rules: wraps onto a second row when the Reading size needs it.
 * - States: one return; two (nested item).
 * - Story: PageFoot.stories.tsx
 */
export function PageFoot({ children }: { children: ReactNode }) {
  const c = usePalette();
  return (
    <View
      style={{
        flexDirection: 'row',
        flexWrap: 'wrap', // a large Reading size takes a second row, never truncates
        justifyContent: 'center',
        columnGap: space.lg,
        rowGap: space.sm,
        paddingTop: space.md,
        paddingHorizontal: space.xl,
        paddingBottom: space.xl,
        borderTopWidth: size.rule,
        borderTopColor: c.line,
      }}
    >
      {children}
    </View>
  );
}

/**
 * A heading inside a page (Inside, Held, Worn, Where, profession titles).
 * - Use: any section heading; never a styled Text.
 * - Story: Page.stories.tsx
 */
export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Text accessibilityRole="header" style={{ color: usePalette().fg, ...useType().sectionTitle }}>
      {children}
    </Text>
  );
}

// A Contents section's return: to Contents when opened from it, else to World (book-ui.md, Contents);
// `close`, to the page under it in the closed book.
export type Home = { world: () => void; contents?: () => void; close?: () => void };
export const home = (p: Home) =>
  p.close ? (
    <Control label={LABEL.back} onPress={p.close} />
  ) : p.contents ? (
    <Control label={LABEL.backToContents} onPress={p.contents} />
  ) : (
    <Control label={LABEL.backToWorld} onPress={p.world} />
  );
