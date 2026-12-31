import { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { jest } from '@jest/globals';
import request from 'supertest';
import { App } from 'supertest/types';
import { configureApplication } from '../src/http/configure-application';
import { ProblemDetailsFilter } from '../src/http/problem-details.filter';
import { authenticatedPrincipalResolver } from '../src/system-identity/authentication/authentication.controller';
import {
  EmailBounceAccessDeniedError,
  EmailBounceClientNotFoundError,
  EmailProviderUnavailableError,
  type ClientEmailBounces,
} from '../src/system-identity/email-suppression/bounced-client-email';
import {
  ClientEmailBounceController,
  clientEmailBounces,
} from '../src/system-identity/email-suppression/client-email-bounce.controller';

const bearer = `Bearer ${'a'.repeat(43)}`;
const clientId = '11111111-1111-4111-8111-111111111111';
const path = `/api/v1/administrator/clients/${clientId}/email-bounce`;

describe('a Client’s bounced email (e2e)', () => {
  let app: INestApplication<App>;
  const bounces = {
    read: jest.fn<ClientEmailBounces['read']>(),
    allow: jest.fn<ClientEmailBounces['allow']>(),
  };

  beforeAll(async () => {
    const moduleFixture = await Test.createTestingModule({
      controllers: [ClientEmailBounceController],
      providers: [
        {
          provide: authenticatedPrincipalResolver,
          useValue: () => Promise.resolve({ accountId: 'admin' }),
        },
        { provide: clientEmailBounces, useValue: bounces },
        { provide: APP_FILTER, useClass: ProblemDetailsFilter },
      ],
    }).compile();
    app = moduleFixture.createNestApplication();
    configureApplication(app);
    await app.init();
  });
  afterAll(() => app.close());

  it('says when it bounced and allows it again, never cached', async () => {
    const bounce = { clientId, email: 'lucia@example.com' };
    const bouncedAt = new Date('2026-11-20T15:00:00.000Z');
    bounces.read.mockResolvedValue({ ...bounce, bouncedAt });
    bounces.allow.mockResolvedValue({ ...bounce, bouncedAt: null });
    await request(app.getHttpServer())
      .get(path)
      .set('authorization', bearer)
      .expect(200, { ...bounce, bouncedAt: bouncedAt.toJSON() })
      .expect('Cache-Control', 'no-store');
    await request(app.getHttpServer())
      .post(`${path}/allowance`)
      .set('authorization', bearer)
      .expect(200, { ...bounce, bouncedAt: null });
  });

  it.each([
    [EmailBounceAccessDeniedError, 403, 'client_access_denied'],
    [EmailBounceClientNotFoundError, 404, 'client_not_found'],
    [EmailProviderUnavailableError, 503, 'email_provider_unavailable'],
  ])('answers %p with a stable code', async (type, status, code) => {
    bounces.allow.mockRejectedValueOnce(new type());
    const { body } = (await request(app.getHttpServer())
      .post(`${path}/allowance`)
      .set('authorization', bearer)
      .expect(status)) as { body: { code: string } };
    expect(body.code).toBe(code);
  });

  it('requires a bearer credential and a Client identifier', async () => {
    await request(app.getHttpServer()).get(path).expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/administrator/clients/not-an-id/email-bounce')
      .set('authorization', bearer)
      .expect(400);
  });
});
