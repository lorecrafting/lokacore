// The fight dock's stories' rig: a saved pack fight, one Book through its pages, and its places.
import type { StoryObj } from '@storybook/react-native-web-vite';
import { useState } from 'react';
import { LABEL } from '../book/labels.ts';
import { drawn, loadBook, type Saved, type screenFrom } from './screen.tsx';
import CombatPackView from './views/combat-pack.json';

export const at390 = { viewport: { value: 'iphone13', isRotated: false } };
export const pack = CombatPackView as unknown as Saved;
export const fight = pack.view.combat!;
export const combat = (changed: object): Saved => ({ ...pack, view: { ...pack.view, ...changed } });

// One mounted Book through a fight's pages: `turn()` draws the next, as a round does.
export type Frame = [Saved, Partial<ReturnType<typeof screenFrom>>?];
export let turn: () => void;
function Frames({ frames, context }: { frames: Frame[]; context: Parameters<typeof drawn>[2] }) {
  const [i, set] = useState(0);
  turn = () => set(i + 1);
  const [saved, shell] = frames[i]!;
  return drawn(saved, shell, context);
}
export const story = (...frames: Frame[]): StoryObj => ({
  loaders: [loadBook],
  render: (_args, context) => <Frames frames={frames} context={context} />,
  globals: at390,
});

export type Canvas = Parameters<NonNullable<StoryObj['play']>>[0]['canvas'];
export const box = (e: Element) => {
  const { x, y, width, height } = e.getBoundingClientRect();
  return [x, y, width, height];
};
export const discs = new RegExp(`^(Break|Guard|Strong blow|${LABEL.hotbarOpener})$`);
export const places = (canvas: Canvas) => [
  box(canvas.getByRole('button', { name: 'Flee' })),
  ...canvas.getAllByRole('button', { name: discs }).map(box),
];
