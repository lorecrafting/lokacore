// About this room (docs/design/build-open-page.md, The page; slice 7): the last line of its page, shut until pressed: its
// area, the parts used rarely, what uses it, and Delete.
import type { ReactNode } from 'react';
import { TextInput, View } from 'react-native';
import type { MapRoom } from '../../../../kernel/ts/play/map.ts';
import { ink } from './build.ts';
import { RULED } from './fieldstyle.ts';
import { opened, toggle } from './formwrite.ts';
import { areaName } from './homes.tsx';
import { known } from './known.ts';
import { ed, foot, inRow, row, run } from './roomedit.tsx';
import { act } from './sheet.tsx';
import { referrers } from './thing.tsx'; // a cycle: read at render time only

const WORDS = {
  about: 'About this room',
  area: 'Area',
  in: (area: string) => `Area: ${area}`,
  move: 'Move to area',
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
// read at render: roomedit.tsx's imports reach this file, so inRow is not set yet at load
const field = () => ({
  ...inRow,
  flex: 1, // mutate-skip: layout
  minWidth: '50%' as const, // mutate-skip: layout; past half the row Move wraps below, not squeeze it
  ...RULED,
});
const drafts = new Map<string, string>(); // each room's area, as typed
/** Move to area: the field's area, or none when it is empty. */
export const moveTo = (r: MapRoom) => (
  <View key="move" style={row}>
    <TextInput
      defaultValue={drafts.get(r.key) ?? r.area ?? ''} // drawn again, it shows what Move sends
      placeholder={WORDS.area}
      placeholderTextColor={ink('dim')}
      accessibilityLabel={WORDS.area}
      onChangeText={(d) => void drafts.set(r.key, d)}
      style={field()}
    />
    {act(
      WORDS.move,
      () => void run(() => ed.move(r, (drafts.get(r.key) ?? r.area ?? '').trim() || null)),
    )}
  </View>
);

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
