// The closed book (book-ui.md, The closed book): the closing Chronicle and the afterword. Lines are stand-ins.
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { expect, fn } from 'storybook/test';
import { AfterwordPage, ChroniclePage } from '../book/ClosedPages.tsx';

const meta: Meta = {
  tags: ['!autodocs'],
  title: 'Pages/Closed book',
  component: ChroniclePage,
  subcomponents: { AfterwordPage } as never,
};
export default meta;

const day = (n: number, line: string) => ({
  day: n,
  lines: [{ line, count: 1 }],
  milestones: new Set([line]),
});
const afterword = fn();
// Breaks: an earlier day starts closed, or a control other than the afterword's is drawn.
export const Chronicle: StoryObj = {
  render: () => (
    <ChroniclePage
      days={() => [day(1, 'A dart pricks your arm.'), day(7, 'You find the lost child.')]}
      afterword={afterword}
    />
  ),
  play: async ({ canvas, userEvent }) => {
    await canvas.findByText('A dart pricks your arm.');
    await canvas.findByText('You find the lost child.');
    const names = canvas.getAllByRole('button').map((b) => b.getAttribute('aria-label'));
    await expect(names).toEqual(['Day 1, hide', 'Day 7, hide', 'Afterword']);
    await userEvent.click(canvas.getByRole('button', { name: 'Afterword' }));
    await expect(afterword).toHaveBeenCalledOnce();
  },
};

const openLink = fn();
// Breaks: a link is not announced as a link by its own words, or hands the shell another address.
export const Afterword: StoryObj = {
  render: () => (
    <AfterwordPage
      lines={['A first paragraph.', 'A last one, with [a demo page](https://example.com/demo).']}
      openLink={openLink}
      back={() => {}}
      settings={() => {}}
      startOver={() => {}}
    />
  ),
  play: async ({ canvas, userEvent }) => {
    await userEvent.click(await canvas.findByRole('link', { name: /^a demo page/ }));
    await expect(openLink).toHaveBeenCalledWith('https://example.com/demo');
  },
};
