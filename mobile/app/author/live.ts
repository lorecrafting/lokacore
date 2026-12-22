// Fast loop client (docs/system/cartridge.md#author-preview): the text overlay and diagnostics
// `bin/loka dev --watch` pushes over `/__author/events` (kernel/ts/play/live.ts). The overlay is
// words over the artifact the page runs, in memory only; a Book text lookup reads it first.
export const overlay: Record<string, string> = {};
export type Message = {
  text: Record<string, string>;
  said: string[];
  unconfirmed?: { key: string }[];
  diagnostics?: unknown[]; // the last compile's refusals (kernel/ts/play/card.ts)
  placeholders?: Record<string, string>; // each unwritten (`~`) key's file:line
  kept?: boolean; // a good build stands, so play runs it while the source is refused
  changed?: { file: string }[];
  held?: boolean; // the server's Hold (POST /__author/hold) is on
  pending?: number; // compiles parked while it holds
  sha256?: string; // the artifact the preview serves (kernel/ts/play/live.ts)
};

const TRIED = 'loka-behind';
/** Reloads a page still playing artifact `mine` 5 s after the stream names another. Metro's own reload is
 * sooner, but its socket never reopens once closed (a phone locked), and the page would play the old
 * world under current Checks. Once per artifact: a preview that still serves the old one must not loop. */
export function behind(
  mine: string,
  reload: () => void,
  tried: Pick<Storage, 'getItem' | 'setItem'>,
  later: (f: () => void, ms: number) => unknown = setTimeout,
) {
  let last: Pick<Message, 'sha256' | 'held'> = {};
  const check = (sha256: string) => {
    if (last.sha256 !== sha256 || tried.getItem(TRIED) === sha256) return;
    if (last.held) return void later(() => check(sha256), 5000); // a field is open
    tried.setItem(TRIED, sha256);
    reload();
  };
  return (now: Pick<Message, 'sha256' | 'held'>) => {
    const { sha256 } = now;
    const told = last.sha256;
    last = now;
    if (sha256 && sha256 !== told && sha256 !== mine) later(() => check(sha256), 5000);
  };
}

/** Follows the stream until the returned function is called; `onMessage` gets each message. */
export function listen(onMessage: (message: Message) => void) {
  let events: EventSource;
  let retry: ReturnType<typeof setTimeout> | undefined;
  const open = () => {
    events = new EventSource('/__author/events');
    events.onmessage = (e) => {
      const message = JSON.parse(e.data) as Message;
      for (const key of Object.keys(overlay)) delete overlay[key];
      Object.assign(overlay, message.text);
      onMessage(message);
    };
    // a 502 while the watcher restarts closes the stream for good, so reopen by hand; the browser
    // retries a network drop itself
    events.onerror = () => {
      if (events.readyState === EventSource.CLOSED) retry = setTimeout(open, 2000);
    };
  };
  open();
  return () => (clearTimeout(retry), events.close());
}
