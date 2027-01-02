import type { Preview } from '@storybook/react-native-web-vite';
import { View } from 'react-native';
import { configure, waitFor } from 'storybook/test';
import { PaletteContext, TypeContext, useFocusRing } from '../book/palette.ts';
import { readingType } from '../book/reading.ts';
import { color, motion, reading } from '../book/tokens.ts';
import { boxesApart } from '../stories/boxes.ts';
import './picker/overlay.ts'; // the Loka picker's hover/pin layer (manager side: picker/manager.tsx)

const device = (
  name: string,
  width: number,
  height: number,
  type: 'mobile' | 'tablet' | 'desktop' = 'mobile',
) => ({
  name,
  styles: { width: `${width}px`, height: `${height}px` },
  type,
});

// The Reading size the stories render at; Max is the cap a large system font scale reaches.
const readings = {
  Standard: reading.standard,
  Large: reading.large,
  Larger: reading.larger,
  Max: reading.cap,
};

// The Book's live region (lines.tsx Heard) repeats page lines for a screen reader: a play's text
// query reads the page, not the region (Heard.stories.tsx reads the region).
configure({ defaultIgnore: 'script, style, [aria-live] *' });

// The colour of every word on the page, and the opacity of all that holds one.
const inks = (page: HTMLElement) =>
  [...page.querySelectorAll('*')]
    .filter((e) => e.textContent)
    .map((e) => `${getComputedStyle(e).color} ${getComputedStyle(e).opacity}`)
    .join();
// Until no word dries, fades or lifts any more: a colour halfway there fails axe's contrast by chance (loka-48lzs). At
// most 20 looks: ink that never rests is axe's to judge. A look apart is longer than the lag a line waits before it dries.
const dried = async (page: HTMLElement) => {
  let was;
  for (let look = 0, now = inks(page); look < 20 && now !== was; look++) {
    was = now;
    await new Promise((done) => setTimeout(done, 2 * motion.dry.lag));
    now = inks(page);
  }
};

const preview: Preview = {
  tags: ['autodocs'], // each component's doc comment on its Docs page (BOOK-UI-COMPONENTS.md, Component catalogue)
  globalTypes: {
    palette: {
      description: 'Book palette (tokens.ts color)',
      toolbar: {
        title: 'Palette',
        icon: 'paintbrush',
        items: Object.keys(color),
        dynamicTitle: true,
      },
    },
    reading: {
      description: 'Reading size (book-ui.md, World and status entry)',
      toolbar: {
        title: 'Reading',
        icon: 'paragraph',
        items: Object.keys(readings),
        dynamicTitle: true,
      },
    },
    // System/Data model's selection and layer filter, so a URL can carry them (no toolbar).
    node: { description: 'System/Data model: the selected contract' },
    layer: { description: 'System/Data model: the layer filter' },
  },
  initialGlobals: {
    palette: 'light',
    reading: 'Standard',
    viewport: { value: 'iphone11', isRotated: false },
  },
  parameters: {
    layout: 'fullscreen',
    options: {
      storySort: {
        order: [
          'System',
          [
            'Overview',
            'Data model',
            'Command lifecycle',
            'Capabilities',
            'Save',
            'Checks',
            'Toolbox',
            'Beads',
          ],
          'Docs',
          'Book',
          'Pages',
          [
            'Room',
            'NPC',
            'Notices',
            'Item',
            'Combat',
            'Map',
            'Sections',
            'Chapter and scene',
            'Recovery',
          ],
          'Live',
        ],
      },
    },
    viewport: {
      options: {
        // Phones, narrow to wide, then tablets. Sizes are CSS px, portrait (yesviz.com).
        galaxyS25: device('Galaxy S25', 360, 780),
        iphoneSE: device('iPhone SE', 375, 667),
        iphone13: device('iPhone 13/14/16e', 390, 844),
        iphone15: device('iPhone 15/16', 393, 852),
        iphone17: device('iPhone 17/17 Pro', 402, 874),
        pixel7: device('Pixel 7', 412, 915),
        iphone11: device('iPhone 11', 414, 896),
        pixel9: device('Pixel 9/10', 412, 924),
        iphoneAir: device('iPhone Air', 420, 912),
        iphone17ProMax: device('iPhone 17 Pro Max', 440, 956),
        // tablets: the centred page width and the footer rules
        ipadMini: device('iPad mini', 744, 1133, 'tablet'),
        ipad11: device('iPad 11th gen/Air 11', 820, 1180, 'tablet'),
        ipadPro11: device('iPad Pro 11', 834, 1210, 'tablet'),
        ipadAir13: device('iPad Air 13', 1024, 1366, 'tablet'),
        ipadPro13: device('iPad Pro 13', 1032, 1376, 'tablet'),
        // a desktop browser: the web Book's capped page column (book-ui.md, Page column)
        desktop: device('Desktop', 1440, 900, 'desktop'),
      },
    },
    // Fail the smoke on any axe violation, colour contrast included.
    a11y: { test: 'error' },
  },
  // Label in name (book-ui.md): every button's accessible name starts with its shown text (a run of
  // whitespace as one space); a button that shows no text (the minimap at rest, whose stair words
  // are aria-hidden drawing) or is not rendered (a status icon behind the +N disc) is skipped.
  // On a page, each press has its own touch-sized box (stories/boxes.ts), once a leaving icon's fade ends.
  afterEach: async ({ canvasElement, title }) => {
    if (title.startsWith('Pages/')) await waitFor(() => boxesApart(canvasElement));
    const words = (s: string) => s.replace(/\s+/g, ' ').trim();
    for (const b of canvasElement.querySelectorAll<HTMLElement>('[role="button"], button')) {
      if (b.closest('[aria-hidden="true"]') && !b.checkVisibility()) continue;
      const hidden = [...b.querySelectorAll<HTMLElement>('[aria-hidden="true"]')];
      hidden.forEach((n) => (n.style.display = 'none'));
      const shown = words(b.innerText); // innerText: laid-out lines, so blocks keep their break
      hidden.forEach((n) => (n.style.display = ''));
      const name = words(b.getAttribute('aria-label') ?? shown);
      if (shown && !name.startsWith(shown))
        throw new Error(`label in name: "${name}" does not start with "${shown}"`);
    }
    await dried(canvasElement); // axe reads the page next
  },
  decorators: [
    (Story, { globals, title }) => {
      const c = color[globals.palette as keyof typeof color] ?? color.light;
      // A Live Book and SaveError ring in their own palette.
      useFocusRing(title === 'Live' || title === 'Pages/Recovery' ? undefined : c);
      return (
        <PaletteContext.Provider value={c}>
          <TypeContext value={readingType(readings[globals.reading as keyof typeof readings] ?? 1)}>
            {/* The page's paper, so axe measures contrast against the real background. */}
            <View style={{ backgroundColor: c.bg, minHeight: '100vh' as never, flex: 1 }}>
              <Story />
            </View>
          </TypeContext>
        </PaletteContext.Provider>
      );
    },
  ],
};
export default preview;
