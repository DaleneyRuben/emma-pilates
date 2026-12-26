import { INestApplication } from '@nestjs/common';
import { APP_FILTER } from '@nestjs/core';
import { Test, TestingModule } from '@nestjs/testing';
import { jest } from '@jest/globals';
import request from 'supertest';
import { App } from 'supertest/types';
import { BackOfficeError } from '../src/back-office/back-office-errors';
import {
  backOfficeControllers,
  backOfficeOperations,
} from '../src/back-office/back-office.controller';
import { configureApplication } from '../src/http/configure-application';
import { ProblemDetailsFilter } from '../src/http/problem-details.filter';
import { authenticatedPrincipalResolver } from '../src/system-identity/authentication/authentication.controller';
import type { AuthenticatedPrincipal } from '../src/system-identity/authentication/resolve-authenticated-principal';
import { OBJECT_STORAGE } from '../src/uploads/object-storage.module';

const bearer = `Bearer ${'a'.repeat(43)}`;
const id = '11111111-1111-4111-8111-111111111111';
const other = '22222222-2222-4222-8222-222222222222';
type Operation = jest.Mock<(...args: unknown[]) => Promise<unknown>>;
const operation = (): Operation =>
  jest.fn<(...args: unknown[]) => Promise<unknown>>();

// «Se repite cada mes»: what is still to pay, paying it and stopping it.
describe('repeated expenses (e2e)', () => {
  let app: INestApplication<App>;
  const resolvePrincipal =
    jest.fn<
      (
        credential: string,
        meaningfulActivity: boolean,
      ) => Promise<AuthenticatedPrincipal>
    >();
  const expenses = {
    expenseMonth: operation(),
    pendingExpenses: operation(),
    endRepeatedExpense: operation(),
    recordExpense: operation(),
    listExpenses: operation(),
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
    const moduleFixture: TestingModule = await Test.createTestingModule({
      controllers: backOfficeControllers,
      providers: [
        { provide: authenticatedPrincipalResolver, useValue: resolvePrincipal },
        { provide: OBJECT_STORAGE, useValue: { get: jest.fn() } },
        { provide: backOfficeOperations, useValue: { expenses } },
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

  const month = new Date('2027-01-01T00:00:00.000Z');
  const pending = {
    recurringExpenseId: id,
    branchId: other,
    month,
    expectedCentavos: 680_000,
    previousMonth: null,
    expenseCategoryId: other,
    expenseCategoryName: 'Alquiler',
    detail: null,
  };
  const pendingBody = {
    recurringExpenseId: id,
    month: '2027-01-01',
    expectedCentavos: 680_000,
    previousMonth: null,
    expenseCategoryId: other,
    expenseCategoryName: 'Alquiler',
    detail: null,
  };
  const path = '/api/v1/administrator/recurring-expenses';

  it('answers what a month has paid and still has to pay', async () => {
    expenses.expenseMonth.mockResolvedValue({
      month,
      pending: [pending],
      pendingCentavos: 680_000,
      totalCentavos: 0,
      byCategory: [],
    });
    await request(app.getHttpServer())
      .get(`${path}/month?branchId=${other}&month=2027-01`)
      .set('authorization', bearer)
      .expect(200)
      .expect(({ body }) =>
        expect(body).toEqual({
          month: '2027-01-01',
          pending: [pendingBody],
          pendingCentavos: 680_000,
          totalCentavos: 0,
          byCategory: [],
        }),
      );
    expect(expenses.expenseMonth).toHaveBeenCalledWith(
      { branchId: other, month },
      expect.anything(),
    );
    await request(app.getHttpServer())
      .get(`${path}/month?branchId=${other}&month=2027-13`)
      .set('authorization', bearer)
      .expect(400);
  });

  it('answers what a new expense of a category could be paying', async () => {
    expenses.pendingExpenses.mockResolvedValue([pending]);
    await request(app.getHttpServer())
      .get(`${path}/pending?branchId=${other}&expenseCategoryId=${other}`)
      .set('authorization', bearer)
      .expect(200)
      .expect(({ body }) => expect(body).toEqual({ items: [pendingBody] }));
  });

  it('stops one, and says when the month was not to pay', async () => {
    const stop = (body: object) =>
      request(app.getHttpServer())
        .post(`${path}/${id}/end`)
        .set('authorization', bearer)
        .send(body);
    expenses.endRepeatedExpense.mockResolvedValue(undefined);
    await stop({ month: '2027-01' }).expect(204);
    expect(expenses.endRepeatedExpense).toHaveBeenCalledWith(
      { recurringExpenseId: id, month },
      expect.anything(),
    );
    await stop({}).expect(400);
    expenses.endRepeatedExpense.mockRejectedValue(
      new BackOfficeError('recurring_expense_not_pending'),
    );
    await stop({ month: '2027-01' })
      .expect(409)
      .expect(({ body }: { body: { code: string } }) =>
        expect(body.code).toBe('recurring_expense_not_pending'),
      );
  });

  it('records the month one pays, never beside a new mark', async () => {
    const expense = {
      id,
      incurredOn: new Date('2026-12-30T00:00:00.000Z'),
      recurringMonth: month,
      repeatsMonthly: true,
    };
    expenses.recordExpense.mockResolvedValue(expense);
    const record = (rest: object) =>
      request(app.getHttpServer())
        .post('/api/v1/administrator/expenses')
        .set('authorization', bearer)
        .set('idempotency-key', id)
        .send({
          branchId: other,
          expenseCategoryId: other,
          amountCentavos: 680_000,
          incurredOn: '2026-12-30',
          ...rest,
        });
    const pays = { recurringExpenseId: id, month: '2027-01' };
    await record({ pays })
      .expect(201)
      .expect(({ body }) =>
        expect(body).toMatchObject({
          incurredOn: '2026-12-30',
          recurringMonth: '2027-01-01',
          repeatsMonthly: true,
        }),
      );
    expect(expenses.recordExpense).toHaveBeenCalledWith(
      expect.objectContaining({ pays: { recurringExpenseId: id, month } }),
      expect.anything(),
      id,
    );
    await record({ pays, repeatsMonthly: true }).expect(400);
  });
});
