import { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test } from '@nestjs/testing';
import { jest } from '@jest/globals';
import request from 'supertest';
import { App } from 'supertest/types';
import { PaymentRuleError } from '../src/booking/payments/payment-errors';
import {
  paymentCommands,
  PurchaseIntentsController,
} from '../src/booking/payments/payments.controller';
import { configureApplication } from '../src/http/configure-application';
import { ProblemDetailsFilter } from '../src/http/problem-details.filter';
import { authenticatedPrincipalResolver } from '../src/system-identity/authentication/authentication.controller';

const key = '11111111-1111-4111-8111-111111111111';
const planId = '22222222-2222-4222-8222-222222222222';
const client = {
  accountId: 'account-id',
  authenticationSessionId: 'authentication-session-id',
  identity: { kind: 'client', clientId: 'client-id' },
};

describe('a purchase at a price that changed (e2e)', () => {
  let app: INestApplication<App>;
  const createPurchaseIntent = jest.fn<() => Promise<unknown>>();

  beforeEach(async () => {
    const module = await Test.createTestingModule({
      controllers: [PurchaseIntentsController],
      providers: [
        {
          provide: authenticatedPrincipalResolver,
          useValue: () => Promise.resolve(client),
        },
        { provide: paymentCommands, useValue: { createPurchaseIntent } },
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

  const buy = (expectedAmountCentavos: number) =>
    request(app.getHttpServer())
      .post('/api/v1/purchase-intents')
      .set('authorization', `Bearer ${'a'.repeat(43)}`)
      .set('idempotency-key', key)
      .send({ planId, expectedAmountCentavos });

  it('answers the new amount and why beside the problem code', async () => {
    createPurchaseIntent.mockRejectedValueOnce(
      new PaymentRuleError('price_changed', 'The price is another one now', {
        amountDueCentavos: 56_000,
        listPriceCentavos: 56_000,
        reason: 'founder_places_gone',
      }),
    );

    await buy(47_600)
      .expect('Content-Type', /application\/problem\+json/)
      .expect(409)
      .expect(({ body }) => {
        expect(body).toMatchObject({
          status: 409,
          code: 'price_changed',
          amountDueCentavos: 56_000,
          listPriceCentavos: 56_000,
          reason: 'founder_places_gone',
        });
        expect(body).not.toHaveProperty('extensions');
      });
    expect(createPurchaseIntent).toHaveBeenCalledWith(
      { planId, expectedAmountCentavos: 47_600 },
      client,
      key,
    );
  });

  it('refuses an amount that is not a price', async () => {
    await buy(-1).expect(400);
    expect(createPurchaseIntent).not.toHaveBeenCalled();
  });
});
