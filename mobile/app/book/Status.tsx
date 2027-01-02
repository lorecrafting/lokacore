// The status line under the footer.
import { useEffect, useState, type ReactElement } from 'react';
import { Pressable, View } from 'react-native';
import { Text } from './Text.tsx';
import { ExperienceRule, type ExperienceRuleProps } from './ExperienceRule.tsx';
import type { GameView } from '../../packages/game-view/session.ts';
import { branch, pools, said, sky, toneOf, type Pool } from './model.ts';
import { band, Tap } from './pages.tsx';
import { onCue } from './cues.ts';
import { Reanimated, useReducedMotion } from './fade.ts';
import { usePress, useThin } from './press.ts';
import { StatusIcons } from './StatusIcon.tsx';
import { mixInk, usePalette, useType, washInk, type Palette, type Type } from './palette.ts';
import { motion, size, space, type } from './tokens.ts';

// The line: the sky glyph (sun by day, moon by night) with the hour and weather, the position, then the
// resource button, which shows the condition pools coloured by band when GameView carries them (the room-view
// status line, an owner-ruled departure) and opens Contents, the index of the existing book
// sections. Standard text keeps it on one line and any larger text on two, the pools on the second,
// whole; too wide, the weather truncates, the position stays whole (polish pick mv1j35ltxddx; loka-x6t.86). Below it and its
// experience rule, the status icon row (StatusIcon.tsx, bleeding first).
type StatusProps = {
  time: number;
  // NonNullable: react-docgen reads a bare GameView['x'] as a member-less type that Storybook's arg-type conversion throws on.
  calendar?: NonNullable<GameView['calendar_status']>;
  resources?: readonly Pool[];
  bleeding?: NonNullable<GameView['bleeding']>;
  conditions?: NonNullable<GameView['conditions']>;
  position?: NonNullable<GameView['position']>;
  rule?: ExperienceRuleProps;
  text: (key: string) => string;
  locked: boolean;
  open: () => void;
  openCharacter: () => void; // a status icon's tap
  openPosition?: () => void;
};

const oneLine = {
  flexDirection: 'row',
  justifyContent: 'center',
  alignItems: 'center',
  columnGap: space.xl,
} as const;
const twoLines = { alignItems: 'center' } as const;
const group = {
  flexDirection: 'row',
  alignItems: 'center',
  minHeight: size.touch,
  columnGap: space.sm,
} as const;
const shrink = { flexShrink: 1, minWidth: 0 } as const;

// The calendar in words, the sky glyph's accessible label: day and hour, then the solar term, the
// moon, the weather, the season and the tide when the world has them (toolbox row 31).
const words = (s?: string) => s?.replaceAll('_', ' ');
const calendarLine = (calendar: StatusProps['calendar']) =>
  calendar &&
  [
    `day ${calendar.day}, ${String(calendar.hour).padStart(2, '0')}:${String(calendar.subdivision).padStart(2, '0')}`,
    words(calendar.solar),
    calendar.lunar && `${words(calendar.lunar)} moon`,
    words(calendar.weather),
    words(calendar.season),
    calendar.tide && `${words(calendar.tide)} tide`,
  ]
    .filter(Boolean)
    .join(', ');

// The sky glyph and the hour as people say it, then the day's weather as a word (trap 12: the sign
// is in the words): `☾ ten, frost`. The glyph tells morning from night; no calendar, no hour.
const HOURS = 'twelve one two three four five six seven eight nine ten eleven'.split(' ');
const skyText = ({ calendar, time }: StatusProps) => {
  const glyph = sky(calendar?.solar, calendar?.lunar) ?? branch(time).glyph;
  if (!calendar) return glyph;
  return `${glyph} ${[HOURS[calendar.hour % 12], words(calendar.weather)].filter(Boolean).join(', ')}`;
};

/**
 * A centred line: the sky glyph, hour and weather, position, then hp, ma and mv
 * (book-ui.md, World and status entry); no say icon in single-player (book-ui.md, Word bar).
 * - Use: under the footer on every page.
 * - Rules: the foot stands still, so its height depends on the text size alone: one line at
 *   Standard, two at any larger size (the pools whole on the second), and the status icons' row
 *   below, empty or not; a line that comes and goes is Passing's. Bleeding is the first status icon
 *   (book-ui.md Conditions details). The position and pools never shrink; too wide, the weather is cut. The pools are one unbreakable
 *   run: no-break spaces as text, never a margin, so the shown words lead the button's name. A
 *   gap, not a dot, sets the pools apart.
 *   Every role scales with the Reading size. The sky glyphs are model.ts `sky`: ink is
 *   the moon's dark side, waxing lit on the right; the glyph's name is the time in words (`day 3,
 *   18:05, dusk, waxing crescent moon`); a new hour is not announced. Position and pools are
 *   controls named by the label-in-name rule.
 * - States: enabled; weather; levelling (ExperienceRule under the row); locked (not pressable);
 *   resource tones normal, warning, danger; only pennies (the button says `character`).
 * - Story: StatusLine.stories.tsx
 */
export function StatusLine(p: StatusProps) {
  const c = usePalette();
  const t = useType();
  const items = leading(c, t, p);
  const larger = t.small.lineHeight > type.small.lineHeight;
  return (
    <StatusIcons
      conditions={p.conditions ?? []}
      bleeding={p.bleeding}
      time={p.time}
      text={p.text}
      open={p.locked ? undefined : p.openCharacter}
    >
      <View style={larger ? twoLines : oneLine}>
        <View style={{ ...group, ...shrink, maxWidth: '100%' }}>
          {items.map((item, i) => (i ? joined(c, t, item) : item))}
        </View>
        <Contents {...p} resources={pools(p.resources)} />
      </View>
      {p.rule && <ExperienceRule {...p.rule} />}
    </StatusIcons>
  );
}

// The items before the pools: the sky glyph, hour and weather, then position when present.
const leading = (c: Palette, t: Type, p: StatusProps) =>
  [
    <Text
      key="time"
      numberOfLines={1} // three-digit pools on a 360 px phone cut the weather, not the line
      style={{ ...t.small, color: c.dim, flexShrink: 1 }}
      accessibilityLabel={calendarLine(p.calendar) ?? branch(p.time).label}
    >
      {skyText(p)}
    </Text>,
    p.position && <Position key="position" value={p.position} open={p.openPosition} />,
  ].filter(Boolean) as ReactElement[];

// Each " · " belongs to the item after it, so the line never starts with a lone dot. It keeps its
// width: the sky beside it gives way.
const joined = (c: Palette, t: Type, item: ReactElement) => (
  <View key={item.key} style={{ ...group, flexShrink: 0 }}>
    <Text aria-hidden style={{ ...t.small, color: c.dim }}>
      ·
    </Text>
    {item}
  </View>
);

// The resources (or "character"), a button that opens Contents; not pressable while locked.
function Contents(p: StatusProps) {
  const stung = useStung();
  const c = usePalette();
  const t = useType();
  const press = usePress();
  const ink = useThin(press, false);
  return (
    <Pressable
      {...press.handlers}
      disabled={p.locked}
      accessibilityRole="button"
      // Label in name (book-ui.md): the shown text first (its no-break spaces as spaces), then where it goes.
      accessibilityLabel={`${p.resources ? said(p.resources, p.text) : 'character'}; opens Contents`}
      onPress={() => p.open()} // no press event: open takes none
      style={{ minHeight: size.touch, justifyContent: 'center' }}
    >
      <Reanimated.View style={ink}>
        <Text style={{ ...t.small, color: p.locked ? c.dim : c.action }}>
          {p.resources ? shown(c, t, p.resources, p.locked, stung) : 'character'}
        </Text>
      </Reanimated.View>
    </Pressable>
  );
}

// A blow lands in combat, where the line is locked: the sting shows over the locked ink too.
const inkOf = (c: Palette, r: Pool, locked: boolean, stung: number) => {
  const ink = locked ? c.dim : band(c, toneOf(r));
  return r.resource.key === 'hp' && stung ? mixInk(ink, washInk(c), stung) : ink;
};

// How far the hp value has dried in the wash's colour, 0 to 1, over the blow's beat. On the JS
// thread: nested Text colours cannot animate on native. Reduced motion: held, without the tween.
function useStung() {
  const still = useReducedMotion();
  const [stung, setStung] = useState(0);
  useEffect(() => {
    let frame = 0; // mutate-skip: cancelling frame 0 is a no-op
    const stop = onCue((cue) => {
      if (cue.name !== 'hp_loss') return;
      const { duration, out } = motion.flash;
      const start = performance.now();
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(function tick() {
        const at = performance.now() - start;
        setStung(
          at >= duration + out
            ? 0
            : still
              ? 1
              : Math.min(at / duration, (duration + out - at) / out),
        );
        if (at < duration + out) frame = requestAnimationFrame(tick);
      });
    });
    return () => (stop(), cancelAnimationFrame(frame));
  }, [still]);
  return stung;
}

// The resources as the status line shows them (band colours per model.ts `toneOf`; dim while
// locked); its label is model.ts `said`. A figure space between resources and a no-break space
// within each, as text, not a margin: both are no-break, so the pools never split and the shown
// words lead the button's name (book-ui.md, Label in name).
const shown = (c: Palette, t: Type, rs: readonly Pool[], locked: boolean, stung: number) =>
  rs.map((r, i) => (
    <Text key={r.resource.key} style={{ color: inkOf(c, r, locked, stung) }}>
      {i ? '\u2007' : ''}
      <Text style={t.label}>{r.resource.key}</Text>
      {`\u00a0${r.current}/${r.maximum}`}
    </Text>
  ));

// The position word, one line.
function Position(p: { value: NonNullable<GameView['position']>; open?: () => void }) {
  const c = usePalette();
  const words = (
    <Text numberOfLines={1} style={{ ...useType().small, color: c.dim }}>
      {p.value}
    </Text>
  );
  return p.open ? (
    <Tap label={`${p.value}, change position`} onPress={p.open} shrink>
      {words}
    </Tap>
  ) : (
    words
  );
}
