// The fight's dock with moves waiting (book-ui.md, The fight's dock).
import type { StoryObj } from '@storybook/react-native-web-vite';
import { expect, waitFor } from 'storybook/test';
import { Dock } from '../book/Dock.tsx';
import { LABEL } from '../book/labels.ts';
import { size } from '../book/tokens.ts';
import { box, combat, fight, pack, places, story, turn } from './fight.tsx';
import { measured } from './screen.tsx';

const meta = { title: 'Pages/Combat/Queue', component: Dock, tags: ['!autodocs'] };
export default meta;

const clear = {
  ...pack.view.actions.find((a) => a.action_key === 'flee')!,
  action_key: 'clear_queue',
};
const goblins = pack.view.entities.slice(0, 2); // the first is fought, the second can be attacked
const turned = combat({
  combat: { ...fight, opponent_id: goblins[1]!.id },
  entities: goblins.map((e, i) => ({ ...e, actions: goblins[1 - i]!.actions })),
});
const guard = (more: object) =>
  pack.view.actions.map((a) => (a.action_key === 'guard' ? { ...a, ...more } : a));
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
    // The discs' drawings load by themselves, and give the discs their height.
    await waitFor(() =>
      expect(canvas.getByRole('button', { name: 'Guard' }).clientHeight).toBeTruthy(),
    );
    await measured();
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

// Breaks: Clear, or Attack on the next foe, leaves the focus nowhere; a move a full list refused is still marked disabled
// once it is offered; or a cooling move's rounds left are not in its description.
export const Focus: StoryObj = {
  ...story(
    [
      combat({
        combat: { ...fight, queue: ['guard'] },
        actions: [...guard({ available: false, reason: { code: 'invalid_state' } }), clear],
      }),
    ],
    [
      combat({
        actions: guard({
          ends_at: pack.view.time + fight.interval,
          duration: 2 * fight.interval,
        }),
      }),
    ],
    [turned],
  ),
  name: 'Focus after a press',
  play: async ({ canvas }) => {
    (await canvas.findByRole('button', { name: 'Guard Clear' })).focus();
    await measured();
    await expect(canvas.getByRole('button', { name: /^Guard, / })).toHaveAttribute('aria-disabled');
    turn();
    const cooling = await canvas.findByRole('button', { name: 'Guard' });
    await expect(cooling).not.toHaveAttribute('aria-disabled');
    await expect(cooling).toHaveAccessibleDescription('1 of 2');
    await expect(canvas.getByRole('button', { name: LABEL.hotbarOpener })).toHaveFocus();
    const attack = canvas.getByRole('button', { name: /^Attack/ });
    attack.focus();
    turn();
    await waitFor(() => expect(cooling).not.toHaveAccessibleDescription()); // the next page is drawn
    await expect(document.activeElement).toBe(attack);
  },
};
