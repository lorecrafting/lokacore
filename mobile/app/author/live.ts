// Fast loop client (docs/system/cartridge.md#author-preview): the text overlay and diagnostics
// `bin/loka dev --watch` pushes over `/__author/events` (kernel/ts/play/live.ts). The overlay is
// words over the artifact the page runs, in memory only; a Book text lookup reads it first.
export const overlay: Record<string, string> = {};
export type Message = {
  text: Record<string, string>;
  said: string[];
  unconfirmed?: { key: string }[];
  diagnostics?: unknown[]; // the last compile's refusals (kernel/ts/play/card.ts)
  lint?: string[]; // what `mix loka.lint` found in the last compile that passed (build/lintsaid.ts)
  placeholders?: Record<string, string>; // each unwritten (`~`) key's file:line
  kept?: boolean; // a good build stands, so play runs it while the source is refused
  changed?: { file: string }[];
  held?: boolean; // the server's Hold (POST /__author/hold) is on
  pending?: number; // compiles parked while it holds
  sha256?: string; // the artifact the preview serves (kernel/ts/play/live.ts)
};

/** The artifact the page plays: a hot update brings the next build's, `mine`, into a page still playing the one it loaded
 * (App.tsx). */
export const plays = (mine?: string) =>
  (globalThis as { loka_dev_hash?: string }).loka_dev_hash ?? mine;
/** The page plays artifact `sha256`, as far as is known. */
export const loads = (sha256?: string) => plays(sha256) === sha256 || !sha256;
const TRIED = 'loka-behind'; // `<sha256> <tries>`, across this tab's reloads
/** Reloads a page still playing artifact `mine` once the stream names another. Metro reloads it sooner,
 * but its socket never reopens once closed (a phone locked, a build landing while the page loads the last),
 * and the page would play the old world under current Checks. Metro may still serve the old one, so each
 * try for an artifact waits twice as long as the last. */
export function behind(
  mine: string,
  reload: () => void,
  tried: () => Pick<Storage, 'getItem' | 'setItem'>, // asked when due: a page may have none
  later: (f: () => void, ms: number) => unknown = setTimeout,
) {
  let last: Pick<Message, 'sha256' | 'held'> = {};
  const tries = (sha256: string) => {
    const [of, n] = (tried().getItem(TRIED) ?? '').split(' ');
    return of === sha256 ? Number(n) : 0;
  };
  const check = (sha256: string, n: number) => {
    if (last.sha256 !== sha256) return;
    if (last.held) return void later(() => check(sha256, n), 1000); // a field is open
    tried().setItem(TRIED, `${sha256} ${n + 1}`);
    reload();
  };
  return (now: Pick<Message, 'sha256' | 'held'>) => {
    const { sha256 } = now;
    const told = last.sha256;
    last = now;
    if (!sha256 || sha256 === told) return;
    if (sha256 === plays(mine)) return tried().setItem(TRIED, ''); // caught up: an Undo may name it again
    const n = tries(sha256);
    later(() => check(sha256, n), 1000 * 2 ** n);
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
