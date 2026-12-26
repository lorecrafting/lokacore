// About this room (docs/system/book-ui.md, A room's own page): the last line of its page, shut until pressed: its
// area, the parts used rarely, what uses it, and Delete.
import type { ReactNode } from 'react';
import { View } from 'react-native';
import type { MapRoom } from '../../../../kernel/ts/play/map.ts';
import { moveTo } from './areapick.tsx';
import { opened, toggle } from './formwrite.ts';
import { areaName } from './homes.tsx';
import { known } from './known.ts';
import { foot, row } from './roomedit.tsx';
import { act } from './sheet.tsx';
import { referrers } from './thing.tsx'; // a cycle: read at render time only

const WORDS = {
  about: 'About this room',
  in: (area: string) => `Area: ${area}`,
  fields: 'Fields',
};
// its words and exits are the page's own; the rest, as Fields has them
const RARE = [
  'dark',
  'dark_description',
  'variants',
  'sound',
  'ambient',
  'cues',
  'tags',
  'sanctuary',
  'site',
  'locks',
  'actions',
  'zones',
];
/** Room `r`'s last line, and under it, open, the rest of it. */
export function about(r: MapRoom): ReactNode {
  const fold = aboutKey(r);
  const open = opened.has(fold);
  return (
    <View key="about">
      <View style={row}>{act(WORDS.about, () => toggle(fold), open, 'about')}</View>
      {open && aboutRows(r)}
    </View>
  );
}
export const aboutKey = (r: MapRoom) => `about ${r.ref}`;
/** What is rare of room `r`: its area, its fields used seldom, its file and Delete. */
export function aboutRows(r: MapRoom): ReactNode[] {
  const { area, file } = r;
  return [
    area && (
      <View key="area" style={row}>
        {act(WORDS.in(areaName(area)), () => known.open(`area:${area}`))}
      </View>
    ),
    moveTo(r),
    file && known.first(file, RARE),
    file && (
      <View key="fields" style={row}>
        {act(WORDS.fields, () => known.open(`def:${file}`))}
      </View>
    ),
    foot(r.key, file, `room:${r.key}`, file ? referrers(file) : undefined),
  ];
}
