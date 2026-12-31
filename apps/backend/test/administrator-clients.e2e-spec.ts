import { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { jest } from '@jest/globals';
import request from 'supertest';
import { App } from 'supertest/types';
import { AdministrationError } from '../src/booking/administration/administration-errors';
import {
  AdministratorClientsController,
  administratorClientOperations,
} from '../src/booking/clients/administrator-clients.controller';
import { configureApplication } from '../src/http/configure-application';
import { ProblemDetailsFilter } from '../src/http/problem-details.filter';
import { authenticatedPrincipalResolver } from '../src/system-identity/authentication/authentication.controller';
import type { AuthenticatedPrincipal } from '../src/system-identity/authentication/resolve-authenticated-principal';

const bearer = `Bearer ${'a'.repeat(43)}`;
const clientId = '11111111-1111-4111-8111-111111111111';
const row = {
  id: clientId,
  name: 'Lucía Fernández',
  email: 'lucia@example.com',
  phone: '+591 70011001',
  accountStatus: 'active',
  planName: 'Paquete de 8 clases',
  subscriptionStatus: 'active',
  remainingClassAllowance: 5,
  originalClassAllowance: 8,
  // Walkthrough n.º 61: live extra classes ride along with «Le quedan».
  extraClasses: 1,
  planStartsOn: null,
  planEndsOn: new Date('2026-09-30T00:00:00.000Z'),
  planPause: null,
  founderNumber: 3,
  invitedByName: 'Sofía Guzmán',
  clientSince: new Date('2025-07-02T00:00:00.000Z'),
  // FIX-091 (W8 A): «Última clase», her latest class already started.
  lastClassOn: new Date('2026-09-18T00:00:00.000Z'),
  // Follow-up 338b: when she asked «Avísame cuando empiece la preventa».
  presaleRequestedAt: new Date('2026-09-17T14:00:00.000Z'),
  promotionsRefused: true,
};
const directoryPage = {
  items: [row],
  page: 1,
  pageSize: 20,
  totalItems: 1,
  studioClientCount: 148,
  activePlanClientCount: 96,
  founderClientCount: 12,
  expiringClientCount: 4,
  unbookedClientCount: 9,
  presaleClientCount: 3,
  presaleTold: false,
};
const detail = {
  id: clientId,
  name: 'Lucía Fernández',
  email: 'lucia@example.com',
  phone: '+591 70011001',
  accountStatus: 'pending',
  clientSince: new Date('2025-07-02T00:00:00.000Z'),
  referralCode: 'LUCIA25',
  referredClientCount: 2,
  planPause: null,
  subscription: {
    status: 'active',
    nextSubscription: null,
    founderRenewalDeadline: null,
    freeze: null,
    canRequestFreeze: false,
    subscription: {
      id: '22222222-2222-4222-8222-222222222222',
      planName: 'Paquete de 8 clases',
      originalClassAllowance: 8,
      remainingClassAllowance: 5,
      startsOn: new Date('2026-09-01T00:00:00.000Z'),
      endsOn: new Date('2026-09-30T00:00:00.000Z'),
    },
  },
  creditAvailableCentavos: 105_000,
  closure: {
    futureBookingCount: 3,
    activeWaitlistEntryCount: 1,
    upcomingEvaluationCount: 1,
    transferPaymentPending: false,
  },
};

type Operation = jest.Mock<(...args: unknown[]) => Promise<unknown>>;
const operation = (): Operation =>
  jest.fn<(...args: unknown[]) => Promise<unknown>>();

describe('administrator Client endpoints (e2e)', () => {
  let app: INestApplication<App>;
  const resolvePrincipal =
    jest.fn<
      (
        credential: string,
        meaningfulActivity: boolean,
      ) => Promise<AuthenticatedPrincipal>
    >();
  const operations = {
    list: operation(),
    read: operation(),
    export: operation(),
  };

  beforeEach(async () => {
    resolvePrincipal.mockResolvedValue({
      accountId: 'admin-account',
      authenticationSessionId: 'session',
      identity: {
        kind: 'staff',
        staffMemberId: 'admin',
        role: 'administrator',
        branchIds: [],
      },
    });
    operations.list.mockResolvedValue(directoryPage);
    operations.read.mockResolvedValue(detail);
    operations.export.mockResolvedValue([row]);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [AdministratorClientsController],
      providers: [
        { provide: authenticatedPrincipalResolver, useValue: resolvePrincipal },
        { provide: administratorClientOperations, useValue: operations },
        { provide: APP_FILTER, useClass: ProblemDetailsFilter },
      ],
    }).compile();

    app = moduleFixture.createNestApplication();
    configureApplication(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    jest.clearAllMocks();
  });

  it('pages the Client directory with the studio counts and never caches it', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/administrator/clients')
      .set('authorization', bearer)
      .expect(200)
      .expect('Cache-Control', 'no-store')
      .expect(({ body }) =>
        expect(body).toEqual({
          ...directoryPage,
          items: [
            {
              ...row,
              planEndsOn: '2026-09-30',
              planPause: null,
              clientSince: '2025-07-02',
              lastClassOn: '2026-09-18',
              presaleRequestedAt: '2026-09-17T14:00:00.000Z',
              // Only the CSV and her file say it.
              promotionsRefused: undefined,
            },
          ],
        }),
      );
    expect(operations.list).toHaveBeenCalledWith(
      { page: 1, pageSize: 20 },
      expect.objectContaining({ accountId: 'admin-account' }),
    );

    await request(app.getHttpServer())
      .get('/api/v1/administrator/clients?q=lucía&page=2&pageSize=5')
      .set('authorization', bearer)
      .expect(200);
    expect(operations.list).toHaveBeenLastCalledWith(
      { page: 2, pageSize: 5, query: 'lucía' },
      expect.anything(),
    );
  });

  it('filters the directory by one chip, «all» being no filter (follow-up 232)', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/administrator/clients?filter=founder&q=lu')
      .set('authorization', bearer)
      .expect(200);
    expect(operations.list).toHaveBeenLastCalledWith(
      { page: 1, pageSize: 20, query: 'lu', filter: 'founder' },
      expect.anything(),
    );

    await request(app.getHttpServer())
      .get('/api/v1/administrator/clients?filter=all')
      .set('authorization', bearer)
      .expect(200);
    expect(operations.list).toHaveBeenLastCalledWith(
      { page: 1, pageSize: 20 },
      expect.anything(),
    );
  });

  // FIX-091 (W8 A): «Por vencer» and «Sin reservar», each with its count.
  it('takes the «Por vencer» and «Sin reservar» chips and answers their counts', async () => {
    // Follow-up 338b: «Avísame · N» too.
    for (const filter of ['expiring', 'unbooked', 'presale']) {
      const response = await request(app.getHttpServer())
        .get(`/api/v1/administrator/clients?filter=${filter}`)
        .set('authorization', bearer)
        .expect(200);
      expect(operations.list).toHaveBeenLastCalledWith(
        { page: 1, pageSize: 20, filter },
        expect.anything(),
      );
      expect(response.body).toMatchObject({
        expiringClientCount: 4,
        unbookedClientCount: 9,
        presaleClientCount: 3,
        presaleTold: false,
      });
    }
  });

  // FIX-065 (walkthrough finding 91): «Exportar CSV» downloads what the chip
  // and the search show.
  it('exports the chip and search with the CSV columns and never caches it', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/administrator/clients/export?filter=active&q=lu')
      .set('authorization', bearer)
      .expect(200)
      .expect('Cache-Control', 'no-store')
      .expect(({ body }) =>
        expect(body).toEqual({
          items: [
            {
              id: clientId,
              name: 'Lucía Fernández',
              subscriptionStatus: 'active',
              email: 'lucia@example.com',
              phone: '+591 70011001',
              clientSince: '2025-07-02',
              lastClassOn: '2026-09-18',
              presaleRequestedAt: '2026-09-17T14:00:00.000Z',
              promotionsRefused: true,
            },
          ],
        }),
      );
    expect(operations.export).toHaveBeenCalledWith(
      { query: 'lu', filter: 'active' },
      expect.objectContaining({ accountId: 'admin-account' }),
    );
    expect(operations.read).not.toHaveBeenCalled();
  });

  it('refuses paging on the export', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/administrator/clients/export?page=2')
      .set('authorization', bearer)
      .expect(400);
    expect(operations.export).not.toHaveBeenCalled();
  });

  it.each([
    ['an unknown filter', '?branchId=11111111-1111-4111-8111-111111111111'],
    ['a page size above 100', '?pageSize=101'],
    ['an unknown chip', '?filter=vip'],
    ['a search longer than 100 characters', `?q=${'a'.repeat(101)}`],
  ])('refuses %s as invalid_request', async (_case, search) => {
    await request(app.getHttpServer())
      .get(`/api/v1/administrator/clients${search}`)
      .set('authorization', bearer)
      .expect(400)
      .expect(({ body }: { body: { code?: string } }) =>
        expect(body.code).toBe('invalid_request'),
      );
    expect(operations.list).not.toHaveBeenCalled();
  });

  it('reads one Client with civil dates for the Plan and the creation day', async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/administrator/clients/${clientId}`)
      .set('authorization', bearer)
      .expect(200)
      .expect('Cache-Control', 'no-store')
      .expect(({ body }) =>
        expect(body).toEqual({
          ...detail,
          clientSince: '2025-07-02',
          subscription: {
            status: 'active',
            nextSubscription: null,
            founderRenewalDeadline: null,
            freeze: null,
            canRequestFreeze: false,
            subscription: {
              ...detail.subscription.subscription,
              startsOn: '2026-09-01',
              endsOn: '2026-09-30',
            },
          },
        }),
      );
    expect(operations.read).toHaveBeenCalledWith(
      { clientId },
      expect.anything(),
    );
  });

  it('answers the use case refusals as problems', async () => {
    operations.read.mockRejectedValueOnce(
      new AdministrationError('client_not_found'),
    );
    await request(app.getHttpServer())
      .get(`/api/v1/administrator/clients/${clientId}`)
      .set('authorization', bearer)
      .expect(404)
      .expect(({ body }: { body: { code?: string } }) =>
        expect(body.code).toBe('client_not_found'),
      );

    operations.list.mockRejectedValueOnce(
      new AdministrationError('administration_access_denied'),
    );
    await request(app.getHttpServer())
      .get('/api/v1/administrator/clients')
      .set('authorization', bearer)
      .expect(403)
      .expect(({ body }: { body: { code?: string } }) =>
        expect(body.code).toBe('administration_access_denied'),
      );

    await request(app.getHttpServer())
      .get('/api/v1/administrator/clients/not-a-uuid')
      .set('authorization', bearer)
      .expect(400)
      .expect(({ body }: { body: { code?: string } }) =>
        expect(body.code).toBe('invalid_request'),
      );

    await request(app.getHttpServer())
      .get('/api/v1/administrator/clients')
      .expect(401);
  });
});
