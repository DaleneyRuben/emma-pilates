import { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { jest } from '@jest/globals';
import request from 'supertest';
import { App } from 'supertest/types';
import {
  ClientHomeController,
  clientHomeOperations,
  type ClientHomeOperations,
} from '../src/booking/client/home/client-home.controller';
import { configureApplication } from '../src/http/configure-application';
import { ProblemDetailsFilter } from '../src/http/problem-details.filter';
import { authenticatedPrincipalResolver } from '../src/system-identity/authentication/authentication.controller';
import type { AuthenticatedPrincipal } from '../src/system-identity/authentication/resolve-authenticated-principal';

const path = '/api/v1/clients/current/home';

// Follow-up 332: Inicio's plan card and the one-time welcome screen.
describe('client home (e2e)', () => {
  let app: INestApplication<App>;
  const bearer = `Bearer ${'a'.repeat(43)}`;
  const client: AuthenticatedPrincipal = {
    accountId: 'account-id',
    authenticationSessionId: 'session-id',
    identity: { kind: 'client', clientId: 'client-id' },
  };
  const resolvePrincipal =
    jest.fn<(credential: string) => Promise<AuthenticatedPrincipal>>();
  const operations = {
    read: jest.fn<ClientHomeOperations['read']>(),
    markWelcomeSeen: jest.fn<ClientHomeOperations['markWelcomeSeen']>(),
    requestPresaleInterest:
      jest.fn<ClientHomeOperations['requestPresaleInterest']>(),
  };

  beforeEach(async () => {
    resolvePrincipal.mockResolvedValue(client);
    operations.read.mockReset();
    operations.markWelcomeSeen.mockReset();
    operations.requestPresaleInterest.mockReset();
    operations.requestPresaleInterest.mockResolvedValue(undefined);
    operations.read.mockResolvedValue({
      welcomeSeen: false,
      attendedThisWeek: 0,
      hasBooked: true,
      firstClass: {
        bookingId: '11111111-1111-4111-8111-111111111111',
        startsAt: new Date('2026-12-10T14:00:00.000Z'),
      },
      presaleInterestRequested: true,
    });
    operations.markWelcomeSeen.mockResolvedValue(undefined);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [ClientHomeController],
      providers: [
        { provide: authenticatedPrincipalResolver, useValue: resolvePrincipal },
        { provide: clientHomeOperations, useValue: operations },
        { provide: APP_FILTER, useClass: ProblemDetailsFilter },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApplication(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
  });

  it('reads the signed-in Client home without caching', async () => {
    await request(app.getHttpServer())
      .get(path)
      .set('authorization', bearer)
      .expect(200)
      .expect('cache-control', 'no-store')
      .expect({
        welcomeSeen: false,
        attendedThisWeek: 0,
        hasBooked: true,
        firstClass: {
          bookingId: '11111111-1111-4111-8111-111111111111',
          startsAt: '2026-12-10T14:00:00.000Z',
        },
        presaleInterestRequested: true,
      });
    expect(operations.read).toHaveBeenCalledWith('client-id');
  });

  it('marks the welcome seen', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/clients/current/welcome')
      .set('authorization', bearer)
      .expect(204);
    expect(operations.markWelcomeSeen).toHaveBeenCalledWith('client-id');
  });

  // Follow-up 338b: «Avísame cuando empiece la preventa».
  it('records her request to hear when the preventa starts', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/clients/current/presale-interest')
      .set('authorization', bearer)
      .expect(204);
    expect(operations.requestPresaleInterest).toHaveBeenCalledWith('client-id');
  });

  it('refuses a Staff Member', async () => {
    resolvePrincipal.mockResolvedValue({
      accountId: 'staff-account',
      authenticationSessionId: 'session-id',
      identity: {
        kind: 'staff',
        staffMemberId: 'staff-id',
        role: 'assistant',
        branchIds: [],
      },
    } as unknown as AuthenticatedPrincipal);

    await request(app.getHttpServer())
      .get(path)
      .set('authorization', bearer)
      .expect(403);
    await request(app.getHttpServer())
      .post('/api/v1/clients/current/welcome')
      .set('authorization', bearer)
      .expect(403);
    await request(app.getHttpServer())
      .post('/api/v1/clients/current/presale-interest')
      .set('authorization', bearer)
      .expect(403);
    expect(operations.requestPresaleInterest).not.toHaveBeenCalled();
  });
});
