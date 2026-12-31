import {
  Body,
  Controller,
  type INestApplication,
  type MiddlewareConsumer,
  Module,
  Post,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { configureApplication } from '../src/http/configure-application';
import { currentNetworkAddress } from '../src/system-identity/security/request-source';
import { applySystemIdentityMiddleware } from '../src/system-identity/system-identity-middleware';

const settings: Record<string, unknown> = {
  TRUSTED_PROXY_HOPS: 1,
  ADMIN_WEB_PROXY_SECRET: null,
  ADMIN_WEB_TRUSTED_ORIGINS: [],
};
const config = {
  get: (key: string) => settings[key],
  getOrThrow: (key: string) => settings[key],
} as unknown as ConfigService<never, true>;

@Controller({ path: 'echo', version: '1' })
class EchoController {
  @Post()
  async echo(@Body() body: { wait: number }) {
    await new Promise((resolve) => setTimeout(resolve, body.wait));
    return { address: currentNetworkAddress() };
  }
}

@Module({ controllers: [EchoController] })
class EchoModule {
  configure(consumer: MiddlewareConsumer): void {
    applySystemIdentityMiddleware(consumer, config);
  }
}

// ADR-0120: the password line reads the address deep inside a request, and a
// check without one would wait with no limit.
describe('address of the request being served (e2e)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const module = await Test.createTestingModule({
      imports: [EchoModule],
    }).compile();
    app = module.createNestApplication();
    configureApplication(app);
    await app.init();
  });

  afterAll(async () => {
    await app.close();
  });

  it('keeps each parallel request its own', async () => {
    const addresses = ['203.0.113.1', '203.0.113.2', '203.0.113.3'];

    const answers = await Promise.all(
      addresses.map((address, index) =>
        request(app.getHttpServer())
          .post('/api/v1/echo')
          .set('X-Forwarded-For', address)
          .send({ wait: 30 - index * 10 })
          .expect(201),
      ),
    );

    expect(answers.map(({ body }) => body as unknown)).toEqual(
      addresses.map((address) => ({ address })),
    );
  });
});
