// AwayRecap: a room log entry's grouped lines after an absence (AwayRecap's doc comment); in
// place on World: Pages/Room, Away recap.
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { expect } from 'storybook/test';
import { LABEL } from '../book/labels.ts';
import { AwayRecap } from '../book/lines.tsx';

const meta = {
  title: 'Book/AwayRecap',
  component: AwayRecap,
  args: {
    lines: [
      { line: 'The poison burns in your veins.', count: 11 },
      { line: 'The poison fades from your blood.', count: 1 },
      { line: 'Maud leaves.', count: 6 },
      { line: 'Maud arrives.', count: 6 },
    ],
  },
} satisfies Meta<typeof AwayRecap>;
export default meta;
type Story = StoryObj<typeof meta>;

// Breaks: the grouped lines show before the tap, or the heading's name does not say a tap shows them.
export const Collapsed: Story = {
  play: async ({ canvas }) => {
    await expect(canvas.queryByText(/poison burns/)).toBeNull();
    await expect(canvas.getByRole('button', { name: `${LABEL.awayRecap}, show` })).toBeVisible();
  },
};

// Breaks: the heading does not open the lines, a count is missing or shown for a single line, or
// the open heading's name does not say a tap hides them.
export const Open: Story = {
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: `${LABEL.awayRecap}, show` }));
    await expect(canvas.getByText('The poison burns in your veins. (11 times)')).toBeVisible();
    await expect(canvas.getByText('The poison fades from your blood.')).toBeVisible();
    await expect(canvas.getByRole('button', { name: `${LABEL.awayRecap}, hide` })).toBeVisible();
  },
};

const notes = [
  'You have The bounty still open.',
  'You have The rock, The fire, The mill and 2 more on your mind.',
];

// Breaks: the notes wait for the tap, or come before the heading; one line told has no heading to open it.
export const Notes: Story = {
  args: { lines: [{ line: 'The rain stops.', count: 1 }], notes },
  play: async ({ canvas }) => {
    const top = (e: HTMLElement) => e.getBoundingClientRect().top;
    const heading = canvas.getByRole('button', { name: `${LABEL.awayRecap}, show` });
    await expect(top(canvas.getByText(notes[0]!))).toBeGreaterThan(top(heading));
    await expect(top(canvas.getByText(notes[1]!))).toBeGreaterThan(
      top(canvas.getByText(notes[0]!)),
    );
  },
};

// Break: with nothing told, a heading that opens nothing is drawn.
export const NothingTold: Story = {
  args: { lines: [], notes },
  play: async ({ canvas }) => {
    await expect(canvas.getByText(notes[0]!)).toBeVisible();
    await expect(canvas.queryByRole('button')).toBeNull();
  },
};

// The Chronicle's day (book-ui.md, Chronicle details): a story point's line in body type, named as one.
// Breaks: the milestone line keeps the log look or loses its ", story point" name; another line gains it.
export const Milestone: Story = {
  args: {
    heading: 'Day 7',
    open: true,
    milestone: (line: string) => line === 'The poison fades from your blood.',
  },
  play: async ({ canvas }) => {
    await expect(
      canvas.getByLabelText('The poison fades from your blood., story point'),
    ).toBeVisible();
    await expect(canvas.queryByLabelText(/poison burns.*story point/)).toBeNull();
  },
};

// A closed fight in its room's log (book-ui.md, After a fight).
// Breaks: the heading is not the fight's title, or its rounds run together when opened.
export const Fight: Story = {
  args: {
    heading: 'You attack a goblin!',
    rounds: true,
    lines: [
      { line: 'You hit a goblin hard.', count: 1 },
      { line: 'A goblin hits you.', count: 1 },
      { line: 'You miss a goblin.', count: 1, round: true },
    ],
  },
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(canvas.getByRole('button', { name: 'You attack a goblin!, show' }));
    const top = (t: string) => canvas.getByText(t).getBoundingClientRect().top;
    const line = top('A goblin hits you.') - top('You hit a goblin hard.');
    await expect(top('You miss a goblin.') - top('A goblin hits you.')).toBeCloseTo(2 * line, 0);
  },
};
