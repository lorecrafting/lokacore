// A word chip: one known word under the say field as a pill.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import { LiftPressable } from './fade.ts';
import { haptic } from './haptic';
import { useLift, usePress } from './press.ts';
import { Text } from './Text.tsx';
import { LABEL } from './labels.ts';
import { Note } from './lines.tsx';
import { usePalette, useType } from './palette.ts';
import { effects, lights, steps, type Effects, type PageLight, type Reading } from './reading.ts';
import { opacity, radius, size, space } from './tokens.ts';

const box = {
  minHeight: size.touch,
  minWidth: size.touch,
  justifyContent: 'center',
  alignItems: 'center',
  paddingHorizontal: space.lg,
} as const;

/**
 * One word as a pill (book-ui.md, Word bar).
 * - Use: the say field's known words (named by the word; a press fills the field); a radio row
 *   setting (Reading size, Page).
 * - Rules: a row wraps, never truncates. Unavailable: not pressable; chosen: role radio, checked.
 *   A press lifts; a selection haptic after the choice applies, so turning Haptics off is
 *   silent; chosen holds the pressed colour.
 * - States: available; unavailable; pending; chosen.
 * - Story: Chip.stories.tsx
 */
export function Chip(p: {
  word: string;
  label: string;
  onPress?: () => void;
  pending?: boolean;
  chosen?: boolean;
}) {
  const c = usePalette();
  const t = useType();
  const off = !p.onPress || !!p.pending;
  const press = usePress();
  const lift = useLift(press, p.chosen ? c.fg : c.card, !!p.chosen);
  return (
    <LiftPressable
      {...press.handlers}
      accessibilityRole={p.chosen === undefined ? 'button' : 'radio'}
      aria-checked={p.chosen} // a radio's state; axe rejects aria-selected on a radio
      accessibilityLabel={p.label}
      aria-busy={!!p.pending} // RN web maps aria-busy, not accessibilityState.busy
      disabled={off}
      onPress={() => (p.onPress?.(), haptic('selection'))} // no press event: the handler takes none
      style={[
        {
          ...box,
          backgroundColor: p.chosen ? c.fg : c.card,
          borderColor: c.line,
          borderWidth: size.rule,
          borderRadius: radius.chip,
          opacity: p.onPress ? 1 : opacity.disabled,
        },
        lift,
      ]}
    >
      <Text style={{ ...t.control, color: p.chosen ? c.bg : p.onPress ? c.fg : c.dim }}>
        {p.word}
      </Text>
    </LiftPressable>
  );
}

/**
 * A titled row of chips, centred and wrapping.
 * - Use: the Reading size, Page and effect settings.
 * - Story: Chip.stories.tsx
 */
export function Row(p: { title: string; children: ReactNode[] }) {
  if (!p.children.length) return null;
  return (
    <View style={{ gap: space.sm }}>
      <Note>{p.title}</Note>
      <View
        style={{ flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'center', gap: space.sm }}
      >
        {p.children}
      </View>
    </View>
  );
}

// The Reading size setting (Settings, first): one radio chip per step.
const stepWord = {
  standard: LABEL.readingStandard,
  large: LABEL.readingLarge,
  larger: LABEL.readingLarger,
};
/**
 * The Reading size setting: one radio Chip per step.
 * - Use: Settings, first.
 * - Story: Chip.stories.tsx
 */
export const ReadingSize = (p: Reading) => (
  <View accessibilityRole="radiogroup" accessibilityLabel={LABEL.readingSize}>
    <Row title={LABEL.readingSize}>
      {steps.map((s) => (
        <Chip
          key={s}
          word={stepWord[s]}
          label={stepWord[s]}
          chosen={p.step === s}
          onPress={() => p.choose(s)}
        />
      ))}
    </Row>
  </View>
);

const lightWord = { sky: LABEL.pageSky, light: LABEL.pageLight, dark: LABEL.pageDark };
/**
 * The Page setting: one radio Chip each for as the sky, light and dark.
 * - Use: Settings, after the Reading size.
 * - Story: Chip.stories.tsx
 */
export const PageSetting = (p: PageLight) => (
  <View accessibilityRole="radiogroup" accessibilityLabel={LABEL.page}>
    <Row title={LABEL.page}>
      {lights.map((l) => (
        <Chip
          key={l}
          word={lightWord[l]}
          label={lightWord[l]}
          chosen={p.held === l}
          onPress={() => p.choose(l)}
        />
      ))}
    </Row>
  </View>
);

/**
 * The Sound, Music, Haptics and Flashes settings: an On and an Off radio Chip under each name.
 * - Use: Settings, after Page, before Start over.
 * - Story: Chip.stories.tsx
 */
export const EffectSettings = (p: Effects) => (
  <>
    {effects.map((e) => (
      <View key={e} accessibilityRole="radiogroup" accessibilityLabel={LABEL[e]}>
        <Row title={LABEL[e]}>
          {[true, false].map((on) => (
            <Chip
              key={LABEL[on ? 'on' : 'off']}
              word={LABEL[on ? 'on' : 'off']}
              label={LABEL[on ? 'on' : 'off']}
              chosen={p.on[e] === on}
              onPress={() => p.choose(e, on)}
            />
          ))}
        </Row>
      </View>
    ))}
  </>
);
