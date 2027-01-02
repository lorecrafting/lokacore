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

// The opener's list, scrolled to its end, and its rows that are whole in sight.
async function listed(canvas: Canvas, press: (e: HTMLElement) => Promise<void>) {
  await press(await canvas.findByRole('button', { name: LABEL.hotbarOpener }));
  const list = canvas.getAllByLabelText(LABEL.hotbar)[0]!;
  list.scrollTop = list.scrollHeight;
  const { top, bottom } = list.getBoundingClientRect();
  return [...list.querySelectorAll<HTMLElement>('[role="button"]')].filter((r) => {
    const at = r.getBoundingClientRect();
    return at.top >= top && at.bottom <= bottom;
  });
}
const small = Largest.globals;

// Breaks: a foe's row moves as its spells open or close, so the second tap of two lands on a spell and casts it.
const twice = (globals: StoryObj['globals']): StoryObj => ({
  ...story([casting]),
  globals,
  play: async ({ canvas, userEvent }) => {
    const rows = await listed(canvas, (e) => userEvent.click(e));
    const foe = rows.filter((r) => /^Cast a spell on/.test(r.getAttribute('aria-label')!)).at(-1)!;
    const [x, y, w, h] = box(foe) as [number, number, number, number];
    await userEvent.click(foe);
    await canvas.findByRole('button', { name: /^Flamma/i });
    const under = document.elementFromPoint(x + w / 2, y + h / 2)!.closest('[role="button"]');
    await expect(under).toBe(foe);
    const list = canvas.getAllByLabelText(LABEL.hotbar)[0]!;
    list.scrollTop = list.scrollHeight;
    const was = box(foe);
    await userEvent.click(foe);
    await waitFor(() => expect(canvas.queryByRole('button', { name: /^Flamma/i })).toBeNull());
    await expect(box(foe)).toEqual(was);
  },
});
export const Twice: StoryObj = { ...twice(at390), name: 'Two taps on a foe' };
export const TwiceSmall: StoryObj = { ...twice(small), name: 'Two taps on a foe, small phone' };

// Breaks: opening one foe's spells closes another's, and the second tap of two lands on a spell and casts it.
export const Both: StoryObj = {
  ...story([casting]),
  name: 'Two foes, both open',
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: LABEL.hotbarOpener }));
    const [first, second] = canvas.getAllByRole('button', { name: /^Cast a spell on/ });
    await userEvent.click(first!);
    await canvas.findByRole('button', { name: /^Flamma/i });
    const was = box(second!);
    await userEvent.click(second!);
    await expect(canvas.getAllByRole('button', { name: /^Flamma/i })).toHaveLength(2);
    await expect(box(second!)).toEqual(was);
  },
};

// Breaks: a foe falls with the list open, and the moves slide under the thumb.
export const Falls: StoryObj = {
  ...story(
    [casting],
    [
      combat({
        entities,
        combat: { ...fight, active_opponents: fight.active_opponents!.slice(0, 1) },
      }),
    ],
  ),
  name: 'A foe falls, the list open',
  globals: small,
  play: async ({ canvas, userEvent }) => {
    const rows = (await listed(canvas, (e) => userEvent.click(e))).slice(0, -1);
    const were = rows.map(box);
    turn();
    await waitFor(() =>
      expect(canvas.getAllByRole('button', { name: /^Cast a spell on/ })).toHaveLength(1),
    );
    await settled(canvas, /^Cast a spell on/);
    await expect(rows.map(box)).toEqual(were);
  },
};

// Breaks: the first foe falls while the second's spells are open, and another spell slides under the thumb.
export const FirstFalls: StoryObj = {
  ...story(
    [casting],
    [
      combat({
        entities,
        combat: {
          ...fight,
          opponent_id: fight.active_opponents![1]!.id,
          active_opponents: fight.active_opponents!.slice(1),
        },
      }),
    ],
  ),
  name: 'The first foe falls, the list open',
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: LABEL.hotbarOpener }));
    await userEvent.click(canvas.getAllByRole('button', { name: /^Cast a spell on/ })[1]!);
    const spell = await canvas.findByRole('button', { name: /^Flamma/i });
    const was = box(spell);
    turn();
    await waitFor(() =>
      expect(canvas.getAllByRole('button', { name: /^Cast a spell on/ })).toHaveLength(1),
    );
    await expect(box(canvas.getByRole('button', { name: /^Flamma/i }))).toEqual(was);
  },
};

// Breaks: a list left open as its fight ends lies over the next fight's log.
export const NextFight: StoryObj = {
  ...story([casting], [closed, { ended: fight as never }], [casting]),
  name: 'The next fight',
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('button', { name: LABEL.hotbarOpener }));
    await expect(canvas.getAllByRole('button', { name: 'Guard' })).toHaveLength(2);
    turn();
    await canvas.findByRole('button', { name: LABEL.backToWorld });
    turn();
    await canvas.findByRole('button', { name: 'Flee' });
    await expect(canvas.getAllByRole('button', { name: 'Guard' })).toHaveLength(1);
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
