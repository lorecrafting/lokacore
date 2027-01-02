// An action card's refused form: the grey card and its reason (book-ui.md, Unavailable actions).
import { type ReactNode, useState } from 'react';
import { AccessibilityInfo, Pressable, View } from 'react-native';
import { Text } from './Text.tsx';
import { Reanimated } from './fade.ts';
import { haptic } from './haptic';
import { refusedProps, Tap } from './pages.tsx';
import { useDry } from './press.ts';
import { note, prose, usePalette, useType } from './palette.ts';
import { unseen } from './lines.tsx';
import { reasonSentence } from './reasons.ts';
import { LABEL } from './labels.ts';
import { Ring } from './StatusIcon.tsx';
import { radius, size, space, type } from './tokens.ts';

// A countdown: its whole seconds left, of its total; the ring's share left, from the time elapsed.
export type Wait = { left: number; seconds: number; fraction: number };
type Refusal = {
  label: string;
  reason?: string;
  name?: string;
  link?: string;
  send?: () => void;
  wait?: Wait;
  focus?: (on: boolean) => void; // the waiting card's focus, kept across its turn to Rise
  settled?: () => boolean; // whether it takes a press yet (press.ts useSettled)
  told?: (sentence: string) => void; // takes a press's sentence in place of the card, which keeps its height
};

export const card = (c: ReturnType<typeof usePalette>, grayed = false) => ({
  backgroundColor: grayed ? c.bg : c.card,
  borderColor: c.line,
  borderWidth: size.rule,
  borderRadius: radius.card,
  minHeight: size.card,
  justifyContent: 'center' as const,
  paddingVertical: space.md,
  paddingHorizontal: space.lg,
});

// A shop line's words with its `link` words drawn as the room link (lines.tsx nameLink's style).
export const linked = (label: string, link: string) => {
  const i = label.indexOf(link);
  return i < 0
    ? [label]
    : [
        label.slice(0, i),
        <Text key="link" style={type.named}>
          {link}
        </Text>,
        label.slice(i + link.length),
      ];
};

// ponytail: announceForAccessibility is a no-op on web, where the card's own polite region reads the
// sentence; where native maps aria-live too, it may be read twice (Footer.tsx, check on device).
// The web drops a button's value (react-native-web), and aria-description too: set it by hand.
const waiting = (props: ReturnType<typeof refusedProps>, wait?: Wait) =>
  wait
    ? {
        ...props,
        ref: (n: unknown) => {
          props.ref(n);
          (n as Element | null)?.setAttribute?.('aria-description', LABEL.secondsLeft(wait.left));
        },
      }
    : props;

/**
 * The unavailable form: its own component, so its pressed state is the card's alone.
 * - Use: ActionCard only; exported from its own file.
 * - Rules: the state keeps the label and reason it was pressed on, so a changed card starts
 *   unpressed. Its name is the shown text, then the rest of `name`, which starts with the label
 *   (label in name). Once pressed the name holds the reason, so the hint drops it: read once either
 *   way. With `send` the press goes to the engine and the log's line reads the sentence (book-ui.md,
 *   Live announcements).
 * - States: at rest; pressed, with its reason; dried reason; waiting (the rise card: its ring, no reason).
 * - Story: ActionCard.stories.tsx
 */
export function Unavailable(p: Refusal) {
  const [c, sentence] = [usePalette(), p.wait ? '' : reasonSentence(p.reason)]; // a wait reads no sentence
  const [pressed, setPressed] = useState<string>();
  const shown = `${p.label}\n${sentence}`;
  const [said, grayed] = [pressed === shown, pressed === shown && !p.told];
  const label = p.link ? linked(p.label, p.link) : p.label;
  const a11y = (grayed && sentence ? shown : p.label) + (p.name ?? p.label).slice(p.label.length);
  const hint = grayed ? '' : sentence;
  const press = () => {
    if (p.settled?.() === false) return;
    if (!p.wait) setPressed(shown);
    haptic('warning');
    if (p.send) return p.send();
    p.told?.(sentence);
    if (sentence) AccessibilityInfo.announceForAccessibility(sentence);
  };
  const body = <Waiting {...{ wait: p.wait, grayed, label, reason: grayed ? sentence : '' }} />;
  return (
    <View>
      {p.link ? (
        <Tap label={a11y} refused={hint} onPress={press}>
          {body}
        </Tap>
      ) : (
        <Pressable
          accessibilityLabel={a11y}
          {...waiting(refusedProps(hint), p.wait)}
          accessibilityValue={p.wait && { min: 0, max: p.wait.seconds, now: p.wait.left }}
          onPress={press}
          onFocus={() => p.focus?.(true)}
          onBlur={() => p.focus?.(false)}
          style={card(c, grayed)}
        >
          {body}
        </Pressable>
      )}
      <SaidReason>{said && !p.send ? sentence || null : null}</SaidReason>
    </View>
  );
}

const SaidReason = ({ children }: { children: string | null }) => (
  <View aria-live="polite" style={unseen}>
    {children ? <Text>{children}</Text> : null}
  </View>
);

// A wait's body has its countdown ring before the label, the two centred (book-ui.md, Spirit state).
function Waiting({ wait, ...body }: { wait?: Wait } & Parameters<typeof RefusedBody>[0]) {
  if (!wait) return <RefusedBody {...body} />;
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        gap: space.md,
      }}
    >
      <Ring fraction={wait.fraction} locked={false} />
      <RefusedBody {...body} />
    </View>
  );
}

function RefusedBody(p: { grayed: boolean; label: ReactNode; reason: string }) {
  const [c, t] = [usePalette(), useType()];
  return (
    <>
      <Text style={p.grayed ? note(c, t) : prose(c, t)}>
        {p.label}
        {p.reason ? ' ' /* keeps the blocks' text apart: the name contains what is shown */ : null}
      </Text>
      {p.reason ? <DriedReason>{p.reason}</DriedReason> : null}
    </>
  );
}

// Its own block and component: a nested Text cannot animate on native, and this mounts on the press.
function DriedReason({ children }: { children: string }) {
  const [c, t] = [usePalette(), useType()];
  return (
    <Reanimated.View style={useDry()}>
      <Text style={note(c, t)}>{children}</Text>
    </Reanimated.View>
  );
}
