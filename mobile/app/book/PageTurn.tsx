// The Book's page turn (docs/BOOK-UI-COMPONENTS.md#page-turn). The arriving page is live from the
// first frame. The leaving page stays mounted over it, hidden from touch, keyboard and screen
// reader, until its picture is taken (at most motion.quick, else the page just changes); then
// page-curl.sksl curls that picture away over the live page. Reduced motion cross-fades the leaving
// page instead. On web, import this after CanvasKit loads.
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
  type Ref,
  type SetStateAction,
} from 'react';
import { View } from 'react-native';
import Animated, {
  ReduceMotion,
  useAnimatedStyle,
  useDerivedValue,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';
import {
  Blur,
  Canvas,
  Fill,
  Image,
  ImageShader,
  Shader,
  Skia,
  type SkImage,
  type SkRuntimeEffect,
} from '@shopify/react-native-skia';
import { cardContext } from './card.ts';
import { curlContext } from './press.ts';
import curl from './page-curl.sksl';
import { easing } from './easing.ts';
import { motion } from './tokens.ts';
import { titleContext, titleFocus } from './title.ts';
import { snapshot, warm } from './snapshot';

// Made at the first curl: without CanvasKit on web no picture is taken, so no curl is drawn.
let effect: SkRuntimeEffect | undefined;
// Over the arriving page, taking no touch, keyboard or screen-reader focus: `inert` is
// react-native-web's (aria-hidden alone leaves its buttons tabbable); the others are the device's.
const over = {
  style: { position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, pointerEvents: 'none' },
  'aria-hidden': true,
  importantForAccessibility: 'no-hide-descendants',
  accessibilityElementsHidden: true,
  ...({ inert: true } as object),
} as const;

type Leaving = { turn: number; dir: 1 | -1; riffle?: boolean; page: ReactNode; image?: SkImage };

// `paper`: the shown palette's bg, the leaf's back.
// card: the arriving page is a chapter card, which dries over the blurred picture and does not curl.
type Props = {
  turn: number;
  dir: 1 | -1;
  riffle?: boolean; // a travel's turn: `motion.riffle` sweeps of the one picture
  paper: string;
  card?: boolean;
  children: ReactNode;
}; // mutate-skip: type
type Size = { width: number; height: number };
type SetLeaving = Dispatch<SetStateAction<Leaving | undefined>>;

/**
 * The Book's page turn (BOOK-UI-COMPONENTS.md, Page turn).
 * - Use: BookView only, around the page.
 * - Rules: the arriving page is live from the first frame; the leaving page takes no touch,
 *   keyboard or screen-reader focus.
 * - States: turning; settled; reduced motion (cross-fade).
 * - Story: PageTurn.stories.tsx
 */
export function PageTurn(p: Props) {
  const reduced = useReducedMotion();
  const [size, setSize] = useState<Size>({ width: 0, height: 0 });
  const [leaving, setLeaving] = useLeaving(p);
  const card = !!p.card && !reduced;
  const { progress, page } = useMotion(p.turn, leaving, setLeaving, reduced, card);
  const fade = useAnimatedStyle(() => ({ opacity: reduced ? 1 - progress.value : 1 }));
  const drawn = leaving?.image && { image: leaving.image, dir: leaving.dir, size, progress };
  const sweeps = leaving?.riffle ? motion.riffle.sweeps : 1;
  const context = !card || !leaving ? undefined : leaving.image ? 'picture' : 'waiting';
  const curl = leaving && !card && !reduced ? curlLength(sweeps, leaving.riffle) : 0;
  // An arriving page's title takes focus only after a turn (title.ts titleFocus).
  const titles = useRef(titleFocus()).current;
  titles.turned = p.turn > 0;
  // Both pages are the same keyed element type, so the leaving page keeps its mounted instance.
  return (
    <titleContext.Provider value={titles}>
      <cardContext.Provider value={context}>
        <curlContext.Provider value={curl}>
          <View
            style={{ flex: 1 }}
            onLayout={({ nativeEvent: { layout: l } }) =>
              setSize({ width: l.width, height: l.height })
            }
          >
            {card && drawn && <CardBlur {...drawn} />}
            {[
              arrivingPage(p.turn, page(p.turn), p.children),
              leaving && !leaving.image && leavingPage(leaving, page(leaving.turn), fade),
            ]}
            {!card && drawn && <Curl {...drawn} paper={p.paper} sweeps={sweeps} />}
          </View>
        </curlContext.Provider>
      </cardContext.Provider>
    </titleContext.Provider>
  );
}

// The same bound as curlEnds and a riffle's length, known here at the arriving page's first render.
const curlLength = (sweeps: number, riffle?: boolean) =>
  motion.quick.duration + (riffle ? sweeps * motion.riffle.duration : motion.turn.duration);

const arrivingPage = (turn: number, ref: Ref<never>, children: ReactNode) => (
  <Animated.View key={turn} ref={ref} collapsable={false} style={{ flex: 1 }}>
    {children}
  </Animated.View>
);

// The same ref as when it arrived: Reanimated tells the ref it has at unmount, so `pages` lets go.
const leavingPage = (l: { turn: number; page: ReactNode }, ref: Ref<never>, fade: object) => (
  <Animated.View key={l.turn} ref={ref} {...over} style={[over.style, fade]}>
    {l.page}
  </Animated.View>
);

const timingOf = (pictured: boolean, reduced: boolean, card: boolean, riffle?: boolean) =>
  pictured
    ? card
      ? { duration: motion.card.duration + motion.card.out, easing: motion.card.easing }
      : riffle
        ? { duration: motion.riffle.sweeps * motion.riffle.duration, easing: motion.riffle.easing }
        : motion.turn
    : reduced
      ? motion.fade
      : undefined;

// Takes the leaving page's picture, then curls it (or, under reduced motion, fades the page itself).
function useMotion(
  turn: number,
  leaving: Leaving | undefined,
  setLeaving: SetLeaving,
  reduced: boolean,
  card: boolean,
) {
  const progress = useSharedValue(0);
  // Each page's view by turn, from its mount: Reanimated reads a ref prop only when it mounts.
  const pages = useRef(new Map<number, View>()).current;
  const page = (turn: number) => (view: View | null) => {
    if (view) pages.set(turn, view);
    else pages.delete(turn);
  };
  // The first page, once mounted, warms the picture-taking so the first turn's picture is quick.
  useEffect(() => void (reduced || warm(pages.get(turn)!)), []);
  // Before paint, so a new curl or fade never shows the last turn's finished progress for a frame.
  useLayoutEffect(() => {
    // A curl or fade first draws with the progress it mounts on (a stale 1 flashed the arriving page).
    if (!leaving) return void (progress.value = 0);
    const timing = timingOf(!!leaving.image, reduced, card, leaving.riffle);
    if (timing) return animate(progress, timing, leaving, setLeaving);
    let live = true;
    // No picture in time, or none at all: the page has simply changed.
    const late = setTimeout(() => ((live = false), setLeaving(undefined)), motion.quick.duration);
    // A curl first draws with the progress it mounts on: 0 here too, for a turn that cut one short.
    snapshot(pages.get(leaving.turn)!).then(
      (image) =>
        live
          ? ((progress.value = 0), setLeaving(image ? { ...leaving, image } : undefined))
          : image?.dispose(),
      () => live && setLeaving(undefined),
    );
    return () => {
      live = false;
      clearTimeout(late);
    };
  }, [leaving, reduced]);
  return { progress, page };
}

// The page that is leaving, from the render where `turn` changes; a new turn replaces a running one.
function useLeaving(p: Props) {
  const [turn, setTurn] = useState(p.turn);
  const state = useState<Leaving>();
  const lastPage = useRef(p.children);
  useLayoutEffect(() => {
    lastPage.current = p.children;
  });
  if (p.turn !== turn) {
    setTurn(p.turn);
    state[1]({ turn, dir: p.dir, riffle: p.riffle, page: lastPage.current });
  }
  return state;
}

function animate(
  progress: SharedValue<number>,
  timing: { duration: number; easing: string },
  leaving: Leaving,
  setLeaving: SetLeaving,
) {
  const clear = () => setLeaving((l) => (l === leaving ? undefined : l));
  progress.value = 0;
  progress.value = withTiming(
    1,
    // Never: Reanimated would otherwise skip the reduced-motion cross-fade outright.
    { duration: timing.duration, easing: easing(timing.easing), reduceMotion: ReduceMotion.Never },
    (done) => done && scheduleOnRN(clear),
  );
  // Skia's canvas can draw the unmounted curl once more: free its picture two frames later. Not
  // cancelled on unmount: freeing at once is that same use after free; a late free touches no state.
  return () =>
    void requestAnimationFrame(() => requestAnimationFrame(() => leaving.image?.dispose()));
}

// The leaving page's picture under an arriving chapter card: it blurs on, then lets go in `out`.
function CardBlur(p: { image: SkImage; size: Size; progress: SharedValue<number> }) {
  const { duration, out, blurFrom, blurTo } = motion.card;
  const blur = useDerivedValue(() => blurFrom + (blurTo - blurFrom) * p.progress.value);
  const shown = useDerivedValue(() =>
    Math.min(1, ((duration + out) * (1 - p.progress.value)) / out),
  );
  return (
    <View {...over}>
      <Canvas style={{ flex: 1 /* mutate-skip: layout */ }}>
        <Image image={p.image} fit="fill" x={0} y={0} {...p.size} opacity={shown}>
          <Blur blur={blur} mode="clamp" />
        </Image>
      </Canvas>
    </View>
  );
}

function Curl(p: {
  image: SkImage;
  dir: 1 | -1;
  paper: string;
  size: Size;
  progress: SharedValue<number>;
  sweeps: number;
}) {
  const paper = useMemo(() => Array.from(Skia.Color(p.paper)).slice(0, 3), [p.paper]);
  effect ??= Skia.RuntimeEffect.Make(curl)!;
  const uniforms = useDerivedValue(() => ({
    size: [p.size.width, p.size.height],
    // Each sweep starts the one picture over; the last stays finished for its last frame.
    progress: p.progress.value >= 1 ? 1 : (p.progress.value * p.sweeps) % 1,
    direction: p.dir,
    paper,
  }));
  return (
    <View {...over}>
      <Canvas style={{ flex: 1 }}>
        <Fill>
          <Shader source={effect} uniforms={uniforms}>
            <ImageShader image={p.image} fit="fill" rect={{ x: 0, y: 0, ...p.size }} />
          </Shader>
        </Fill>
      </Canvas>
    </View>
  );
}
