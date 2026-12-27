// Build's design language (author/build/quiet.tsx): every part its pages are made of, together, as an item and a quest use
// them. There is no other description of them to keep in step.
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { useState } from 'react';
import { View } from 'react-native';
import { expect } from 'storybook/test';
import * as quiet from '../author/build/quiet.tsx';

const LATE = (press: () => void) => [
  quiet.sentence([{ key: 'late', text: '2h', open: false, press }, ' after it starts.'], true),
  quiet.name('Reeve', () => {}),
];
const ALDOUS = { key: 'who', text: 'Aldous', open: false, press() {}, leads() {} }; // a name at rest
const LONG = { key: 'long', text: '3h', open: false, press() {} }; // a value that starts its line
function Parts() {
  const [open, turn] = useState('');
  const flip = (k: string) => () => turn(open === k ? '' : k);
  const editing = open === 'said' || open === 'chance';
  const fold = (k: string, body: string) => ({
    ...{ open: open === k, turn: flip(k), body: () => quiet.words(body) },
  });
  const chance = {
    ...{ key: 'chance', text: '60', open: open === 'chance' },
    press: () => turn(open === 'chance' ? 'said' : 'chance'),
  };
  return (
    <View>
      {quiet.line('Edit the words', open === 'words', flip('words'), quiet.words('A plain blade.'))}
      {quiet.line('Edit what it is', editing, () => turn(editing ? '' : 'said'), [
        quiet.sentence(['A weapon. It hits ', chance, '% of the time. ', ALDOUS, ' has it.'], editing), // prettier-ignore
        open === 'chance' && quiet.picker(quiet.words('60')),
      ])}
      {quiet.line('Edit how long', true, () => {}, quiet.sentence([LONG, ' long.'], true))}
      {quiet.fold('Behind this page: 2 rules', open === 'behind', flip('behind'), () =>
        quiet.words('When the player enters'),
      )}
      {quiet.ask('Ask for a bed', 'bed', flip('bed'), open === 'bed')}
      {open === 'bed' && quiet.reply(quiet.words('Two pennies.'))}
      {quiet.path([
        { key: 'a', head: 'Begins', children: quiet.words('Take the letter to Wat.') },
        { key: 'n', head: 'Then it ends', children: null },
        {
          ...{ key: 'b', head: 'Too late' },
          children: quiet.line('Edit when', true, flip('late'), LATE(flip('late'))),
        },
      ])}
      {quiet.dots(3, open === 'dot' ? 1 : 0, (n) => `Page ${n}`, flip('dot'))}
      {quiet.foot(fold('add', 'Food'), fold('rest', 'Tags'))}
    </View>
  );
}
const meta = { title: 'Build/Quiet parts', component: Parts } satisfies Meta<typeof Parts>;
export default meta;

export const All: StoryObj<typeof meta> = {
  play: async ({ canvas, userEvent }) => {
    await expect(canvas.queryByRole('button', { name: '60' })).toBeNull(); // read, before it is edited
    const pencil = canvas.getByRole('button', { name: 'Edit what it is' });
    await userEvent.click(pencil);
    await expect(pencil).toHaveAttribute('aria-expanded', 'true');
    await userEvent.click(canvas.getByRole('button', { name: '60' }));
    await expect(canvas.getByRole('button', { name: '60' })).toHaveAttribute('aria-expanded', 'true'); // prettier-ignore
    await userEvent.click(canvas.getByRole('button', { name: 'Ask for a bed' }));
    await expect(canvas.getByText('Two pennies.')).toBeVisible();
    const behind = canvas.getByRole('button', { name: 'Behind this page: 2 rules' });
    await expect(canvas.queryByText('When the player enters')).toBeNull();
    await userEvent.click(behind);
    await expect(behind).toHaveAttribute('aria-expanded', 'true');
    await expect(canvas.getByText('When the player enters')).toBeVisible();
    const second = canvas.getByRole('button', { name: 'Page 2' });
    await userEvent.click(second);
    await expect(second).toHaveAttribute('aria-current', 'true');
    // Breaks: a short value at the start of a line (one not set in, as a stop's is) covered by the touch box of its pencil
    const long = canvas.getByRole('button', { name: '3h' });
    long.scrollIntoView({ block: 'center' });
    const { left, top, height } = long.getBoundingClientRect();
    const hit = document.elementFromPoint(left + 2, top + height / 2); // the value's words, within its button
    await expect(hit?.closest('[role=button]')).toBe(long);
  },
};
