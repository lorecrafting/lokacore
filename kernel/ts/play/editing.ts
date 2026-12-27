// The author server's HTTP side of the editor (docs/system/cartridge.md#author-preview): who may
// ask at all (Host, Origin), the write routes (write.ts) and the Hold the watcher parks under.
import { timingSafeEqual } from 'node:crypto';
import { readFileSync, realpathSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { dirname, join, relative } from 'node:path';
import { REPO } from './guard.ts';
import { type Answer, type Changed, writer, writes } from './write.ts';

export const json = (response: ServerResponse, status: number, body: unknown) =>
  response.writeHead(status, { 'content-type': 'application/json' }).end(JSON.stringify(body));
export async function body(request: IncomingMessage) {
  let text = '';
  for await (const chunk of request) text += chunk;
  return text;
}

const HOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/; // the Metro proxy forwards `localhost:<port>`
const ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/;
const same = (sent: unknown, pair: string) =>
  typeof sent === 'string' &&
  Buffer.byteLength(sent) === Buffer.byteLength(pair) &&
  timingSafeEqual(Buffer.from(sent), Buffer.from(pair));
/** Answers 403 (and is true) for a request not from the author's own page: a rebinding DNS name's
 * Host, or a cross-site page's Origin on anything but a GET (its simple POST would run). With `pair`
 * (`bin/author.sh --lan`), a request carrying it as `x-loka-pair` (the preview adds it to a paired
 * LAN request) may use a LAN Host and its own https Host as Origin, and a non-GET with no Origin needs it. */
export function foreign(request: IncomingMessage, response: ServerResponse, pair?: string) {
  const { host, origin, 'x-loka-pair': sent } = request.headers;
  const paired = !!pair && same(sent, pair);
  const page = origin
    ? ORIGIN.test(origin) || (paired && origin === `https://${host}`)
    : !pair || paired;
  if (!paired && !HOST.test(host ?? '')) json(response, 403, `not the author host: ${host}`);
  else if (request.method !== 'GET' && !page)
    json(response, 403, `not from the author page: ${origin}`);
  else return false;
  return true;
}

/** Names the open world on every answer (`x-loka-world`, its cartridge.json id) and answers 421 (and is
 * true) for a request naming another: a page left open over a switch, whose files and lines may have
 * the same names (`loka.new --from`). /world answers any page. A half-saved cartridge.json keeps the last id.
 * `x-loka-folder` is its folder as bin/author.sh takes it, on no answer for a world kept outside the repo.
 * ponytail: a world folder copied by hand keeps its id, so it is not told apart; compare folders if one is. */
export function elsewhere(source: string) {
  let open: string | undefined;
  const folder = relative(REPO, source);
  return (request: IncomingMessage, response: ServerResponse) => {
    try {
      const { id } = JSON.parse(readFileSync(join(source, 'cartridge.json'), 'utf8'));
      if (typeof id === 'string' && /^[\w.-]+$/.test(id)) open = id; // what a header can carry
    } catch {}
    if (open) response.setHeader('x-loka-world', open);
    if (/^\w[\w./-]*$/.test(folder)) response.setHeader('x-loka-folder', folder);
    const page = request.headers['x-loka-world'];
    if (!open || !page || page === open || request.url === '/world') return false;
    json(response, 421, `This page shows ${page}, but the author server has ${open} open: reload.`);
    return true;
  };
}

type Push = (message: { held?: boolean; changed?: Changed[] }) => void;
type Said = {
  push: Push;
  tell: (key: string, words: string, at: string) => void;
  places?: () => Record<string, string>; // the last compile's `~` key => file:line (GET /line)
};
/** `push` keeps the message for later clients and `tell` shows an /edit's words by the text key
 * the page names, before the compile (told.ts); `once` sends `changed` without keeping it.
 * `on.release` runs when the Hold ends, to write what the watcher parked; `on.leave` once a POST
 * /world's answer is sent or its client is gone, with the world's folder (author.ts restarts on
 * it: a fresh guard root, journal and Hold). `pair`: the `--lan` token `foreign` takes. */
export type Hooks = { release?: () => void; leave?: (world: string) => void; pair?: string };
export function editing(source: string, said: Said, once: Push, on: Hooks, artifact?: string) {
  const { push, tell, places } = said;
  const editor = writer(source, (changed) => once({ changed }), places, artifact);
  let held = false;
  const hold = (sent: { on?: unknown }): Answer => {
    if (typeof sent?.on !== 'boolean') return [400, 'on: true or false'];
    held = sent.on;
    push({ held });
    if (!held) on.release?.();
    return [200, { held }];
  };
  /** Answers a write route and is true, or is false for a request that is not one. */
  async function route(request: IncomingMessage, response: ServerResponse) {
    const url = request.url ?? '';
    if (request.method === 'GET') {
      const read = await editor.get(url);
      if (read) json(response, ...read);
      return read !== undefined;
    }
    if (request.method !== 'POST' || !(writes(url) || url === '/hold')) return false;
    let sent;
    try {
      sent = JSON.parse(await body(request));
    } catch {
      json(response, 400, 'a JSON body');
      return true;
    }
    const answer = url === '/hold' ? hold(sent) : await editor.post(url, sent);
    // an /undo's are the old words, shown at once like an /edit's; `shown` a many-line page's whole words
    const { key, words, shown } = sent ?? {};
    if (/^\/(edit|undo)$/.test(url) && answer[0] === 200 && typeof key === 'string')
      if (typeof words === 'string')
        tell(key, typeof shown === 'string' ? shown : words, `${sent.file}:${sent.line}`);
    json(response, ...answer);
    if (url === '/world' && answer[0] === 200)
      response.on('close', () => on.leave?.(join(dirname(realpathSync(source)), sent.name))); // as write.ts's root
    return true;
  }
  return { route, hold, held: () => held, seen: editor.seen, busy: editor.busy };
}
