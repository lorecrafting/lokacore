// The hotbar's rig: fight views checked against the schema, and the strip's slots as the mounted Book draws them.
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import { validate } from '../../../authority/local-story/__tests__/validate.ts';
import { nodes, view } from './combat-book.test.ts';
import { pressable } from './control.test.ts';
import type { mounted } from './mounted.ts';

// The slot drawing's hosts as leaves, so its Inked elements are readable (as effects_turn.test.ts).
const stubs: Record<string, string> = {
  '@shopify/react-native-skia':
    "export const Canvas='Canvas',Circle='Circle',Group='Group',Path='Path';",
  'react-native-reanimated':
    'export const Easing={linear:t=>t},useDerivedValue=f=>({value:f()}),useReducedMotion=()=>false,' +
    'useSharedValue=value=>({value}),withTiming=v=>v;',
};
registerHooks({
  resolve: (specifier, context, next) =>
    stubs[specifier]
      ? { url: `data:text/javascript,${encodeURIComponent(stubs[specifier])}`, shortCircuit: true }
      : next(specifier, context),
});
(globalThis as any).CanvasKit = {}; // so the slots' lazy drawings are drawn, their props readable

export const act = (action_key: string, more = {}) => ({
  action_key,
  label: `action.${action_key}`,
  available: true,
  input: [],
  target: { kind: 'none' },
  ...more,
});
export const barred = { available: false, reason: { code: 'invalid_state' } };
// A rat fight with the base flee and stand, Cast offered, and `more` actions and spell words.
export const fight = (more: object[], spell_words?: object[], extra = {}) => {
  const v = view({
    actions: [...(view() as any).actions, act('cast'), ...more],
    ...(spell_words && { spell_words }),
    ...extra,
  });
  const id = '00000000-0000-4000-8000-000000000000'; // the harness's ids are not schema ids
  const wire = JSON.stringify(v).replace(/"(character|room|fight|rat)"/g, `"${id}"`);
  assert.deepEqual(validate('GameView', JSON.parse(wire)), []);
  return v;
};
export const all = (h: ReturnType<typeof mounted>) => {
  const drawn: any[] = [];
  h.node((n) => (drawn.push(n), false));
  return drawn;
};
export const isGlyph = (n: any) => n?.props && 'state' in n.props && 'd' in n.props;
// The strip's drawings in order: three slots, then the opener.
export const glyphsOf = (h: ReturnType<typeof mounted>) =>
  all(h)
    .filter(isGlyph)
    .map((n) => [n.props.d, n.props.state]);
// The strip's focusable slots by name (an unavailable slot is exposed disabled, so no control).
export const slots = (h: ReturnType<typeof mounted>) =>
  all(h)
    .filter((n) => n.type === 'Pressable' && nodes(n.props.children).some(isGlyph))
    .map((n) => [n.props.accessibilityLabel, pressable(n)]);
export const sends = (h: ReturnType<typeof mounted>) => {
  const sent: any[] = [];
  h.game.invoke = ((a: any) => (sent.push(a), { kind: 'stale_view' })) as never;
  return sent;
};
