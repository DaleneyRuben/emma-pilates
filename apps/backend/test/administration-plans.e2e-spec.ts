import { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { jest } from '@jest/globals';
import request from 'supertest';
import { App } from 'supertest/types';
import {
  administrationControllers,
  administrationOperations,
} from '../src/booking/administration/administration.controller';
import { configureApplication } from '../src/http/configure-application';
import { ProblemDetailsFilter } from '../src/http/problem-details.filter';
import { authenticatedPrincipalResolver } from '../src/system-identity/authentication/authentication.controller';
import type { AuthenticatedPrincipal } from '../src/system-identity/authentication/resolve-authenticated-principal';

const bearer = `Bearer ${'a'.repeat(43)}`;
const id = '11111111-1111-4111-8111-111111111111';

type Operation = jest.Mock<(...args: unknown[]) => Promise<unknown>>;
const operation = (): Operation =>
  jest.fn<(...args: unknown[]) => Promise<unknown>>();

// AW04/AW05: Plans by days with an optional Weekly Cap (booking ADR-0005,
// ADR-0006); the response still carries the months old builds read.
describe('administrator Plan endpoints (e2e)', () => {
  let app: INestApplication<App>;
  const resolvePrincipal =
    jest.fn<
      (
        credential: string,
        meaningfulActivity: boolean,
      ) => Promise<AuthenticatedPrincipal>
    >();
  const catalog = {
    createPlan: operation(),
    updatePlan: operation(),
    setPlanVisibility: operation(),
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
    catalog.setPlanVisibility.mockResolvedValue({
      id,
      name: 'Paquete de 8 clases',
      durationDays: 30,
      recommendedWeeklyClasses: null,
      badge: null,
      classAllowance: 8,
      priceCentavos: 56_000,
      displayOrder: 0,
      hiddenAt: new Date('2026-09-23T12:00:00.000Z'),
    });

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: administrationControllers,
      providers: [
        { provide: authenticatedPrincipalResolver, useValue: resolvePrincipal },
        {
          provide: administrationOperations,
          useValue: { catalog, schedules: {}, oversight: {} },
        },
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

  it('creates a Plan by days with a recommendation and a badge, and derives the old months', async () => {
    catalog.createPlan.mockResolvedValue({
      id,
      name: 'Bimestral 16 clases',
      durationDays: 60,
      recommendedWeeklyClasses: 3,
      badge: 'Ideal para empezar',
      classAllowance: 16,
      priceCentavos: 112_000,
      displayOrder: 4,
      hiddenAt: null,
    });
    const input = {
      name: 'Bimestral 16 clases',
      durationDays: 60,
      recommendedWeeklyClasses: 3,
      badge: 'Ideal para empezar',
      classAllowance: 16,
      priceCentavos: 112_000,
      displayOrder: 4,
    };
    await request(app.getHttpServer())
      .post('/api/v1/administrator/plans')
      .set('authorization', bearer)
      .send(input)
      .expect(201)
      .expect(({ body }) =>
        expect(body).toEqual({
          id,
          ...input,
          weeklyClassCap: 3,
          durationMonths: 2,
          hiddenAt: null,
        }),
      );
    expect(catalog.createPlan).toHaveBeenCalledWith(input, expect.anything());
    await request(app.getHttpServer())
      .post('/api/v1/administrator/plans')
      .set('authorization', bearer)
      .send({ ...input, durationDays: 45 })
      .expect(400);
    await request(app.getHttpServer())
      .post('/api/v1/administrator/plans')
      .set('authorization', bearer)
      .send({ ...input, recommendedWeeklyClasses: 8 })
      .expect(400);
  });

  // Owner, 2026-12-05: the admin web is not redesigned yet, so its «Tope
  // semanal» keeps working and now sets the recommendation; a body without
  // the badge keeps it.
  it('takes the old weekly cap as the recommendation and keeps an omitted badge', async () => {
    catalog.updatePlan.mockResolvedValue({
      id,
      name: 'Trimestral 24 clases',
      durationDays: 90,
      recommendedWeeklyClasses: 4,
      badge: 'Mejor precio',
      classAllowance: 24,
      priceCentavos: 150_000,
      displayOrder: 6,
      hiddenAt: null,
    });
    const legacy = {
      name: 'Trimestral 24 clases',
      durationDays: 90,
      weeklyClassCap: 4,
      classAllowance: 24,
      priceCentavos: 150_000,
      displayOrder: 6,
    };

    await request(app.getHttpServer())
      .put(`/api/v1/administrator/plans/${id}`)
      .set('authorization', bearer)
      .send(legacy)
      .expect(200)
      .expect(({ body }) =>
        expect(body).toMatchObject({
          weeklyClassCap: 4,
          recommendedWeeklyClasses: 4,
          badge: 'Mejor precio',
        }),
      );
    expect(catalog.updatePlan).toHaveBeenCalledWith(
      {
        planId: id,
        name: 'Trimestral 24 clases',
        durationDays: 90,
        recommendedWeeklyClasses: 4,
        classAllowance: 24,
        priceCentavos: 150_000,
        displayOrder: 6,
      },
      expect.anything(),
    );
    await request(app.getHttpServer())
      .put(`/api/v1/administrator/plans/${id}`)
      .set('authorization', bearer)
      .send({ ...legacy, weeklyClassCap: null })
      .expect(200);
    expect(catalog.updatePlan).toHaveBeenLastCalledWith(
      expect.objectContaining({ recommendedWeeklyClasses: null }),
      expect.anything(),
    );
  });

  it('hides a Plan', async () => {
    await request(app.getHttpServer())
      .put(`/api/v1/administrator/plans/${id}/visibility`)
      .set('authorization', bearer)
      .send({ visible: false })
      .expect(200)
      .expect(({ body }: { body: { hiddenAt: string } }) =>
        expect(body.hiddenAt).toBe('2026-09-23T12:00:00.000Z'),
      );
    expect(catalog.setPlanVisibility).toHaveBeenCalledWith(
      { planId: id, visible: false },
      expect.anything(),
    );
  });
});
