// EntityLine: a row that opens a detail (EntityLine's doc comment).
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { View } from 'react-native';
import { expect, fn } from 'storybook/test';
import { EntityLine } from '../book/lines.tsx';
import { size } from '../book/tokens.ts';

const meta = {
  title: 'Book/EntityLine',
  component: EntityLine,
  args: {
    name: 'Demo person',
    rest: ' is here.',
    note: 'He carries a long pole.',
    onPress: fn(),
  },
} satisfies Meta<typeof EntityLine>;
export default meta;
type Story = StoryObj<typeof meta>;

// Breaks: the whole line is not one button whose name leads with its shown text (name, rest, note)
// then ", open", or a press is dropped.
export const NpcWithCarriedNote: Story = {
  play: async ({ canvas, args, userEvent }) => {
    const name = 'Demo person is here. He carries a long pole., open';
    await userEvent.click(canvas.getByRole('button', { name }));
    await expect(args.onPress.mock.calls).toEqual([[]]); // the component sends no press event
  },
};

export const Item: Story = {
  args: { name: 'A brass lantern', note: undefined },
};

// Breaks: a note under a bare name (no `rest`) shows text its name does not read; the axe run (label-content-name-mismatch) fails.
export const ItemWithNote: Story = {
  args: { name: 'A brass lantern', rest: undefined, note: 'It is unlit.' },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByRole('button', { name: 'A brass lantern It is unlit., open' }),
    ).toBeVisible();
  },
};

export const Held: Story = {
  args: {
    name: 'a brass lantern',
    rest: undefined,
    note: undefined,
  },
};

export const Worn: Story = {
  args: { name: 'a wool cloak', rest: undefined, note: undefined },
};

export const Inside: Story = {
  args: {
    name: 'A tallow candle',
    rest: undefined,
    note: undefined,
  },
};

export const NoticeWithRemainingCount: Story = {
  args: { name: 'Ferry passage', rest: ' (3)', note: undefined },
};

export const ContentsRow: Story = {
  args: { name: 'Character', rest: undefined, note: undefined },
};

// A run of lines, as in Here. Breaks: a line's box meets the next one's, so a tap near an edge opens
// its neighbour; or the note line loses the space above and below its two lines.
export const Run: Story = {
  render: (args) => (
    <View>
      <EntityLine name="Demo person" rest=" is here." onPress={fn()} />
      <EntityLine name="Nell" rest=" is here." onPress={args.onPress} />
      <EntityLine name="A brass lantern" rest=" lies here." note="It is unlit." onPress={fn()} />
    </View>
  ),
  play: async ({ canvas, args, userEvent, globals }) => {
    // The note line's box per Reading size: two of type.body's lines (28 x 1, 1.15, 1.3, 1.5,
    // rounded) and the space that tops one line up to 44.
    const two = { Standard: 72, Large: 76, Larger: 80, Max: 86 }[globals.reading as string];
    const [first, second, third] = canvas.getAllByRole('button');
    const box = (e: Element) => e.getBoundingClientRect();
    await expect(box(second).height).toBe(size.touch);
    await expect(box(second).top).toBe(box(first).bottom);
    await expect(box(third).top).toBe(box(second).bottom);
    await expect(box(third).height).toBe(two);
    await userEvent.click(second);
    await expect(args.onPress.mock.calls).toEqual([[]]); // the component sends no press event
  },
};
