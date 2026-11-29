import { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { jest } from '@jest/globals';
import request from 'supertest';
import { App } from 'supertest/types';
import { BookingAccessDeniedError } from '../src/booking/commands/create-booking';
import {
  AssistantInvoiceDataController,
  ClientInvoiceDataController,
  invoiceDataOperations,
} from '../src/booking/payments/invoice-data/invoice-data.controller';
import { configureApplication } from '../src/http/configure-application';
import { ProblemDetailsFilter } from '../src/http/problem-details.filter';
import { authenticatedPrincipalResolver } from '../src/system-identity/authentication/authentication.controller';
import type { AuthenticatedPrincipal } from '../src/system-identity/authentication/resolve-authenticated-principal';

const bearer = `Bearer ${'a'.repeat(43)}`;
const clientId = '11111111-1111-4111-8111-111111111111';
const paymentId = '22222222-2222-4222-8222-222222222222';
const ana = { taxId: '4567891', name: 'Ana Pérez' };

type Operation = jest.Mock<(...args: unknown[]) => Promise<unknown>>;

describe('Invoice Data endpoints (e2e)', () => {
  let app: INestApplication<App>;
  const principal: AuthenticatedPrincipal = {
    accountId: 'account-id',
    authenticationSessionId: 'session',
    identity: { kind: 'client', clientId },
  };
  const resolvePrincipal =
    jest.fn<
      (
        credential: string,
        meaningful: boolean,
      ) => Promise<AuthenticatedPrincipal>
    >();
  const operations: Record<
    'readClient' | 'readAssistant' | 'readSaved' | 'saveClient',
    Operation
  > = {
    readClient: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    readAssistant: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    readSaved: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
    saveClient: jest.fn<(...args: unknown[]) => Promise<unknown>>(),
  };

  beforeEach(async () => {
    resolvePrincipal.mockResolvedValue(principal);
    operations.readClient.mockResolvedValue(ana);
    operations.readAssistant.mockResolvedValue(null);
    operations.readSaved.mockResolvedValue({
      invoiceData: null,
      everyPayment: false,
    });

    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: [
        ClientInvoiceDataController,
        AssistantInvoiceDataController,
      ],
      providers: [
        { provide: authenticatedPrincipalResolver, useValue: resolvePrincipal },
        { provide: invoiceDataOperations, useValue: operations },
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

  it('serves the Client her last Invoice Data, uncached', async () => {
    await request(app.getHttpServer())
      .get('/api/v1/clients/current/invoice-data')
      .set('authorization', bearer)
      .expect(200)
      .expect('Cache-Control', 'no-store')
      .expect({
        invoiceData: ana,
        savedInvoiceData: null,
        invoiceEveryPayment: false,
      });
    expect(operations.readClient).toHaveBeenCalledWith(principal);

    await request(app.getHttpServer())
      .get('/api/v1/clients/current/invoice-data')
      .expect(401);
  });

  it('serves the front desk a Client’s last Invoice Data, or none', async () => {
    await request(app.getHttpServer())
      .get(`/api/v1/assistant/clients/${clientId}/invoice-data`)
      .set('authorization', bearer)
      .expect(200)
      .expect('Cache-Control', 'no-store')
      .expect({ invoiceData: null });
    expect(operations.readAssistant).toHaveBeenCalledWith(
      { clientId },
      principal,
    );

    operations.readAssistant.mockRejectedValueOnce(
      new BookingAccessDeniedError(),
    );
    await request(app.getHttpServer())
      .get(`/api/v1/assistant/clients/${clientId}/invoice-data`)
      .set('authorization', bearer)
      .expect(403)
      .expect(({ body }: { body: { code: string } }) =>
        expect(body.code).toBe('booking_access_denied'),
      );
    await request(app.getHttpServer())
      .get('/api/v1/assistant/clients/not-a-uuid/invoice-data')
      .set('authorization', bearer)
      .expect(400);
  });

  // Follow-up 294 §3: the Invoice Data she saves once and «Pedir factura en
  // cada pago», beside the last sale's prefill older builds read.
  it("serves and saves the Client's saved Invoice Data", async () => {
    operations.readSaved.mockResolvedValue({
      invoiceData: ana,
      everyPayment: true,
    });
    await request(app.getHttpServer())
      .get('/api/v1/clients/current/invoice-data')
      .set('authorization', bearer)
      .expect(200)
      .expect({
        invoiceData: ana,
        savedInvoiceData: ana,
        invoiceEveryPayment: true,
      });

    operations.saveClient.mockImplementation((preference) =>
      Promise.resolve(preference),
    );
    await request(app.getHttpServer())
      .put('/api/v1/clients/current/invoice-data')
      .set('authorization', bearer)
      .send({
        invoiceData: { taxId: ' 4567891 ', name: 'Ana  Pérez' },
        invoiceEveryPayment: true,
      })
      .expect(200)
      .expect({ savedInvoiceData: ana, invoiceEveryPayment: true });
    expect(operations.saveClient).toHaveBeenCalledWith(
      { invoiceData: ana, everyPayment: true },
      principal,
    );

    await request(app.getHttpServer())
      .put('/api/v1/clients/current/invoice-data')
      .set('authorization', bearer)
      .send({ invoiceData: null, invoiceEveryPayment: true })
      .expect(400);
    operations.saveClient.mockRejectedValueOnce(new BookingAccessDeniedError());
    await request(app.getHttpServer())
      .put('/api/v1/clients/current/invoice-data')
      .set('authorization', bearer)
      .send({ invoiceData: null, invoiceEveryPayment: false })
      .expect(403);
  });

  // FIX-044 (owner, 2026-11-05): a payment is «Factura emitida» only by
  // uploading the invoice, so the plain mark is no longer served.
  it('no longer serves the plain «Factura emitida» mark', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/administrator/payments/${paymentId}/invoice-issued`)
      .set('authorization', bearer)
      .expect(404);
    await request(app.getHttpServer())
      .delete(`/api/v1/administrator/payments/${paymentId}/invoice-issued`)
      .set('authorization', bearer)
      .expect(404);
  });
});
