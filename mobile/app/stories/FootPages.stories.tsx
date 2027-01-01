// The foot stands still (book-ui.md, World and status entry): one Book, its view changed in place.
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { useState } from 'react';
import { View } from 'react-native';
import { expect, waitFor } from 'storybook/test';
import type { Saved } from './screen.tsx';
import { drawn, loadBook } from './screen.tsx';
import { boxesApart } from './boxes.ts';
import { onPulse } from '../book/haptic.web.ts';
import { LABEL } from '../book/labels.ts';
import { Passing } from '../book/Passing.tsx';
import { haptic } from '../book/tokens.ts';
import RoomView from './views/room-npcs-items.json';
import CombatView from './views/combat-one-foe.json';

const meta: Meta = {
  tags: ['!autodocs'],
  title: 'Pages/Foot',
  component: Passing,
  loaders: [loadBook],
  globals: { viewport: { value: 'iphone13', isRotated: false } },
};
export default meta;

type Shell = Parameters<typeof drawn>[1];
type Shown = { saved: unknown; shell?: Shell; reading: string; turn?: number };
let set: (s: Shown & { n: number }) => void; // the mounted story's setter
const changing = (first: Shown): Pick<StoryObj, 'render'> => ({
  render: (_, context) => {
    function Changing() {
      const [s, setShown] = useState({ ...first, n: 0 });
      set = setShown;
      const globals = { ...context.globals, reading: s.reading };
      return (
        <View testID={`shown-${s.n}`}>
          {drawn(s.saved as Saved, s.shell, { ...context, globals }, undefined, s.turn)}
        </View>
      );
    }
    return <Changing />;
  },
});
type Canvas = Parameters<NonNullable<StoryObj['play']>>[0]['canvas'];
let n = 0;
const show = (canvas: Canvas, s: Shown) => {
  set({ ...s, n: ++n });
  return canvas.findByTestId(`shown-${n}`);
};
const statuses = (n: number) =>
  ['soaked', 'cold', 'tired', 'afraid', 'fed', 'refreshed', 'warm']
    .slice(0, n)
    .map((k) => ({ label: `condition.${k}`, kind: 'debuff', resource: 'mv', tick_every: 60 }));
const with_ = (saved: { view: object }, more: object) => ({
  ...saved,
  view: { ...saved.view, ...more },
});
// Three-digit pools: at Large the shorter words would still fit beside them, the longer not.
const sky = (weather: string, position: string) => ({
  calendar_status: { ...RoomView.view.calendar_status, weather },
  position,
  resources: RoomView.view.resources.map((r) => ({ ...r, current: 300, maximum: 300 })),
});
// Where a press stands once `s` is drawn (a slot has no height until its drawing loads).
const top = async (canvas: Canvas, s: Shown, name: string) => {
  await show(canvas, s);
  const box = () => canvas.getByRole('button', { name }).getBoundingClientRect();
  await waitFor(() => expect(box().height).toBeGreaterThan(0));
  return Math.round(box().top);
};

// Breaks: the compass, or a fight's first slot, moves as a status comes or a passing line shows:
// the thumb lands on the line under it.
const passing: [string, Shell][] = [
  ['pending', { pending: true }],
  ['catching up', { catchingUp: true }],
  ['a fault', { fault: 'The save file is full.' }],
];
const standsStill = (saved: { view: object }, name: string): StoryObj => ({
  ...changing({ saved, reading: 'Standard' }),
  play: async ({ canvas, canvasElement }) => {
    await canvas.findByRole('button', { name });
    for (const reading of ['Standard', 'Larger']) {
      const shown = (n: number, shell?: Shell): Shown => ({
        saved: with_(saved, { conditions: statuses(n) }),
        shell,
        reading,
      });
      const still = await top(canvas, shown(0), name);
      for (const n of [1, 2, 7]) {
        await expect([n, await top(canvas, shown(n), name)]).toEqual([n, still]);
        await waitFor(() => boxesApart(canvasElement)); // an expired icon's picture fades first
      }
      for (const [state, shell] of passing)
        await expect([state, await top(canvas, shown(0, shell), name)]).toEqual([state, still]);
    }
  },
});
export const CompassStands: StoryObj = {
  ...standsStill(RoomView, 'Map'),
  name: 'Compass stands still',
};
const fight = with_(CombatView, { spell_words: [{ word: 'flamma', available: true }] });
export const HotbarStands: StoryObj = {
  ...standsStill(fight, 'flamma, cast'),
  name: 'Hotbar stands still',
};

// Breaks: a longer weather word wraps the line, so the compass moves with the weather.
export const AnyWeather: StoryObj = {
  ...changing({ saved: RoomView, reading: 'Standard' }),
  name: 'Any weather',
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'Map' });
    for (const reading of ['Standard', 'Large', 'Larger', 'Max']) {
      const under = (weather: string, position: string) =>
        top(canvas, { saved: with_(RoomView, sky(weather, position)), reading }, 'Map');
      const still = await under('rain', 'standing');
      await expect([reading, await under('drought', 'sleeping')]).toEqual([reading, still]);
    }
  },
};

// Breaks: a line arriving in the foot shortens the page over its newest log line.
const log = Array.from({ length: 30 }, (_, i) => `You pace the floor (${i + 1}).`);
export const NewestLineInView: StoryObj = {
  ...changing({ saved: { ...RoomView, log }, reading: 'Standard' }),
  name: 'Newest line in view',
  play: async ({ canvas }) => {
    const last = await canvas.findByText('You pace the floor (30).');
    const gap = () =>
      canvas.getByRole('button', { name: 'Map' }).getBoundingClientRect().top -
      last.getBoundingClientRect().bottom;
    await waitFor(() => expect(gap()).toBeGreaterThan(0));
    const fault = { fault: 'The save file is full.' };
    await show(canvas, { saved: { ...RoomView, log }, shell: fault, reading: 'Standard' });
    const over = canvas.getByRole('button', { name: LABEL.startOver });
    await waitFor(() =>
      expect(last.getBoundingClientRect().bottom).toBeLessThan(over.getBoundingClientRect().top),
    );
  },
};

// Breaks: a fault buzzes again at each page turn of a fight, or a second fault never does.
export const FaultFeltOnce: StoryObj = {
  ...changing({ saved: fight, reading: 'Standard' }),
  name: 'Fault felt once',
  play: async ({ canvas }) => {
    const felt: string[] = [];
    const stop = onPulse((kind) => felt.push(kind));
    const after = async (fault: string, turn: number) => {
      await show(canvas, { saved: fight, shell: { fault }, reading: 'Standard', turn });
      await canvas.findByText(fault);
      await new Promise((done) => setTimeout(done, haptic.gap * 2)); // closer ones are dropped
      return felt.length;
    };
    await expect(await after('The save file is full.', 0)).toBe(1);
    await expect(await after('The save file is full.', 1)).toBe(1);
    await expect(await after('The save file is damaged.', 1)).toBe(2);
    await expect(felt).toEqual(['error', 'error']);
    stop();
  },
};
