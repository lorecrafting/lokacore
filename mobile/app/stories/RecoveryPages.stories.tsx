// C row Pages, Recovery: shell states, hand props over the
// first room's view; SaveError has no game.
import type { Meta, StoryObj } from '@storybook/react-native-web-vite';
import { fn } from 'storybook/test';
import { SaveError } from '../SaveError.tsx';
import type { Failed } from '../../packages/game-view/session.ts';
import { pageStory } from './screen.tsx';
import firstRoom from './views/room-first.json';

const meta: Meta = { title: 'Pages/Recovery', component: SaveError, tags: ['!autodocs'] };
export default meta;
const failed = (
  kind: Failed['kind'],
  message: string,
  startOver = true, // never for another version's save or a lock (session.ts offered)
) => ({
  render: () => (
    <SaveError failed={{ kind, message, startOver }} startOver={fn()} tryAgain={fn()} />
  ),
});

export const SaveErrorRelease: StoryObj = {
  ...failed('pinned_release_missing', 'pinned_release_missing', false),
  name: 'Save error: release missing',
};
export const SaveErrorFormat: StoryObj = {
  ...failed('unsupported_save_format', 'unsupported_save_format', false),
  name: 'Save error: format',
};
export const SaveErrorCorrupt: StoryObj = {
  ...failed('save_corrupt', 'row 4 failed its hash'),
  name: 'Save error: corrupt',
};
export const SaveErrorCopy: StoryObj = {
  render: () => (
    <SaveError
      failed={{ kind: 'save_corrupt', message: '', startOver: true, spare: 20261231 }}
      startOver={fn()}
      playOn={fn()}
    />
  ),
  name: 'Save error: corrupt, with a spare copy',
};
export const SaveErrorKept: StoryObj = {
  ...failed(undefined, 'disk I/O error', false),
  name: 'Save error: sound save',
};
export const SaveErrorCartridge: StoryObj = {
  // dev only (save.md): the error's own text; a save the files cannot restore starts over in place
  ...failed('cartridge_error', 'the saved world does not fit the cartridge'),
  name: 'Save error: cartridge (dev)',
};
export const SaveErrorLocked: StoryObj = {
  ...failed(
    undefined, // the lock is untyped (session.ts Failed)
    'Access Handles cannot be created if there is another open Access Handle',
    false,
  ),
  name: 'Save error: lock sentence',
};
export const Fault: StoryObj = {
  ...pageStory(firstRoom, { fault: 'The save file is full.' }),
  name: 'Fault',
};
export const Stopped: StoryObj = {
  ...pageStory(firstRoom, { fault: 'Time stopped: budget_exceeded', stopped: true }),
  name: 'Fault: a rule that failed',
};
export const Pending: StoryObj = {
  ...pageStory(firstRoom, { pending: true }),
  name: 'Pending save',
};
export const CatchingUp: StoryObj = {
  ...pageStory(firstRoom, { catchingUp: true }),
  name: 'Catching up',
};
