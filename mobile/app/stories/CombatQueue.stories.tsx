// The fight's dock with moves waiting (book-ui.md, The fight's dock).
import type { StoryObj } from '@storybook/react-native-web-vite';
import { expect, waitFor } from 'storybook/test';
import { Dock } from '../book/Dock.tsx';
import { LABEL } from '../book/labels.ts';
import { size } from '../book/tokens.ts';
import { box, combat, fight, pack, places, story, turn } from './fight.tsx';

const meta = { title: 'Pages/Combat/Queue', component: Dock, tags: ['!autodocs'] };
export default meta;

const clear = {
  ...pack.view.actions.find((a) => a.action_key === 'flee')!,
  action_key: 'clear_queue',
};
const waiting = combat({
  combat: { ...fight, queue: ['strong_blow', 'guard', 'strong_blow'] },
  actions: [...pack.view.actions, clear],
});

// Breaks: at the largest text on the small phone a part of the dock leaves the window or is under a touch high, a long
// list pushes Clear out or is cut in two places, or moves lined up move Flee or a round button.
export const Largest: StoryObj = {
  ...story([pack], [waiting]),
  name: 'Largest text, small phone',
  globals: { viewport: { value: 'iphoneSE', isRotated: false }, reading: 'Max' },
  play: async ({ canvas }) => {
    const attack = await canvas.findByRole('button', { name: 'Attack the other goblin' });
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Guard' }).clientHeight).toBeTruthy(),
    ); // drawn
    const was = places(canvas);
    turn();
    const row = await canvas.findByRole('button', { name: / Clear$/ });
    await expect(places(canvas)).toEqual(was);
    for (const [x, y, w, h] of [box(attack), box(row), ...was]) {
      await expect(h).toBeGreaterThanOrEqual(size.touch);
      await expect(Math.min(x!, y!)).toBeGreaterThan(0);
      await expect(x! + w!).toBeLessThan(innerWidth);
      await expect(y! + h!).toBeLessThanOrEqual(innerHeight);
    }
    const before = canvas.getByText(/^Strong blow, Guard,/);
    await expect(before.scrollWidth).toBe(before.clientWidth); // the one cut is at the end
    const [x, , w] = box(row);
    const [at, , wide] = box(canvas.getByText(LABEL.clear));
    await expect(at! + wide!).toBeCloseTo(x! + w!, 0);
  },
};
