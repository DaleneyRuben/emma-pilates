import { AuthenticationRequiredError } from '../src/system-identity/authentication/resolve-authenticated-principal';
import { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { jest } from '@jest/globals';
import request from 'supertest';
import { App } from 'supertest/types';
import { AdministrationError } from '../src/booking/administration/administration-errors';
import type {
  StudioSettingsOperations,
  StudioSettingsView,
} from '../src/booking/studio-settings/prisma-studio-settings';
import { StudioSettingsError } from '../src/booking/studio-settings/studio-settings';
import {
  studioSettingsControllers,
  studioSettingsOperations,
} from '../src/booking/studio-settings/studio-settings.controller';
import { configureApplication } from '../src/http/configure-application';
import { ProblemDetailsFilter } from '../src/http/problem-details.filter';
import { authenticatedPrincipalResolver } from '../src/system-identity/authentication/authentication.controller';
import type { AuthenticatedPrincipal } from '../src/system-identity/authentication/resolve-authenticated-principal';

const adminPath = '/api/v1/administrator/studio-settings';
const rulesPath = '/api/v1/studio-rules';

const view: StudioSettingsView = {
  version: 3,
  cancellationWindowMinutes: 150,
  minimumBookings: 2,
  minimumBookingsCheckLeadMinutes: 180,
  startDateLimitDays: 14,
  bookingWindowDays: 7,
  founderPlaces: 40,
  founderDiscountPercent: 15,
  founderGapDays: 7,
  guestPassesPerClient: 1,
  invitesPerHostPerMonth: 1,
  inviteRewardClasses: 1,
  taxRatePercent: 16,
  evaluationPriceCentavos: 7_000,
  nutritionistFeeCentavos: 5_000,
  renewalTargetMonths1To6Percent: 80,
  renewalTargetMonths7To12Percent: 85,
  renewalTargetFromMonth13Percent: 90,
  openingDate: '2026-12-01',
  updatedAt: new Date('2026-10-23T15:00:00.000Z'),
  updatedByName: 'Paola Rivero',
};

const body = {
  expectedVersion: 3,
  minimumBookings: 3,
  taxRatePercent: 16,
  renewalTargetMonths1To6Percent: 80,
  renewalTargetMonths7To12Percent: 85,
  renewalTargetFromMonth13Percent: 90,
  openingDate: null,
};

describe('studio settings (e2e)', () => {
  let app: INestApplication<App>;
  const bearer = `Bearer ${'a'.repeat(43)}`;
  const administrator: AuthenticatedPrincipal = {
    accountId: 'account-id',
    authenticationSessionId: 'session-id',
    identity: {
      kind: 'staff',
      staffMemberId: 'staff-id',
      role: 'administrator',
      branchIds: [],
    },
  };
  const resolvePrincipal =
    jest.fn<(credential: string) => Promise<AuthenticatedPrincipal>>();
  const operations = {
    read: jest.fn<StudioSettingsOperations['read']>(),
    update: jest.fn<StudioSettingsOperations['update']>(),
    rules: jest.fn<StudioSettingsOperations['rules']>(),
    openingMoves: jest.fn<StudioSettingsOperations['openingMoves']>(),
  };

  beforeEach(async () => {
    resolvePrincipal.mockResolvedValue(administrator);
    Object.values(operations).forEach((operation) => operation.mockReset());
    operations.read.mockResolvedValue(view);
    operations.update.mockResolvedValue({ ...view, version: 4 });
    operations.rules.mockResolvedValue({
      cancellationWindowMinutes: 150,
      evaluationPriceCentavos: 7_000,
      plansFromPriceCentavos: 8_000,
      startDateLimitDays: 14,
      bookingWindowDays: 7,
      invitesPerHostPerMonth: 2,
      openingDate: null,
      bookingOpen: true,
    });

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [...studioSettingsControllers],
      providers: [
        { provide: authenticatedPrincipalResolver, useValue: resolvePrincipal },
        { provide: studioSettingsOperations, useValue: operations },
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

  it('answers the public rules without a credential, cached briefly', async () => {
    await request(app.getHttpServer())
      .get(rulesPath)
      .expect(200)
      .expect('cache-control', 'public, max-age=60')
      .expect({
        cancellationWindowMinutes: 150,
        evaluationPriceCentavos: 7000,
        plansFromPriceCentavos: 8000,
        startDateLimitDays: 14,
        bookingWindowDays: 7,
        invitesPerHostPerMonth: 2,
        openingDate: null,
        bookingOpen: true,
      });
    expect(resolvePrincipal).not.toHaveBeenCalled();
  });

  it('never lets the closed booking be cached, since it opens at any moment', async () => {
    operations.rules.mockResolvedValue({
      cancellationWindowMinutes: 150,
      evaluationPriceCentavos: 7_000,
      plansFromPriceCentavos: 8_000,
      startDateLimitDays: 14,
      bookingWindowDays: 7,
      invitesPerHostPerMonth: 2,
      openingDate: '2027-01-18',
      bookingOpen: false,
    });
    await request(app.getHttpServer())
      .get(rulesPath)
      .expect(200)
      .expect('cache-control', 'no-store');
  });

  it('reads the credential it is given, without needing a live one', async () => {
    resolvePrincipal.mockResolvedValue({ ...administrator, storeReview: true });
    await request(app.getHttpServer())
      .get(rulesPath)
      .set('authorization', `Bearer ${'r'.repeat(43)}`)
      .expect(200)
      .expect('cache-control', 'no-store');
    expect(resolvePrincipal).toHaveBeenCalledTimes(1);

    resolvePrincipal.mockRejectedValue(new AuthenticationRequiredError());
    await request(app.getHttpServer())
      .get(rulesPath)
      .set('authorization', `Bearer ${'e'.repeat(43)}`)
      .expect(200)
      .expect('cache-control', 'public, max-age=60');
  });

  it('reads every setting for the Administrator without caching', async () => {
    await request(app.getHttpServer())
      .get(adminPath)
      .set('authorization', bearer)
      .expect(200)
      .expect('cache-control', 'no-store')
      .expect({ ...view, updatedAt: '2026-10-23T15:00:00.000Z' });
    expect(operations.read).toHaveBeenCalledWith(administrator);
  });

  it('says how many Plans a new Opening Date would move', async () => {
    operations.openingMoves.mockResolvedValue({ plans: 12 });
    await request(app.getHttpServer())
      .get(`${adminPath}/opening-moves?openingDate=2027-01-18`)
      .set('authorization', bearer)
      .expect(200)
      .expect({ plans: 12 });
    expect(operations.openingMoves).toHaveBeenCalledWith(
      '2027-01-18',
      administrator,
    );
    await request(app.getHttpServer())
      .get(`${adminPath}/opening-moves?openingDate=2027-02-31`)
      .set('authorization', bearer)
      .expect(400);
  });

  it('saves the configurable values against the version the form read', async () => {
    await request(app.getHttpServer())
      .put(adminPath)
      .set('authorization', bearer)
      .send(body)
      .expect(200)
      .expect('cache-control', 'no-store')
      .expect(({ body: saved }: { body: { version: number } }) =>
        expect(saved.version).toBe(4),
      );
    const { expectedVersion, ...values } = body;
    expect(operations.update).toHaveBeenCalledWith(
      { expectedVersion, values },
      administrator,
    );
  });

  // FIX-026: the Booking Window travels in the same form; a form from before
  // it leaves it out and the value stays as it was.
  it('passes the Booking Window on when the form sends it', async () => {
    await request(app.getHttpServer())
      .put(adminPath)
      .set('authorization', bearer)
      .send({ ...body, bookingWindowDays: 14 })
      .expect(200);
    const { expectedVersion, ...values } = body;
    expect(operations.update).toHaveBeenCalledWith(
      { expectedVersion, values: { ...values, bookingWindowDays: 14 } },
      administrator,
    );
  });

  // R22: how many friends a month, optional for the same reason.
  it('passes the invitations a month on when the form sends them', async () => {
    await request(app.getHttpServer())
      .put(adminPath)
      .set('authorization', bearer)
      .send({ ...body, invitesPerHostPerMonth: 3 })
      .expect(200);
    const { expectedVersion, ...values } = body;
    expect(operations.update).toHaveBeenCalledWith(
      { expectedVersion, values: { ...values, invitesPerHostPerMonth: 3 } },
      administrator,
    );
  });

  it.each([
    {},
    { ...body, bookingWindowDays: '7' },
    { ...body, invitesPerHostPerMonth: '2' },
    { ...body, minimumBookings: '3' },
    { ...body, openingDate: 'mañana' },
    { ...body, cancellationWindowMinutes: 240 },
  ])('refuses the body %j', async (invalid) => {
    await request(app.getHttpServer())
      .put(adminPath)
      .set('authorization', bearer)
      .send(invalid)
      .expect(400)
      .expect(({ body: problem }: { body: { code: string } }) =>
        expect(problem.code).toBe('invalid_request'),
      );
    expect(operations.update).not.toHaveBeenCalled();
  });

  it.each([
    [new AdministrationError('administration_access_denied'), 403],
    [new StudioSettingsError('studio_settings_version_conflict'), 409],
    [new StudioSettingsError('invalid_studio_setting'), 400],
  ])('answers %s with %i', async (error, status) => {
    operations.update.mockRejectedValue(error);
    await request(app.getHttpServer())
      .put(adminPath)
      .set('authorization', bearer)
      .send(body)
      .expect(status)
      .expect(({ body: problem }: { body: { code: string } }) =>
        expect(problem.code).toBe(error.code),
      );
  });

  it('requires a credential for the Administrator routes', async () => {
    await request(app.getHttpServer()).get(adminPath).expect(401);
    await request(app.getHttpServer()).put(adminPath).send(body).expect(401);
  });
});
