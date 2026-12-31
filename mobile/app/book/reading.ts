// The Reading size (docs/system/book-ui.md#world-and-status-entry): every type role scaled by
// min(step x the system font scale, cap); components read useType().
import type { Type } from './palette.ts';
import { reading, size, type } from './tokens.ts';

type Store = { getItemSync(key: string): string | null; setItemSync(key: string, v: string): void };
// A setting of a few words in the shell's key-value store (as model.ts hint). A value that is not
// one of them (or a store that throws) reads the first; a failed write keeps it for this session.
const oneOf =
  <T extends string>(words: readonly [T, ...T[]]) =>
  (store: Store, key: string) => ({
    get: (): T => {
      try {
        const v = store.getItemSync(key);
        return words.find((s) => s === v) ?? words[0];
      } catch {
        return words[0];
      }
    },
    set: (word: T) => {
      try {
        store.setItemSync(key, word);
      } catch {} // ponytail: the next launch reads the first
    },
  });
export const steps = ['standard', 'large', 'larger'] as const;
export type ReadingStep = (typeof steps)[number];
export type ReadingStore = ReturnType<typeof readingSize>;
export const readingSize = oneOf(steps);

// The Page setting: the palette follows the sky (palette.ts paletteOf), or is held light or dark.
export const lights = ['sky', 'light', 'dark'] as const;
export type Light = (typeof lights)[number];
export type LightStore = ReturnType<typeof pageLight>;
export type PageLight = { held: Light; choose: (light: Light) => void };
export const pageLight = oneOf(lights);

// The Sound, Music, Haptics and Flashes settings, kept on the device like the Reading size, each on
// unless the store says off (book-ui.md, Effects, sound and haptics).
export const effects = ['sound', 'music', 'haptics', 'flashes'] as const;
export type Effect = (typeof effects)[number];
export type EffectStores = Record<Effect, ReturnType<typeof onOff>>;
export type Effects = { on: Record<Effect, boolean>; choose: (e: Effect, on: boolean) => void };
export function onOff(store: Store, key: string) {
  return {
    get: () => {
      try {
        return store.getItemSync(key) !== 'off';
      } catch {
        return true;
      }
    },
    set: (on: boolean) => {
      try {
        store.setItemSync(key, on ? 'on' : 'off');
      } catch {} // ponytail: the next launch reads on
    },
  };
}

// The Book's Reading size: the step chosen on Settings and the type it gives.
export type Reading = { step: ReadingStep; choose: (step: ReadingStep) => void; type: Type };
export const readingFactor = (step: ReadingStep, fontScale: number) =>
  Math.min(reading[step] * fontScale, reading.cap);
const scale = <S extends { fontSize: number; lineHeight: number }>(s: S, f: number): S => ({
  ...s,
  fontSize: Math.round(s.fontSize * f),
  lineHeight: Math.round(s.lineHeight * f),
});
// Every role scales; the modifiers (named, italic) carry no size and pass through.
export const readingType = (f: number): Type =>
  Object.fromEntries(
    Object.entries(type).map(([k, s]) => [k, 'fontSize' in s ? scale(s, f) : s]),
  ) as Type;
// A Tap's bleed, below only: a reading line grown to a touch-sized target (BOOK-UI-COMPONENTS.md).
export const tapBleed = (lineHeight: number) => Math.max(0, size.touch - lineHeight);
export const effectStores = (store: Store) =>
  Object.fromEntries(effects.map((e) => [e, onOff(store, `effects.${e}`)])) as EffectStores;

// What the Settings page shows and changes. No `reading`: the Storybook's Reading global (Book.tsx).
export type Settings = { reading?: Reading; light?: PageLight; effects?: Effects };
