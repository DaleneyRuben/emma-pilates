import { Body, Controller, Get, INestApplication, Post } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import request from 'supertest';
import { App } from 'supertest/types';
import {
  adoptStoreReviewAccount,
  currentStoreReviewScope,
} from '../src/database/store-review-scope';
import { configureApplication } from '../src/http/configure-application';

const settle = () => new Promise((resolve) => setTimeout(resolve, 5));

// Stands in for a controller: authentication adopts the Account's side of
// the wall, then the handler's queries run after more awaits.
@Controller({ path: 'scope-probe', version: '1' })
class ScopeProbeController {
  @Get('real')
  async real() {
    adoptStoreReviewAccount(false);
    await settle();
    return { scope: currentStoreReviewScope() };
  }

  @Post('review')
  async review(@Body() body: { note: string }) {
    adoptStoreReviewAccount(true);
    await settle();
    return { scope: currentStoreReviewScope(), note: body.note };
  }
}

describe('store-review scope per request (AFT-039)', () => {
  let app: INestApplication<App>;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      controllers: [ScopeProbeController],
    }).compile();
    app = moduleRef.createNestApplication();
    configureApplication(app);
    // Listen once: supertest on an unbound server opens a server per request,
    // and ten at once reset connections on CI (ECONNRESET, 2026-12-16).
    await app.listen(0);
  });

  afterAll(async () => {
    await app?.close();
  });

  it('narrows a store-review request, with a JSON body, to the review scope', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/scope-probe/review')
      .send({ note: 'hola' })
      .expect(201)
      .expect({ scope: 'review', note: 'hola' });
  });

  it('keeps concurrent requests apart', async () => {
    const server = app.getHttpServer();
    const results = await Promise.all(
      Array.from({ length: 10 }, (_, index) =>
        index % 2 === 0
          ? request(server).get('/api/v1/scope-probe/real')
          : request(server)
              .post('/api/v1/scope-probe/review')
              .send({ note: 'x' }),
      ),
    );
    results.forEach((response, index) =>
      expect((response.body as { scope: string }).scope).toBe(
        index % 2 === 0 ? 'real' : 'review',
      ),
    );
  });
});
