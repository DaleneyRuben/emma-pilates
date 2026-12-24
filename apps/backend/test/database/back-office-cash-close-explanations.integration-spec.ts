import { randomUUID } from 'node:crypto';
import { BackOfficeError } from '../../src/back-office/back-office-errors';
import { createPrismaCashCloseExplanations } from '../../src/back-office/cash-close/prisma-cash-close-explanations';
import { createPrismaCashCloses } from '../../src/back-office/cash-close/prisma-cash-closes';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import {
  fixtures,
  hour,
  now,
  plan,
  startPaymentWorld,
} from './payment-lifecycle-test-support';

const codeOf = async (work: Promise<unknown>): Promise<string> => {
  try {
    await work;
    return 'resolved';
  } catch (error) {
    if (error instanceof BackOfficeError) return error.code;
    return String(error);
  }
};

const civil = (value: string) => new Date(`${value}T00:00:00.000Z`);
const branchNamed = (name: string) =>
  fixtures.branches.find((branch) => branch.name === name)!.id;

// `now` is Monday 2026-09-21 at 11:00 in Bolivia; the day closes at 19:00.
const evening = new Date(now.getTime() + 8 * hour);
const daysLater = (days: number) =>
  new Date(evening.getTime() + days * 24 * hour);

describe('Prisma Back Office cash close explanations (17B)', () => {
  let world: Awaited<ReturnType<typeof startPaymentWorld>>;
  let assistant: AuthenticatedPrincipal;
  let administrator: AuthenticatedPrincipal;
  const centro = branchNamed('Centro');
  const equipetrol = branchNamed('Equipetrol');
  const urubo = branchNamed('Urubó');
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

  beforeAll(async () => {
    world = await startPaymentWorld();
    assistant = await world.staffPrincipal('camila.rojas@example.com');
    administrator = await world.staffPrincipal('paola.mendoza@example.com');
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('answers at the close, corrects the next day, and keeps both answers', async () => {
    const close = await closeWith(centro, -1_000);
    expect(close.explanation).toBeNull();
    const before = await world.prisma.cashClose.findUniqueOrThrow({
      where: { id: close.id },
    });
    const key = randomUUID();
    const input = {
      cashCloseId: close.id,
      reason: 'wrong_change' as const,
      detail: null,
      replacesId: null,
    };

    const first = await explanations().explainCashClose(input, assistant, key);
    expect(first).toEqual({
      id: expect.any(String) as string,
      reason: 'wrong_change',
      detail: null,
      explainedAt: evening,
      explainedByName: 'Camila Rojas',
    });
    // A lost response replays; the same answer is never written twice.
    await expect(
      explanations().explainCashClose(input, assistant, key),
    ).resolves.toEqual(first);
    await expect(
      codeOf(
        explanations().explainCashClose(
          { ...input, reason: 'unknown' },
          assistant,
          key,
        ),
      ),
    ).resolves.toBe('idempotency_key_reused');
    await expect(
      closes().readToday({ branchId: centro }, assistant),
    ).resolves.toMatchObject({ close: { explanation: first } });

    const second = await explanations(daysLater(1)).explainCashClose(
      {
        cashCloseId: close.id,
        reason: 'other',
        detail: '  Compré agua  ',
        replacesId: first.id,
      },
      administrator,
      randomUUID(),
    );
    expect(second).toMatchObject({ reason: 'other', detail: 'Compré agua' });
    await expect(historyClose(centro, '2026-09-21')).resolves.toMatchObject({
      explanation: second,
      unexplained: false,
    });

    await expect(
      world.prisma.cashCloseExplanation.findMany({
        where: { cashCloseId: close.id },
        orderBy: { revision: 'asc' },
        select: { id: true, revision: true, reason: true, detail: true },
      }),
    ).resolves.toEqual([
      { id: first.id, revision: 1, reason: 'wrong_change', detail: null },
      { id: second.id, revision: 2, reason: 'other', detail: 'Compré agua' },
    ]);
    // The close itself never changes.
    await expect(
      world.prisma.cashClose.findUniqueOrThrow({ where: { id: close.id } }),
    ).resolves.toEqual(before);
    // Audited without the free text.
    await expect(
      world.prisma.auditRecord.findMany({
        where: { targetId: close.id, actionCode: 'cash_close.explained' },
        orderBy: { occurredAt: 'asc' },
        select: {
          actorRole: true,
          targetType: true,
          branchId: true,
          metadata: true,
        },
      }),
    ).resolves.toEqual([
      {
        actorRole: 'ASSISTANT',
        targetType: 'cash_close',
        branchId: centro,
        metadata: {
          businessDate: '2026-09-21',
          reason: 'wrong_change',
          revision: 1,
        },
      },
      {
        actorRole: 'ADMINISTRATOR',
        targetType: 'cash_close',
        branchId: centro,
        metadata: { businessDate: '2026-09-21', reason: 'other', revision: 2 },
      },
    ]);
  });

  it('saves one of two simultaneous answers, and refuses one that saw an older answer', async () => {
    const close = await closeWith(equipetrol, 550);
    const answer = (
      reason: 'overcharged' | 'unrecorded_payment',
      replacesId: string | null,
    ) =>
      codeOf(
        explanations().explainCashClose(
          { cashCloseId: close.id, reason, detail: null, replacesId },
          administrator,
          randomUUID(),
        ),
      );
    const outcomes = await Promise.all([
      answer('overcharged', null),
      answer('unrecorded_payment', null),
    ]);
    expect(outcomes.sort()).toEqual([
      'cash_close_explanation_changed',
      'resolved',
    ]);
    const saved = await world.prisma.cashCloseExplanation.findMany({
      where: { cashCloseId: close.id },
    });
    expect(saved).toHaveLength(1);
    await expect(answer('overcharged', null)).resolves.toBe(
      'cash_close_explanation_changed',
    );
    await expect(answer('overcharged', randomUUID())).resolves.toBe(
      'cash_close_explanation_changed',
    );
    const corrections = await Promise.all([
      answer('overcharged', saved[0].id),
      answer('unrecorded_payment', saved[0].id),
    ]);
    expect(corrections.sort()).toEqual([
      'cash_close_explanation_changed',
      'resolved',
    ]);
  });

  it('refuses a balanced close, an answer for the other sign, and an unknown close', async () => {
    const balanced = await closeWith(urubo, 0);
    const short = await oldClose(urubo, '2026-08-03');
    const explain = (
      cashCloseId: string,
      reason: 'overcharged' | 'unknown' | 'other',
    ) =>
      codeOf(
        explanations().explainCashClose(
          { cashCloseId, reason, detail: null, replacesId: null },
          administrator,
          randomUUID(),
        ),
      );
    await expect(explain(balanced.id, 'unknown')).resolves.toBe(
      'cash_close_without_difference',
    );
    await expect(explain(short.id, 'overcharged')).resolves.toBe(
      'invalid_back_office_value',
    );
    await expect(explain(short.id, 'other')).resolves.toBe(
      'invalid_back_office_value',
    );
    await expect(explain(randomUUID(), 'unknown')).resolves.toBe(
      'cash_close_not_found',
    );
  });

  it('lets only an Assistant at the close’s Branch or an Administrator answer', async () => {
    const close = await oldClose(urubo, '2026-08-04');
    const explain = (principal: AuthenticatedPrincipal) =>
      codeOf(
        explanations().explainCashClose(
          {
            cashCloseId: close.id,
            reason: 'unknown',
            detail: null,
            replacesId: null,
          },
          principal,
          randomUUID(),
        ),
      );
    await expect(explain(assistant)).resolves.toBe('branch_not_assigned');
    for (const denied of [
      await world.staffPrincipal('emma.vargas@example.com'),
      await world.staffPrincipal('gabriela.flores@example.com'),
      await world.staffPrincipal('carolina.rivas@example.com'),
      await world.newClient('Curiosa'),
    ]) {
      await expect(explain(denied)).resolves.toBe('back_office_access_denied');
    }
    await expect(explain(administrator)).resolves.toBe('resolved');
  });

  it('reminds of the latest unexplained close of the last seven days at that Branch', async () => {
    const at = new Date('2026-07-20T15:00:00.000Z');
    const toExplain = async (when: Date = at) =>
      (await closes(when).readToday({ branchId: centro }, assistant)).toExplain;
    await oldClose(centro, '2026-07-12'); // eight days ago
    await oldClose(equipetrol, '2026-07-19'); // another Branch
    await expect(toExplain()).resolves.toBeNull();

    const seven = await oldClose(centro, '2026-07-13');
    await oldClose(centro, '2026-07-16', { note: 'Faltó cambio' });
    await oldClose(centro, '2026-07-17', { difference: 0 });
    await expect(toExplain()).resolves.toMatchObject({ id: seven.id });

    const latest = await oldClose(centro, '2026-07-18');
    // Today's own close is asked about on its own screen.
    await oldClose(centro, '2026-07-20');
    await expect(toExplain()).resolves.toMatchObject({
      id: latest.id,
      businessDate: civil('2026-07-18'),
      differenceCentavos: -500,
      note: null,
      explanation: null,
    });

    await explanations(at).explainCashClose(
      {
        cashCloseId: latest.id,
        reason: 'unknown',
        detail: null,
        replacesId: null,
      },
      assistant,
      randomUUID(),
    );
    await expect(toExplain()).resolves.toMatchObject({ id: seven.id });
  });

  it('marks «Sin explicar» only on closes made since 1.7.0', async () => {
    const old = await oldClose(equipetrol, '2026-09-10');
    await expect(historyClose(equipetrol, '2026-09-10')).resolves.toMatchObject(
      { id: old.id, explanation: null, unexplained: false },
    );
    const on = (day: string) => new Date(`2026-09-${day}T23:00:00.000Z`);
    await closeWith(equipetrol, -300, { at: on('14') });
    await closeWith(equipetrol, -300, { at: on('15'), note: 'Faltó cambio' });
    await closeWith(equipetrol, 0, { at: on('16') });
    await expect(historyClose(equipetrol, '2026-09-14')).resolves.toMatchObject(
      { unexplained: true },
    );
    for (const date of ['2026-09-15', '2026-09-16']) {
      await expect(historyClose(equipetrol, date)).resolves.toMatchObject({
        unexplained: false,
      });
    }
  });

  it('is immutable in the database, with one row per revision and text only in «Otra cosa»', async () => {
    const close = await oldClose(urubo, '2026-08-05');
    const add = (row: {
      revision: number;
      reason: string;
      detail?: string | null;
    }) =>
      world.prisma.cashCloseExplanation.create({
        data: {
          cashCloseId: close.id,
          detail: null,
          ...row,
          explainedByAccountId: administrator.accountId,
          explainedAt: evening,
        },
      });
    const { id } = await add({ revision: 1, reason: 'unknown' });
    await expect(add({ revision: 1, reason: 'unknown' })).rejects.toThrow();
    for (const invalid of [
      { revision: 0, reason: 'unknown' },
      { revision: 2, reason: 'Unknown' },
      { revision: 2, reason: 'other' },
      { revision: 2, reason: 'other', detail: '   ' },
      { revision: 2, reason: 'other', detail: 'x'.repeat(501) },
      { revision: 2, reason: 'unknown', detail: 'Compré agua' },
    ]) {
      await expect(add(invalid)).rejects.toThrow(
        /cash_close_explanations_values_check/,
      );
    }
    await expect(
      world.pool.query(
        `UPDATE back_office.cash_close_explanations SET reason = 'other', detail = 'x' WHERE id = $1`,
        [id],
      ),
    ).rejects.toThrow();
    await expect(
      world.pool.query(
        `DELETE FROM back_office.cash_close_explanations WHERE id = $1`,
        [id],
      ),
    ).rejects.toThrow();
  });
});
