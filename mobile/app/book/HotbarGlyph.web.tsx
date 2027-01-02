// HotbarGlyph in the browser: a still slot is plain SVG, as StatusGlyph.web.tsx; only a cooling one, whose wedge
// moves, keeps Skia's canvas.
import type { ComponentProps } from 'react';
import Drawn, { frame } from './HotbarGlyph.tsx';
import { usePalette } from './palette.ts';
import { size } from './tokens.ts';

const { SIDE, MID, R, W, INK } = frame;

/**
 * One hotbar slot's Inked drawing, the same look as the phone's.
 * - Use: Hotbar's slots only, by `./HotbarGlyph`.
 * - Rules: aria-hidden; the slot's name carries the label.
 * - Story: CombatPage.stories.tsx
 */
export default function HotbarGlyph(p: ComponentProps<typeof Drawn>) {
  const c = usePalette();
  if (p.state === 'cooling') return <Drawn {...p} />;
  return (
    <svg aria-hidden width={SIDE} height={SIDE}>
      {p.state === 'empty' ? (
        <circle
          cx={MID}
          cy={MID}
          r={R - size.rule / 2}
          fill="none"
          stroke={c.line}
          strokeWidth={size.rule}
        />
      ) : (
        <>
          <circle cx={MID} cy={MID} r={R} fill={p.state === 'barred' ? c.dim : c.fg} />
          <svg x={MID - INK / 2} y={MID - INK / 2} width={INK} height={INK} viewBox="0 0 24 24">
            <path
              d={p.d}
              fill="none"
              stroke={c.bg}
              strokeWidth={W}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </>
      )}
    </svg>
  );
}
