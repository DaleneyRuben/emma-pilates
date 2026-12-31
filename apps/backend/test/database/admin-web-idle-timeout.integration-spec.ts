import type { AddressInfo, Server } from 'node:net';
import { jest } from '@jest/globals';
import type { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { hash } from 'argon2';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApplication } from '../../src/http/configure-application';
import {
  startEvaluationTestWorld,
  type EvaluationTestWorld,
} from './evaluation-test-support';

const origin = 'http://localhost:5186';
const minute = 60_000;
const start = Date.parse('2026-09-21T13:00:00.000Z');
const lists = ['contact-alerts', 'unfinished-purchases', 'first-class'];

// ADR-0030: thirty minutes without meaningful activity end the browser's
// session, and what the page asks on its own is not activity. Only Date is
// faked, so the server's own clock moves.
describe('admin-web idle timeout over HTTP', () => {
  let world: EvaluationTestWorld;
  let app: INestApplication<App>;
  let baseUrl: string;

  const clockAt = (minutes: number) =>
    jest.setSystemTime(new Date(start + minutes * minute));

  const signIn = async () => {
    clockAt(0);
    const response = await request(baseUrl)
      .post('/api/v1/admin-web/authentication-sessions')
      .set('Origin', origin)
      .send({ email: 'paola.mendoza@example.com', password: 'paola password' })
      .expect(201);
    const cookie = (response.headers['set-cookie'] as unknown as string[])
      .find((entry) => entry.startsWith('__Host-emma-admin-session='))!
      .split(';')[0];
    return async (list: string, automatic: boolean) => {
      const call = request(baseUrl)
        .get(`/api/v1/administrator/${list}`)
        .set('Cookie', cookie);
      const { status } = await (automatic
        ? call.set('x-pilates-automatic-request', 'true')
        : call);
      return status;
    };
  };

  beforeAll(async () => {
    world = await startEvaluationTestWorld();
    await world.prisma.account.updateMany({
      where: { email: 'paola.mendoza@example.com' },
      data: { passwordHash: await hash('paola password') },
    });
    process.env.DATABASE_URL = world.context.databaseUrl;
    process.env.NODE_ENV = 'test';
    process.env.ADMIN_WEB_TRUSTED_ORIGINS = origin;
    const { AppModule } = await import('../../src/app.module.js');
    app = await NestFactory.create<INestApplication<App>>(AppModule, {
      logger: false,
    });
    configureApplication(app);
    await app.init();
    await app.listen(0, '127.0.0.1');
    const server = app.getHttpServer() as unknown as Server;
    baseUrl = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
    jest.useFakeTimers({
      now: new Date(start),
      doNotFake: [
        'hrtime',
        'nextTick',
        'performance',
        'queueMicrotask',
        'setImmediate',
        'clearImmediate',
        'setInterval',
        'clearInterval',
        'setTimeout',
        'clearTimeout',
      ],
    });
  });

  afterAll(async () => {
    jest.useRealTimers();
    await app?.close();
    await world?.stop();
  });

  it.each(lists)(
    'ends after 30 minutes while the page keeps reading %s on its own',
    async (list) => {
      const read = await signIn();
      for (let passed = 1; passed < 30; passed += 1) {
        clockAt(passed);
        expect(await read(list, true)).toBe(200);
      }
      clockAt(31);
      expect(await read(list, true)).toBe(401);
      expect(await read('payments', false)).toBe(401);
    },
  );

  it('stays open while the Administrator uses it', async () => {
    const read = await signIn();
    clockAt(20);
    expect(await read('payments', false)).toBe(200);
    clockAt(45);
    expect(await read('payments', false)).toBe(200);
  });

  it('counts the 30 minutes from the last use, not from the reads after it', async () => {
    const read = await signIn();
    clockAt(20);
    expect(await read('payments', false)).toBe(200);
    clockAt(49);
    expect(await read('first-class', true)).toBe(200);
    clockAt(51);
    expect(await read('first-class', true)).toBe(401);
  });
});
