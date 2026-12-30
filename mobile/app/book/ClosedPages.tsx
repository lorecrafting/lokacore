// The closed book (book-ui.md, The closed book): the two pages of a story that has ended.
import { useState } from 'react';
import type { ChronicleDay } from './chronicle.ts';
import { LABEL } from './labels.ts';
import { AwayRecap } from './lines.tsx';
import { LINK } from './model.ts';
import { paragraphs } from './notices.tsx';
import { Control, Page } from './pages.tsx';
import { usePalette, useType } from './palette.ts';

/**
 * The closing Chronicle: the days the player lived, in order, every day open.
 * - Use: Body, once the story has ended; any page the closed book does not have shows this one.
 * - Rules: the Credits page's shape. A day is the away recap's heading and lines. The days are read
 *   once, as the page opens. Its one control opens the afterword.
 * - Story: ClosedPages.stories.tsx
 */
export function ChroniclePage(p: { days: () => readonly ChronicleDay[]; afterword: () => void }) {
  const [days] = useState(p.days);
  return (
    <Page title={LABEL.chronicle} foot={<Control label={LABEL.afterword} onPress={p.afterword} />}>
      {days.map((d) => (
        <AwayRecap key={d.day} heading={`${LABEL.day} ${d.day}`} open lines={d.lines} />
      ))}
    </Page>
  );
}

/**
 * The afterword: the author's own paragraphs, then the last controls of the book.
 * - Use: Body, from the closing Chronicle.
 * - Rules: the Credits page's shape, in body prose. A web link is an inline link with the role
 *   "link", named by its words; the shell opens it outside, and the page stays whether it opens or not.
 * - Story: ClosedPages.stories.tsx
 */
export function AfterwordPage(p: {
  lines: readonly string[];
  openLink: (url: string) => void;
  back: () => void;
  settings: () => void;
  startOver: () => void;
}) {
  const [c, t] = [usePalette(), useType()];
  const links = new Map(
    p.lines.flatMap((line) =>
      [...line.matchAll(LINK)].map((m) => [m[2], () => p.openLink(m[2])] as const),
    ),
  );
  const foot = (
    <>
      <Control label={LABEL.chronicle} onPress={p.back} />
      <Control label={LABEL.settings} onPress={p.settings} />
      <Control label={LABEL.startOver} onPress={p.startOver} />
    </>
  );
  return (
    <Page title={LABEL.afterword} foot={foot}>
      {paragraphs(c, t, p.lines.join('\n\n'), links, 'link')}
    </Page>
  );
}
