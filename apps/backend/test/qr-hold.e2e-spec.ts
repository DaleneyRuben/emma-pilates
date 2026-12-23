import { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { jest } from '@jest/globals';
import request from 'supertest';
import { App } from 'supertest/types';
import { BookingAccessDeniedError } from '../src/booking/commands/create-booking';
import {
  QrHoldController,
  qrHolds,
} from '../src/booking/payments/qr-hold/qr-hold.controller';
import { configureApplication } from '../src/http/configure-application';
import { ProblemDetailsFilter } from '../src/http/problem-details.filter';
import { authenticatedPrincipalResolver } from '../src/system-identity/authentication/authentication.controller';

const clientId = '11111111-1111-4111-8111-111111111111';
const planId = '22222222-2222-4222-8222-222222222222';
const branchId = '33333333-3333-4333-8333-333333333333';
const path = `/api/v1/assistant/clients/${clientId}/qr-hold`;
const assistant = {
  accountId: 'account-id',
  authenticationSessionId: 'authentication-session-id',
  identity: {
    kind: 'staff',
    staffMemberId: 'staff-id',
    role: 'assistant',
    branchIds: [branchId],
  },
};

describe('the place held for a QR at the desk (e2e)', () => {
  let app: INestApplication<App>;
  const holds = {
    show: jest.fn<() => Promise<unknown>>(),
    release: jest.fn<() => Promise<void>>(),
  };

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [QrHoldController],
      providers: [
        {
          provide: authenticatedPrincipalResolver,
          useValue: () => Promise.resolve(assistant),
        },
        { provide: qrHolds, useValue: holds },
        { provide: APP_FILTER, useClass: ProblemDetailsFilter },
      ],
    }).compile();
    app = module.createNestApplication();
    configureApplication(app);
    await app.init();
  });

  afterEach(async () => {
    await app.close();
    jest.clearAllMocks();
  });

  const bearer = `Bearer ${'a'.repeat(43)}`;
  const show = (body: object) =>
    request(app.getHttpServer())
      .post(path)
      .set('authorization', bearer)
      .send(body);

  it('answers the amount to charge and until when it is hers', async () => {
    holds.show.mockResolvedValue({
      amountDueCentavos: 47_600,
      heldUntil: new Date('2026-09-21T15:15:00.000Z'),
    });

    await show({
      planId,
      branchId,
      startsOn: '2026-10-12',
      expectedAmountCentavos: 47_600,
    })
      .expect(200)
      .expect('Cache-Control', 'no-store')
      .expect({
        amountDueCentavos: 47_600,
        heldUntil: '2026-09-21T15:15:00.000Z',
      });
    expect(holds.show).toHaveBeenCalledWith(
      {
        clientId,
        planId,
        branchId,
        startsOn: '2026-10-12',
        expectedAmountCentavos: 47_600,
      },
      assistant,
    );
  });

  it('releases it without a body', async () => {
    holds.release.mockResolvedValue(undefined);
    await request(app.getHttpServer())
      .delete(path)
      .set('authorization', bearer)
      .expect(204);
    expect(holds.release).toHaveBeenCalledWith({ clientId }, assistant);
  });

  it('refuses a request without a Plan, and who does not sell', async () => {
    await show({ branchId }).expect(400);
    holds.show.mockRejectedValue(new BookingAccessDeniedError());
    await show({ planId, branchId }).expect(403);
  });
});
