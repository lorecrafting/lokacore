// StatusGlyph in the browser: plain SVG, not Skia, whose every draw leaves a WebGL context behind for good
// (docs/lessons/mobile.md, loka-egye0).
import { size, space } from './tokens.ts';

const SIDE = size.statusIcon - space.md; // as StatusGlyph.tsx

/**
 * One statusGlyphs.ts drawing, the same look as the phone's.
 * - Use: StatusIcon's Disc only, by `./StatusGlyph`.
 * - Rules: aria-hidden; the icon's name carries the label.
 * - Story: StatusIcon.stories.tsx
 */
export default function StatusGlyph(p: { d: string; ink: string }) {
  return (
    <svg aria-hidden width={SIDE} height={SIDE} viewBox="0 0 24 24">
      <path
        d={p.d}
        fill="none"
        stroke={p.ink}
        strokeWidth={2.5}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
