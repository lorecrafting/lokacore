// The fight's dock (book-ui.md, The fight's dock): its places over a whole fight.
import type { StoryObj } from '@storybook/react-native-web-vite';
import { useState } from 'react';
import { expect, waitFor } from 'storybook/test';
import { Dock } from '../book/Dock.tsx';
import { LABEL } from '../book/labels.ts';
import { size } from '../book/tokens.ts';
import { drawn, loadBook, settled, type Saved, type screenFrom } from './screen.tsx';
import CombatPackView from './views/combat-pack.json';

const meta = { title: 'Pages/Combat/Dock', component: Dock, tags: ['!autodocs'] };
export default meta;

const at390 = { viewport: { value: 'iphone13', isRotated: false } };
const pack = CombatPackView as unknown as Saved;
const fight = pack.view.combat!;
const { active_opponents: _, ...one } = fight;
const combat = (changed: object): Saved => ({ ...pack, view: { ...pack.view, ...changed } });
const oneFoe = combat({ combat: one });
const { combat: _gone, ...after } = pack.view;
const closed = { ...pack, view: after } as Saved;

// One mounted Book through a fight's pages: `turn()` draws the next, as a round does.
type Frame = [Saved, Partial<ReturnType<typeof screenFrom>>?];
let turn: () => void;
function Frames({ frames, context }: { frames: Frame[]; context: Parameters<typeof drawn>[2] }) {
  const [i, set] = useState(0);
  turn = () => set(i + 1);
  const [saved, shell] = frames[i]!;
  return drawn(saved, shell, context);
}
const story = (...frames: Frame[]): StoryObj => ({
  loaders: [loadBook],
  render: (_args, context) => <Frames frames={frames} context={context} />,
  globals: at390,
});

type Canvas = Parameters<NonNullable<StoryObj['play']>>[0]['canvas'];
const box = (e: Element) => {
  const { x, y, width, height } = e.getBoundingClientRect();
  return [x, y, width, height];
};
const places = (canvas: Canvas) => [
  box(canvas.getByRole('button', { name: 'Flee' })),
  ...canvas.getAllByRole('button', { name: /^(Break|Guard|Strong blow|~)$/ }).map(box),
];

// Breaks: a second foe's arrival, or the last of a pack left alone, moves Flee or a round button.
export const SecondFoe: StoryObj = {
  ...story(
    [oneFoe],
    [pack],
    [combat({ combat: { ...fight, active_opponents: fight.active_opponents!.slice(0, 1) } })],
  ),
  name: 'A second foe comes, then falls',
  play: async ({ canvas }) => {
    await canvas.findByRole('button', { name: 'Flee' });
    const was = places(canvas);
    await expect(was).toHaveLength(5);
    turn();
    await canvas.findByRole('button', { name: 'Attack the other goblin' });
    await expect(places(canvas)).toEqual(was);
    turn();
    await waitFor(() => expect(canvas.queryByRole('button', { name: /^Attack/ })).toBeNull());
    await expect(places(canvas)).toEqual(was);
  },
};

// Breaks: as the fight closes, the page's one control stands where Flee, the queue row or a round button was; or the
// log moves, its dock a little shorter.
const closes = (shell: Frame[1], control: string): StoryObj => ({
  ...story([pack], [closed, { ended: fight as never, ...shell }]),
  play: async ({ canvas, canvasElement }) => {
    const flee = await canvas.findByRole('button', { name: 'Flee' });
    // The discs' drawings are made, after the status line is measured: Skia throws on a canvas that leaves undrawn.
    await waitFor(() => {
      for (const c of canvasElement.querySelectorAll('canvas'))
        expect(c.width).toBe(c.clientWidth * devicePixelRatio);
    });
    const were = places(canvas).map(([x, y, w, h]) => [x!, y!, w!, h!] as const);
    const [x, y, w, h] = box(flee) as [number, number, number, number];
    const pressed = [...were, [x, y + h, w, size.touch + 16] as const].flatMap(([x, y, w, h]) =>
      [0.02, 0.5, 0.98].flatMap((dx) => [0.02, 0.5, 0.98].map((dy) => [x + w * dx, y + h * dy])),
    );
    const bottom = () => canvas.getByTestId('log-lines').getBoundingClientRect().bottom;
    const log = bottom();
    turn();
    const only = await canvas.findByRole('button', { name: control });
    await settled(canvas, new RegExp(control)); // it fades in
    for (const [x, y] of pressed)
      await expect(
        document.elementFromPoint(x!, y!)?.closest('button, [role="button"]'),
      ).toBeFalsy();
    await expect(bottom()).toBeCloseTo(log, 0);
  },
});
export const Won: StoryObj = { ...closes({}, LABEL.backToWorld), name: 'Won' };
export const Died: StoryObj = {
  ...closes({ died: 'fatal', fell: true }, LABEL.letGo),
  name: 'Died',
};

// Breaks: the opener's list moves the dock, or a round closes it or takes its focus.
const flamma = {
  action_key: 'flamma',
  command: 'cast',
  label: 'spell.flamma',
  target: { kind: 'entity', scopes: ['room_occupants'] },
  available: true,
};
const entities = pack.view.entities.map((e) => ({
  ...e,
  actions: [...e.actions, { ...flamma, target_ids: [e.id] }],
}));
const casting = combat({ entities });
const round = ['You miss the goblin.', 'The goblin misses you.'];
export const List: StoryObj = {
  ...story(
    [casting],
    [
      {
        ...combat({ entities, combat: { ...fight, band: 'dying' } }),
        combatLog: [...pack.combatLog, ...round],
      },
    ],
  ),
  name: "The opener's list",
  play: async ({ canvas, userEvent }) => {
    const opener = await canvas.findByRole('button', { name: LABEL.hotbarOpener });
    const was = places(canvas);
    await userEvent.click(opener);
    await expect(canvas.getAllByRole('button', { name: /^Cast a spell on/ })).toHaveLength(2);
    await expect(canvas.getAllByRole('button', { name: 'Guard' })).toHaveLength(2); // its disc and its row
    const held = document.activeElement;
    turn();
    await canvas.findByText('The goblin misses you.');
    await new Promise((done) => setTimeout(done, 100)); // what an effect would close, it has closed
    await expect(opener).toHaveAttribute('aria-expanded', 'true');
    await expect(document.activeElement).toBe(held);
    const dock = canvas.getAllByRole('button', { name: /^(Break|Guard|Strong blow|~)$/ }).slice(-4);
    await expect([box(canvas.getByRole('button', { name: 'Flee' })), ...dock.map(box)]).toEqual(
      was,
    );
  },
};

// Breaks: at the largest text on the small phone a part of the dock leaves the window or is under a touch high.
export const Largest: StoryObj = {
  ...story([pack]),
  name: 'Largest text, small phone',
  globals: { viewport: { value: 'iphoneSE', isRotated: false }, reading: 'Max' },
  play: async ({ canvas }) => {
    const attack = await canvas.findByRole('button', { name: 'Attack the other goblin' });
    for (const [, y, , h] of [box(attack), ...places(canvas)]) {
      await expect(h).toBeGreaterThanOrEqual(size.touch);
      await expect(y).toBeGreaterThan(0);
      await expect(y! + h!).toBeLessThanOrEqual(innerHeight);
    }
  },
};

// Breaks: a foe's spells open below the edge of the list, with nothing seen to change.
const spells = ['flamma', 'gelu', 'umbra'].map((key) => ({
  ...flamma,
  action_key: key,
  label: key,
}));
const many = pack.view.entities.map((e) => ({
  ...e,
  actions: [...e.actions, ...spells.map((a) => ({ ...a, target_ids: [e.id] }))],
}));
export const Spells: StoryObj = {
  ...story([combat({ entities: many })]),
  name: "A foe's spells, small phone",
  globals: Largest.globals,
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: LABEL.hotbarOpener }));
    const list = canvas.getAllByLabelText(LABEL.hotbar)[0]!.getBoundingClientRect();
    const foe = canvas.getAllByRole('button', { name: /^Cast a spell on/ })[0]!;
    await userEvent.click(foe);
    await waitFor(() => expect(foe.getBoundingClientRect().top - list.top).toBeLessThan(20));
  },
};

// Breaks: a Flee that cannot be pressed grows with its reason, or says nothing.
const noWay = pack.view.actions.map((a) =>
  a.action_key === 'flee' ? { ...a, available: false, reason: { code: 'invalid_state' } } : a,
);
export const NoWayOut: StoryObj = {
  ...story([combat({ actions: noWay })]),
  name: 'Flee refused',
  play: async ({ canvas, canvasElement, userEvent }) => {
    const flee = await canvas.findByRole('button', { name: 'Flee' });
    const was = box(flee);
    await userEvent.click(flee);
    await expect(box(flee)).toEqual(was);
    const said = [...canvasElement.querySelectorAll('[aria-live="polite"]')].map(
      (n) => n.textContent,
    );
    await expect(said.join('')).toMatch(/You can't/);
  },
};
