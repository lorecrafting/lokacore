// size: allow 427, one story per status-line state the designer ruled; the prologue at 360 px
// StatusLine: the centred status line under the footer (StatusLine's doc comment).
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { View } from 'react-native';
import { expect, fn } from 'storybook/test';
import wasm from 'canvaskit-wasm/bin/full/canvaskit.wasm?url';
import { size, space, type } from '../book/tokens.ts';
import type { Pool } from '../book/model.ts';
import { StatusLine } from '../book/Status.tsx';

const pool = (key: string, current: number, maximum: number, tone = 'normal') =>
  ({ resource: { key }, current, maximum, tone, band: tone }) as unknown as Pool;
const rested = [pool('hp', 30, 30), pool('ma', 10, 10), pool('mv', 60, 60)];

// CanvasKit first, so the status icons draw (StatusIcon.stories.tsx).
const loadSkia = async () => {
  const { LoadSkiaWeb } = await import('@shopify/react-native-skia/lib/module/web/LoadSkiaWeb');
  await LoadSkiaWeb({ locateFile: () => wasm });
};

const meta = {
  title: 'Book/StatusLine',
  component: StatusLine,
  loaders: [loadSkia],
  args: {
    time: 3,
    resources: rested,
    text: (key: string) => key.replace('condition.', ''),
    locked: false,
    open: fn(),
    openCharacter: fn(),
  },
} satisfies Meta<typeof StatusLine>;
export default meta;
type Story = StoryObj<typeof meta>;

// Breaks (the bottom): an empty icon row takes no height, so the foot moves when a status comes
// (status-line-rulings.md, loka-v1wne.1).
export const Plain: Story = {
  decorators: [
    (Story) => (
      <View testID="line">
        <Story />
      </View>
    ),
  ],
  play: async ({ canvas, args, userEvent }) => {
    // Label in name: the shown text leads, then the hp band and where it goes.
    const name = 'hp 30/30 ma 10/10 mv 60/60; hp normal; opens Contents';
    const bottom = (e: HTMLElement) => e.getBoundingClientRect().bottom;
    const stats = canvas.getByRole('button', { name });
    await expect(Math.round(bottom(canvas.getByTestId('line')) - bottom(stats))).toBe(size.touch);
    await userEvent.click(stats);
    await expect(args.open.mock.calls).toEqual([[]]); // the component sends no press event
  },
};

// The sky glyph carries the time in words as its label; of it only the hour's word is shown.
export const Dusk: Story = {
  args: {
    calendar: { day: 3, hour: 18, subdivision: 5, solar: 'dusk', lunar: 'waxing_crescent' },
  },
  play: async ({ canvas }) => {
    const glyph = canvas.getByLabelText('day 3, 18:05, dusk, waxing crescent moon');
    await expect(glyph).toHaveTextContent('☉ six');
    await expect(canvas.queryByText(/day 3/)).toBeNull();
  },
};

// The day's weather shows as a word after the hour; season and tide are in its label only.
export const Weather: Story = {
  args: {
    calendar: {
      day: 1,
      hour: 0,
      subdivision: 0,
      solar: 'night',
      lunar: 'full',
      weather: 'rain',
      season: 'autumn',
      tide: 'high',
    },
  },
  play: async ({ canvas }) => {
    const sky = canvas.getByLabelText('day 1, 00:00, night, full moon, rain, autumn, high tide');
    await expect(sky).toHaveTextContent('○ twelve, rain');
    await expect(canvas.queryByText(/autumn/)).toBeNull();
  },
};

// Every sky glyph model.ts `sky` draws: the sun by its phase,
// the moon by its phase at night, the earthly branch for a phase the Book does not know.
const skies: [string, string?][] = [
  ['dawn'],
  ['day'],
  ['dusk'],
  ['night', 'new'],
  ['night', 'waxing_crescent'],
  ['night', 'first_quarter'],
  ['night', 'waxing_gibbous'],
  ['night', 'full'],
  ['night', 'waning_gibbous'],
  ['night', 'last_quarter'],
  ['night', 'waning_crescent'],
  ['night'],
  ['grain_rain'],
];
export const Sky: Story = {
  args: { position: 'standing' as never },
  render: (args) => (
    <View>
      {skies.map(([solar, lunar]) => (
        <StatusLine
          key={`${solar}-${lunar}`}
          {...args}
          calendar={{ day: 1, hour: 12, subdivision: 0, solar, lunar } as never}
        />
      ))}
    </View>
  ),
  play: async ({ canvas }) => {
    await expect(canvas.getByLabelText('day 1, 12:00, night, full moon')).toHaveTextContent('○');
    await expect(canvas.getByLabelText('day 1, 12:00, night')).toHaveTextContent('☾');
    await expect(canvas.getByLabelText('day 1, 12:00, grain rain')).toHaveTextContent('子'); // time: 3
  },
};

export const WarningHp: Story = {
  args: { resources: [pool('hp', 14, 30, 'warning'), ...rested.slice(1)] },
};

export const DangerHp: Story = {
  args: { resources: [pool('hp', 5, 30, 'danger'), ...rested.slice(1)] },
};

// Bleeding is the first status icon, in the debuff look and without a ring; the line keeps no
// bleeding text (status-line-rulings.md). Breaks (the tip): a held icon's tip covers the pools.
export const Bleeding: Story = {
  args: {
    bleeding: {
      label: 'condition.bleeding', // as kernel/ts/src/view/bleed.ts sends it
      ends_at: 40,
      hp_loss: 1,
      tick_every: 60,
      generation: 1,
      next_tick_at: 60,
    } as never,
  },
  play: async ({ canvas, args, userEvent }) => {
    const name = 'bleeding, 37s remaining, 1 HP each 60s, debuff, opens Character';
    const icon = canvas.getByRole('button', { name });
    await userEvent.hover(icon);
    const tip = await canvas.findByText('bleeding, 37s remaining');
    await expect(tip).toBeVisible();
    const pools = canvas.getByRole('button', { name: /opens Contents$/ });
    await expect(tip.parentElement!.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      pools.getBoundingClientRect().top,
    );
    await expect(canvas.queryByText(/HP each/)).toBeNull();
    await userEvent.click(icon);
    await expect(args.openCharacter).toHaveBeenCalled();
  },
};

// The status icon row above the line (Book/StatusIcon has each look); a tap opens Character, which
// keeps the tick parts (keyboard.test.ts). Breaks: durations from two minutes stop reading as
// minutes, or a permanent status (row W8) shows a time part.
export const Conditions: Story = {
  args: {
    time: 60,
    conditions: [
      {
        label: 'poisoned',
        kind: 'debuff',
        ends_at: 300,
        duration: 300,
        next_tick_at: 120,
        resource: 'hp',
        per_tick: -1,
        tick_every: 60,
      },
      {
        label: 'blessed',
        kind: 'buff',
        ends_at: 3660,
        duration: 3600,
        next_tick_at: 660,
        resource: 'mv',
        per_tick: 5,
        tick_every: 600,
      },
      {
        label: 'mighty',
        ends_at: 3660,
        duration: 7200,
        next_tick_at: 3660,
        resource: 'mv',
        tick_every: 600,
      },
      { label: 'scarred', resource: 'hp', tick_every: 60 },
    ] as never,
  },
  play: async ({ canvas, args, userEvent }) => {
    const icon = (name: string) => canvas.getByRole('button', { name: `${name}, opens Character` });
    await expect(icon('poisoned, 4m remaining, debuff')).toBeVisible();
    await expect(icon('blessed, 60m remaining, buff')).toBeVisible();
    await expect(icon('mighty, 60m remaining')).toBeVisible();
    await userEvent.click(icon('scarred'));
    await expect(args.openCharacter).toHaveBeenCalledTimes(1);
  },
};

// Pennies stay off the status line (book-ui.md#world-and-status-entry): not shown, not in the name.
export const Pennies: Story = {
  args: { resources: [...rested, pool('pennies', 12, 999, 'danger')] },
  play: async ({ canvas }) => {
    const name = 'hp 30/30 ma 10/10 mv 60/60; hp normal; opens Contents';
    await expect(canvas.getByRole('button', { name })).toBeVisible();
    await expect(canvas.queryByText(/pennies/)).toBeNull();
  },
};

// A cartridge whose only pool is a count: the button says "character".
export const OnlyPennies: Story = {
  args: { resources: [pool('pennies', 12, 999)] },
  play: async ({ canvas }) => {
    await expect(canvas.getByRole('button', { name: 'character; opens Contents' })).toBeVisible();
  },
};

export const Locked: Story = {
  args: { locked: true },
  play: async ({ canvas, args, userEvent }) => {
    const contents = canvas.getByRole('button', { name: /opens Contents/ });
    await expect(contents).toHaveAttribute('aria-disabled', 'true');
    await userEvent.setup({ pointerEventsCheck: 0 }).click(contents);
    await expect(args.open).not.toHaveBeenCalled();
  },
};

// The narrowest phone at the Max Reading size with three-digit pools: the pools take line two,
// whole, and position keeps line one (loka-x6t.86).
// Breaks: the pools stay on line one and are cut at the edge.
export const Narrow: Story = {
  globals: { viewport: { value: 'galaxyS25', isRotated: false }, reading: 'Max' },
  args: {
    calendar: { day: 3, hour: 23, subdivision: 0, solar: 'night', lunar: 'full' },
    position: 'sleeping' as never,
    openPosition: fn(),
    bleeding: Bleeding.args!.bleeding,
    resources: [pool('hp', 300, 300), pool('ma', 100, 100), pool('mv', 600, 600)],
  },
  play: async ({ canvas, canvasElement }) => {
    const stats = canvas.getByRole('button', { name: /opens Contents$/ });
    const position = canvas.getByRole('button', { name: 'sleeping, change position' });
    await expect(stats.getBoundingClientRect().right).toBeLessThanOrEqual(
      canvasElement.getBoundingClientRect().right,
    );
    await expect(position.getBoundingClientRect().height).toBe(size.touch); // one line
    await expect(stats.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      position.getBoundingClientRect().bottom, // on line two
    );
  },
};

// The prologue's five statuses on the narrowest phone (360 px) at the Standard Reading size: five
// icons below the line, bleeding first, and the line on one line (status-line-rulings.md).
// Breaks: bleeding back on the line (it wraps the pools), the row above the line, or out of order.
export const PrologueNarrow: Story = {
  globals: { viewport: { value: 'galaxyS25', isRotated: false }, reading: 'Standard' },
  decorators: [
    (Story) => (
      <View style={{ paddingHorizontal: space.xl }}>
        <Story />
      </View>
    ),
  ],
  args: {
    calendar: { day: 1, hour: 6, subdivision: 0, solar: 'dawn', lunar: 'full' },
    position: 'standing' as never,
    openPosition: fn(),
    bleeding: Bleeding.args!.bleeding,
    conditions: [
      ['condition.fed', 'buff'],
      ['condition.cold', 'debuff'],
      ['condition.refreshed', 'buff'],
      ['condition.tired', 'debuff'],
    ].map(([label, kind]) => ({ label, kind, resource: 'mv', tick_every: 1800 })) as never,
  },
  play: async ({ canvas }) => {
    const icons = canvas.getAllByRole('button', { name: /, opens Character$/ });
    await expect(icons.map((b) => b.getAttribute('aria-label')!.split(',')[0])).toEqual([
      'bleeding',
      'cold',
      'tired',
      'fed',
      'refreshed',
    ]);
    const stats = canvas.getByRole('button', { name: /opens Contents$/ });
    const position = canvas.getByRole('button', { name: /change position$/ });
    await expect(
      Math.abs(stats.getBoundingClientRect().top - position.getBoundingClientRect().top),
    ).toBeLessThan(size.touch / 2); // one line
    await expect(icons[0].getBoundingClientRect().top).toBeGreaterThanOrEqual(
      stats.getBoundingClientRect().bottom,
    );
  },
};

// The longest line on the narrowest phone at Standard: on one line, inside the padding, the position and
// the pools whole. All three pools in three digits leave no room for the longest hour and weather: they are cut.
// Breaks: a longer word or a wider gap cuts the position or runs the pools past the edge, or the hour and
// weather take two lines or lie over the pools.
export const LongestNarrow: Story = {
  ...PrologueNarrow,
  args: {
    calendar: { day: 1, hour: 12, subdivision: 0, solar: 'day', lunar: 'new', weather: 'drought' },
    position: 'standing' as never,
    openPosition: fn(),
    resources: [pool('hp', 300, 300), pool('ma', 300, 300), pool('mv', 300, 300)],
  },
  play: async ({ canvas, canvasElement, args }) => {
    const stats = canvas.getByRole('button', { name: /opens Contents$/ }).getBoundingClientRect();
    const position = canvas.getByRole('button', { name: /change position$/ });
    await expect(position.getBoundingClientRect().top).toBe(stats.top);
    const word = canvas.getByText(args.position as string);
    await expect(word.scrollWidth).toBeLessThanOrEqual(word.clientWidth); // no ellipsis
    await expect(position.getBoundingClientRect().right).toBeLessThanOrEqual(stats.left);
    const sky = canvas.getByText(/twelve, drought/).getBoundingClientRect();
    await expect(sky.height).toBe(type.small.lineHeight);
    await expect(stats.right).toBeLessThanOrEqual(
      canvasElement.getBoundingClientRect().right - space.xl,
    );
  },
};

// Six icons, the most the row shows (five and +N take as many), on the narrowest phone: one row
// inside the 328 px between the footer's padding (status-line-rulings.md: 264 px of boxes).
// Breaks: a gap or a larger box that wraps the sixth icon or runs it past the padding.
export const SixNarrow: Story = {
  ...PrologueNarrow,
  args: {
    ...PrologueNarrow.args,
    conditions: [
      ...(PrologueNarrow.args!.conditions as never[]),
      { label: 'condition.soaked', kind: 'debuff', resource: 'mv', tick_every: 1800 },
    ] as never,
  },
  play: async ({ canvas, canvasElement }) => {
    const icons = canvas.getAllByRole('button', { name: /, opens Character$/ });
    await expect(icons).toHaveLength(6);
    const boxes = icons.map((b) => b.getBoundingClientRect());
    await expect(new Set(boxes.map((b) => b.top)).size).toBe(1); // one row
    const line = canvas.getByRole('button', { name: /opens Contents$/ }).getBoundingClientRect();
    const right = canvasElement.getBoundingClientRect().right - space.xl;
    await expect(boxes[5].right).toBeLessThanOrEqual(right);
    await expect(line.right).toBeLessThanOrEqual(right);
  },
};

// The status line's text as laid out, one string per line: a text node below the position
// button's box is on line two.
const lines = (root: HTMLElement, position: HTMLElement) => {
  const split = position.getBoundingClientRect().bottom;
  const out: string[][] = [[], []];
  const walk = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = walk.nextNode(); n; n = walk.nextNode()) {
    const range = document.createRange();
    range.selectNodeContents(n);
    const r = range.getBoundingClientRect();
    if (n.textContent) out[r.top + r.height / 2 > split ? 1 : 0]!.push(n.textContent);
  }
  return out.map((l) => l.join(' ').replace(/\s+/g, ' ').trim()).filter(Boolean);
};
// At 390 px, inside the page's margins: 358 px wide.
const rainy: Story = {
  globals: { viewport: { value: 'iphone13', isRotated: false } },
  decorators: [
    (Story) => (
      <View style={{ paddingHorizontal: space.xl }}>
        <Story />
      </View>
    ),
  ],
  args: {
    calendar: { day: 1, hour: 0, subdivision: 0, solar: 'night', lunar: 'full', weather: 'rain' },
    position: 'standing' as never,
    openPosition: fn(),
    resources: [pool('hp', 10, 10), pool('ma', 5, 5), pool('mv', 100, 100)],
  },
};

// The line count follows the text size alone (book-ui.md, World and status entry): two above Standard,
// also where one would fit. Breaks: longer numbers or a longer word add a line and move the foot.
export const TwoLinesLarge: Story = {
  ...rainy,
  globals: { ...rainy.globals, reading: 'Large' },
  play: async ({ canvas, canvasElement }) => {
    const position = canvas.getByRole('button', { name: 'standing, change position' });
    await expect(lines(canvasElement, position)).toEqual([
      '○ twelve, rain · standing',
      'hp 10/10 ma 5/5 mv 100/100',
    ]);
  },
};

// Breaks: a dot before hp (it would start line two), the pools split, or the break falls elsewhere.
export const WrapsAtMax: Story = {
  ...rainy,
  globals: { ...rainy.globals, reading: 'Max' },
  play: async ({ canvas, canvasElement }) => {
    const position = canvas.getByRole('button', { name: 'standing, change position' });
    await expect(lines(canvasElement, position)).toEqual([
      '○ twelve, rain · standing',
      'hp 10/10 ma 5/5 mv 100/100',
    ]);
  },
};

// Breaks: Tap loses its minHeight; a type.small position reaches size.touch by minHeight alone.
export const Position: Story = {
  args: { position: 'standing' as never, openPosition: fn() }, // a Key, shown as is
  play: async ({ canvas }) => {
    const button = canvas.getByRole('button', { name: 'standing, change position' });
    await expect(button.getBoundingClientRect().height).toBe(size.touch);
  },
};
