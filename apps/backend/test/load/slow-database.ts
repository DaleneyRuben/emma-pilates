import { connect, createServer, type AddressInfo, type Socket } from 'node:net';

const relay = (from: Socket, to: Socket, delayMilliseconds: number) => {
  from.on('data', (chunk) => {
    setTimeout(() => {
      if (!to.destroyed) to.write(chunk);
    }, delayMilliseconds);
  });
  from.on('close', () => setTimeout(() => to.destroy(), delayMilliseconds));
  from.on('error', () => to.destroy());
};

// Production runs the API and PostgreSQL in different regions, so every
// round trip costs tens of milliseconds. This stands between the two and
// holds back what the application sends, once per round trip.
export const startSlowDatabase = async (
  databaseUrl: string,
  roundTripMilliseconds: number,
): Promise<{ databaseUrl: string; stop: () => Promise<void> }> => {
  const target = new URL(databaseUrl);
  const sockets = new Set<Socket>();
  const server = createServer((application) => {
    const database = connect(Number(target.port || 5432), target.hostname);
    for (const socket of [application, database]) {
      socket.setNoDelay(true);
      sockets.add(socket);
      socket.on('close', () => sockets.delete(socket));
    }
    relay(application, database, roundTripMilliseconds);
    relay(database, application, 0);
  });
  await new Promise<void>((resolve) => {
    server.listen(0, '127.0.0.1', resolve);
  });
  const slow = new URL(databaseUrl);
  slow.hostname = '127.0.0.1';
  slow.port = String((server.address() as AddressInfo).port);

  return {
    databaseUrl: slow.toString(),
    stop: () =>
      new Promise((resolve) => {
        for (const socket of sockets) socket.destroy();
        server.close(() => resolve());
      }),
  };
};
