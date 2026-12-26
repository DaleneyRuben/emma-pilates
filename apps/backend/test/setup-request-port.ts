import type { Server } from 'node:http';
import { Test } from 'supertest';

// supertest opens a server for each request on a port the system picks. macOS
// may pick one that another program already holds on 127.0.0.1, and then that
// program answers the request (a stray 404). These ports are below the range
// any system picks from.
const firstPort = 20_000;
const portCount = 7_000;
const maxTries = 50;

let next = Math.floor(Math.random() * portCount);

const listenOnFreePort = (server: Server): number => {
  for (let tries = 0; tries < maxTries; tries += 1) {
    const port = firstPort + (next++ % portCount);
    // A taken port leaves the server closed at once and reports it later.
    const ignore = (): void => undefined;
    server.once('error', ignore);
    server.listen(port);
    if (server.address() !== null) {
      server.off('error', ignore);
      return port;
    }
  }
  throw new Error(`No free port from ${firstPort} on`);
};

type RequestPrototype = {
  _server?: Server;
  serverAddress: (server: Server, path: string) => string;
};

const prototype = Test.prototype as unknown as RequestPrototype;

prototype.serverAddress = function (this: RequestPrototype, server, path) {
  const address = server.address();
  if (address === null) this._server = server;
  const port =
    address === null
      ? listenOnFreePort(server)
      : (address as { port: number }).port;
  return `http://127.0.0.1:${port}${path}`;
};
