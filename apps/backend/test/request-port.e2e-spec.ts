import { createServer, type Server } from 'node:http';
import request from 'supertest';

const answering = (): Server =>
  createServer((incoming, response) => {
    response.setHeader('port', String(incoming.socket.localPort));
    response.end();
  });

// The lowest port Linux (32768) or macOS (49152) gives to whoever asks for any.
const firstSystemPort = 32_768;

describe('the port of a test request (e2e)', () => {
  it('is never one the system also gives to other programs', async () => {
    const { headers } = await request(answering()).get('/').expect(200);

    expect(Number(headers.port)).toBeLessThan(firstSystemPort);
  });

  it('passes over a port that is taken', async () => {
    const taken = answering();
    const { headers } = await request(taken).get('/');
    const next = Number(headers.port) + 1;
    const holder = answering();
    await new Promise<void>((resolve) => holder.listen(next, resolve));

    const second = await request(answering()).get('/').expect(200);

    expect(Number(second.headers.port)).not.toBe(next);
    await new Promise((resolve) => holder.close(resolve));
  });

  it('keeps the port of a server already listening', async () => {
    const server = answering();
    await new Promise<void>((resolve) =>
      server.listen(0, '127.0.0.1', resolve),
    );
    const { port } = server.address() as { port: number };

    const { headers } = await request(server).get('/').expect(200);

    expect(Number(headers.port)).toBe(port);
    server.close();
  });
});
