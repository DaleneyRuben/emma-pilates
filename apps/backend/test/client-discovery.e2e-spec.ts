import { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { jest } from '@jest/globals';
import request from 'supertest';
import { App } from 'supertest/types';
import {
  BranchCatalogController,
  branchCatalog,
  ClassTypeCatalogController,
  classTypeCatalog,
  ClientProfileController,
  clientProfile,
  clientProfileUpdate,
  clientSubscription,
  PlanCatalogController,
  planCatalog,
  SessionDetailController,
  sessionDetail,
} from '../src/booking/client/client-discovery.controller';
import { ownBookingAroundQuery } from '../src/booking/booking-controller-support';
import { configureApplication } from '../src/http/configure-application';
import { ProblemDetailsFilter } from '../src/http/problem-details.filter';
import { authenticatedPrincipalResolver } from '../src/system-identity/authentication/authentication.controller';
import type { AuthenticatedPrincipal } from '../src/system-identity/authentication/resolve-authenticated-principal';

const planView = {
  status: 'active',
  founderRenewalDeadline: null,
  freeze: null,
  canRequestFreeze: false,
  subscription: {
    id: 'subscription-id',
    planName: 'Paquete de 8 clases',
    originalClassAllowance: 8,
    remainingClassAllowance: 5,
    startsOn: new Date('2026-09-11T00:00:00.000Z'),
    endsOn: new Date('2026-10-11T00:00:00.000Z'),
  },
};
const subscriptionView = jest.fn(() => Promise.resolve<unknown>(planView));

describe('client discovery (e2e)', () => {
  let app: INestApplication<App>;
  const bearer = `Bearer ${'a'.repeat(43)}`;
  const planId = '11111111-1111-4111-8111-111111111111';
  const sessionId = '22222222-2222-4222-8222-222222222222';
  const resolvePrincipal =
    jest.fn<
      (
        credential: string,
        meaningfulActivity: boolean,
      ) => Promise<AuthenticatedPrincipal>
    >();
  const findPlan = jest.fn<(id: string) => Promise<unknown>>();
  const findSessionDetail = jest.fn<(id: string) => Promise<unknown>>();
  const findOwnBooking = jest.fn<(input: unknown) => Promise<unknown>>();

  beforeEach(async () => {
    resolvePrincipal.mockResolvedValue({
      accountId: 'account-id',
      authenticationSessionId: 'authentication-session-id',
      identity: { kind: 'client', clientId: 'client-id' },
    });
    findPlan.mockResolvedValue(null);
    findSessionDetail.mockResolvedValue(null);
    findOwnBooking.mockResolvedValue(null);

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [
        ClientProfileController,
        PlanCatalogController,
        BranchCatalogController,
        ClassTypeCatalogController,
        SessionDetailController,
      ],
      providers: [
        { provide: authenticatedPrincipalResolver, useValue: resolvePrincipal },
        {
          provide: clientProfile,
          useValue: () =>
            Promise.resolve({
              id: 'client-id',
              name: 'Lucía Fernández',
              email: 'lucia@example.com',
              phone: '+591 70011001',
              referralCode: 'REF-LUCIA',
              photo: null,
            }),
        },
        {
          provide: clientProfileUpdate,
          useValue: (command: { name: string; phone: string | null }) =>
            Promise.resolve({
              id: 'client-id',
              name: command.name,
              email: 'lucia@example.com',
              phone: command.phone,
              referralCode: 'REF-LUCIA',
              photo: null,
            }),
        },
        {
          provide: clientSubscription,
          useValue: subscriptionView,
        },
        {
          provide: planCatalog,
          useValue: {
            list: () =>
              Promise.resolve([
                {
                  id: planId,
                  name: 'Bimestral 16 clases',
                  durationDays: 60,
                  recommendedWeeklyClasses: 3,
                  badge: 'Mejor precio',
                  classAllowance: 16,
                  priceCentavos: 56_000,
                  listPriceCentavos: 65_900,
                  launchPlacesLeft: 6,
                  displayOrder: 0,
                },
              ]),
            find: (planId: string) => findPlan(planId),
          },
        },
        {
          provide: branchCatalog,
          useValue: () =>
            Promise.resolve([
              { id: planId, name: 'Centro', address: 'Calle Ayacucho 245' },
            ]),
        },
        {
          provide: classTypeCatalog,
          useValue: () =>
            Promise.resolve([
              {
                id: planId,
                name: 'Reformer Pilates',
                description: 'Reformer',
                defaultCapacity: 12,
                equipmentNeeds: 'Reformer',
              },
            ]),
        },
        { provide: sessionDetail, useValue: findSessionDetail },
        { provide: ownBookingAroundQuery, useValue: findOwnBooking },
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

  it('serves the current Client profile', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/clients/current')
      .set('authorization', bearer)
      .expect(200)
      .expect({
        id: 'client-id',
        name: 'Lucía Fernández',
        email: 'lucia@example.com',
        phone: '+591 70011001',
        referralCode: 'REF-LUCIA',
        photo: null,
      });
  });

  it('updates the current Client profile', async () => {
    await request(app.getHttpServer())
      .patch('/api/v1/clients/current')
      .set('authorization', bearer)
      .send({ name: 'Lucía F.', phone: null })
      .expect(200)
      .expect({
        id: 'client-id',
        name: 'Lucía F.',
        email: 'lucia@example.com',
        phone: null,
        referralCode: 'REF-LUCIA',
        photo: null,
      });
    await request(app.getHttpServer())
      .patch('/api/v1/clients/current')
      .set('authorization', bearer)
      .send({ name: 'Lucía', email: 'new@example.com' })
      .expect(400)
      .expect(({ body }) => {
        expect(body).toMatchObject({ code: 'invalid_request' });
      });
  });

  it('serves the current Subscription with civil dates', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/clients/current/subscription')
      .set('authorization', bearer)
      .expect(200)
      .expect({
        status: 'active',
        nextSubscription: null,
        founderRenewalDeadline: null,
        freeze: null,
        canRequestFreeze: false,
        subscription: {
          id: 'subscription-id',
          planName: 'Paquete de 8 clases',
          originalClassAllowance: 8,
          remainingClassAllowance: 5,
          startsOn: '2026-09-11',
          endsOn: '2026-10-11',
        },
      });
  });

  // The app on 1.6.0 reads `freeze` alone, so it stays as it was.
  it('serves the pauses besides the one in freeze', async () => {
    const freeze = {
      id: 'freeze-id',
      state: 'approved',
      startsOn: '2026-09-20',
      endsOn: '2026-09-24',
    };
    const otherPauses = [{ startsOn: '2026-09-28', endsOn: '2026-10-02' }];
    subscriptionView.mockResolvedValueOnce({
      ...planView,
      freeze,
      otherPauses,
    });
    await request(app.getHttpServer())
      .get('/api/v1/clients/current/subscription')
      .set('authorization', bearer)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({ freeze, otherPauses });
      });
  });

  // Walkthrough n.º 56: the app tells a Guest Pass from a Plan with no
  // classes left, and shows when its class was used.
  it('serves a Guest Pass with the start of the class it was used for', async () => {
    const guestPass = (usedClassStartsAt: Date | null) => ({
      ...planView,
      subscription: {
        ...planView.subscription,
        planName: 'Pase de invitada',
        originalClassAllowance: 1,
        remainingClassAllowance: 0,
        guestPass: { usedClassStartsAt },
      },
    });
    subscriptionView
      .mockResolvedValueOnce(guestPass(null))
      .mockResolvedValueOnce(guestPass(new Date('2026-11-16T20:00:00.000Z')));

    for (const usedClassStartsAt of [null, '2026-11-16T20:00:00.000Z']) {
      await request(app.getHttpServer())
        .get('/api/v1/clients/current/subscription')
        .set('authorization', bearer)
        .expect(200)
        .expect(({ body }) => {
          expect(body).toMatchObject({
            subscription: {
              planName: 'Pase de invitada',
              guestPass: { usedClassStartsAt },
            },
          });
        });
    }
  });

  // Walkthrough n.º 22 (C02j): a friend whose host's code was not active
  // learns why her account has no free class.
  it('says whose code was not active yet when she has no Plan', async () => {
    subscriptionView.mockResolvedValueOnce({
      status: 'none',
      subscription: null,
      inactiveInvite: { hostFirstName: 'Mariana' },
    });

    await request(app.getHttpServer())
      .get('/api/v1/clients/current/subscription')
      .set('authorization', bearer)
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          status: 'none',
          inactiveInvite: { hostFirstName: 'Mariana' },
        });
      });
  });

  it('serves the Plan, Branch, and Class Type catalogs', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/plans')
      .set('authorization', bearer)
      .expect(200)
      .expect([
        {
          id: planId,
          name: 'Bimestral 16 clases',
          durationDays: 60,
          // Deprecated (booking ADR-0016): no weekly cap, always null.
          weeklyClassCap: null,
          recommendedWeeklyClasses: 3,
          badge: 'Mejor precio',
          // Deprecated (ADR-0016): derived for store builds that read months.
          durationMonths: 2,
          classAllowance: 16,
          priceCentavos: 56_000,
          listPriceCentavos: 65_900,
          // BKM-019: only when 10 or fewer launch places are left.
          launchPlacesLeft: 6,
        },
      ]);
    await request(app.getHttpServer())
      .get('/api/v1/branches')
      .set('authorization', bearer)
      .expect(200)
      .expect([{ id: planId, name: 'Centro', address: 'Calle Ayacucho 245' }]);
    await request(app.getHttpServer())
      .get('/api/v1/class-types')
      .set('authorization', bearer)
      .expect(200)
      .expect([
        {
          id: planId,
          name: 'Reformer Pilates',
          description: 'Reformer',
          durationMinutes: 60,
        },
      ]);
  });

  it('returns Problem Details for unknown Plans and Sessions', async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/plans/${planId}`)
      .set('authorization', bearer)
      .expect('Content-Type', /application\/problem\+json/)
      .expect(404)
      .expect(({ body }) => {
        expect(body).toMatchObject({ status: 404, code: 'plan_not_found' });
      });
    await request(app.getHttpServer())
      .get(`/api/v1/sessions/${sessionId}`)
      .set('authorization', bearer)
      .expect(404)
      .expect(({ body }) => {
        expect(body).toMatchObject({ code: 'session_not_found' });
      });
  });

  // Walkthrough n.º 1 (C04p, C04q): the detail says, when it opens, which of
  // her Bookings stands on this class or at its time.
  it('tells the Client her own Booking around the class', async () => {
    const startsAt = new Date('2026-11-20T14:00:00.000Z');
    const endsAt = new Date('2026-11-20T14:50:00.000Z');
    findSessionDetail.mockResolvedValue({
      id: sessionId,
      startsAt,
      endsAt,
      capacity: 12,
      bookedCount: 9,
      availableSeats: 3,
      waitlistCount: 0,
    });
    findOwnBooking.mockResolvedValue({
      relation: 'overlapping',
      bookingId: 'booking-1',
      classTypeName: 'Mat Pilates',
      startsAt,
      endsAt,
    });

    const response = await request(app.getHttpServer())
      .get(`/api/v1/sessions/${sessionId}`)
      .set('authorization', bearer)
      .expect(200);

    expect((response.body as { yourBooking: unknown }).yourBooking).toEqual({
      relation: 'overlapping',
      bookingId: 'booking-1',
      classTypeName: 'Mat Pilates',
      startsAt: startsAt.toISOString(),
      endsAt: endsAt.toISOString(),
    });
    expect(findOwnBooking).toHaveBeenCalledWith({
      clientId: 'client-id',
      sessionId,
      startsAt,
      endsAt,
    });
  });

  it('requires authentication on every discovery route', async () => {
    for (const path of [
      '/api/v1/clients/current',
      '/api/v1/clients/current/subscription',
      '/api/v1/plans',
      '/api/v1/branches',
      '/api/v1/class-types',
      `/api/v1/sessions/${sessionId}`,
    ]) {
      await request(app.getHttpServer())
        .get(path)
        .expect('Content-Type', /application\/problem\+json/)
        .expect(401);
    }
  });
});
