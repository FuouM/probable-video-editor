// Calls a route handler of the dev server as the server does, without a server.
import type { IncomingMessage, ServerResponse } from 'node:http';
import { Readable } from 'node:stream';
import type { renderApi } from '../app/scripts/api-render';

/** What a route answered. Each test knows the shape of the JSON of its route. */
export type Reply = { status: number; body: any };

/** A GET of `url`, or a POST when there is a `body`. */
export function callRoute(handler: ReturnType<typeof renderApi>, url: string, body?: string | Uint8Array): Promise<Reply> {
  const { promise, resolve, reject } = Promise.withResolvers<Reply>();
  const req = Object.assign(Readable.from(body === undefined ? [] : [body]), { method: body === undefined ? 'GET' : 'POST', url });
  const res = { statusCode: 200, setHeader() {}, end(s: string) { resolve({ status: res.statusCode, body: JSON.parse(s) }); } };
  // (the routes read only these parts of a request and a response)
  handler(req as unknown as IncomingMessage, res as unknown as ServerResponse, url)
    .then((handled) => { if (!handled) reject(new Error(`no route for ${url}`)); }, reject);
  return promise;
}
