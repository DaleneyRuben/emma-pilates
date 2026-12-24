import { randomUUID } from 'node:crypto';
import { BackOfficeError } from '../../src/back-office/back-office-errors';
import { createPrismaCashCloseExplanations } from '../../src/back-office/cash-close/prisma-cash-close-explanations';
import { createPrismaCashCloses } from '../../src/back-office/cash-close/prisma-cash-closes';
import {
  fixtures,
  hour,
  now,
  plan,
  startPaymentWorld,
} from './payment-lifecycle-test-support';

export const codeOf = async (work: Promise<unknown>): Promise<string> => {
  try {
    await work;
    return 'resolved';
  } catch (error) {
    if (error instanceof BackOfficeError) return error.code;
    return String(error);
  }
};

export const civil = (value: string) => new Date(`${value}T00:00:00.000Z`);
const branchNamed = (name: string) =>
  fixtures.branches.find((branch) => branch.name === name)!.id;
export const centro = branchNamed('Centro');
export const equipetrol = branchNamed('Equipetrol');
export const urubo = branchNamed('Urubó');

// `now` is Monday 2026-09-21 at 11:00 in Bolivia; the day closes at 19:00.
export const evening = new Date(now.getTime() + 8 * hour);
export const daysLater = (days: number) =>
  new Date(evening.getTime() + days * 24 * hour);

// 17B: a front desk with the closes, their explanations, and closes as the
// 1.6.0 server left them.
export const startCashCloseWorld = async () => {
  const world = await startPaymentWorld();
  const assistant = await world.staffPrincipal('camila.rojas@example.com');
  const administrator = await world.staffPrincipal('paola.mendoza@example.com');
  const closes = (at: Date = evening) =>
    createPrismaCashCloses(world.prisma, { now: () => at });
  const explanations = (at: Date = evening) =>
    createPrismaCashCloseExplanations(world.prisma, { now: () => at });

  const cashSale = async (branchId: string, at: Date) => {
    const buyer = await world.newClient(`Efectivo ${randomUUID()}`);
    await world
      .commands(at)
      .recordCashPayment(
        { clientId: buyer.clientId, planId: plan.id, branchId },
        administrator,
        randomUUID(),
      );
  };

  // A close whose drawer is `difference` away from the day's cash.
  const closeWith = async (
    branchId: string,
    difference: number,
    { at = evening, note = null as string | null } = {},
  ) => {
    if (difference < 0) await cashSale(branchId, new Date(at.getTime() - hour));
    const today = await closes(at).readToday({ branchId }, administrator);
    return closes(at).recordCashClose(
      {
        branchId,
        countedCentavos: today.expectedCentavos + difference,
        note,
      },
      administrator,
      randomUUID(),
    );
  };

  // A row as the 1.6.0 server wrote it: its audit record has no mark.
  const oldClose = async (
    branchId: string,
    businessDate: string,
    { difference = -500, note = null as string | null } = {},
  ) => {
    const close = await world.prisma.cashClose.create({
      data: {
        branchId,
        businessDate: civil(businessDate),
        expectedCentavos: 10_000,
        cashPaymentCount: 1,
        countedCentavos: 10_000 + difference,
        note,
        closedByAccountId: administrator.accountId,
        closedAt: new Date(`${businessDate}T23:00:00.000Z`),
      },
    });
    await world.prisma.auditRecord.create({
      data: {
        actionCode: 'cash_close.recorded',
        outcome: 'SUCCEEDED',
        actorKind: 'ACCOUNT',
        actorAccountId: administrator.accountId,
        actorRole: 'ADMINISTRATOR',
        targetType: 'cash_close',
        targetId: close.id,
        branchId,
        correlationId: randomUUID(),
        metadata: { businessDate, differenceCentavos: difference },
        occurredAt: close.closedAt,
      },
    });
    return close;
  };

  const historyClose = async (branchId: string, date: string) => {
    const history = await closes(daysLater(9)).listCashCloses(
      { branchId, month: date.slice(0, 7) },
      administrator,
    );
    return history.days.find(
      (day) => day.businessDate.getTime() === civil(date).getTime(),
    )!.close!;
  };

  return {
    world,
    assistant,
    administrator,
    closes,
    explanations,
    closeWith,
    oldClose,
    historyClose,
  };
};

export type CashCloseWorld = Awaited<ReturnType<typeof startCashCloseWorld>>;
