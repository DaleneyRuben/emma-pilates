import { randomUUID } from 'node:crypto';
import type { AuthenticatedPrincipal } from '../../src/system-identity/authentication/resolve-authenticated-principal';
import { impersonating, openImpersonation } from './impersonation-test-support';
import {
  centro,
  codeOf,
  daysLater,
  equipetrol,
  evening,
  urubo,
  startCashCloseWorld,
  type CashCloseWorld,
} from './cash-close-test-support';

describe('Prisma Back Office cash close explanations (17B)', () => {
  let world: CashCloseWorld['world'];
  let assistant: CashCloseWorld['assistant'];
  let administrator: CashCloseWorld['administrator'];
  let closes: CashCloseWorld['closes'];
  let explanations: CashCloseWorld['explanations'];
  let closeWith: CashCloseWorld['closeWith'];
  let oldClose: CashCloseWorld['oldClose'];
  let historyClose: CashCloseWorld['historyClose'];

  beforeAll(async () => {
    ({
      world,
      assistant,
      administrator,
      closes,
      explanations,
      closeWith,
      oldClose,
      historyClose,
    } = await startCashCloseWorld());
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

  it('replays a lost close with the answer it has by now, also one the previous server stored', async () => {
    const at = daysLater(3);
    const key = randomUUID();
    const input = { branchId: centro, countedCentavos: 700, note: null };
    const close = await closes(at).recordCashClose(input, assistant, key);
    const replay = () => closes(at).recordCashClose(input, assistant, key);
    // The 1.6.0 server stored its response without the field.
    await world.pool.query(
      `UPDATE system.idempotency_records
       SET response_body = response_body - 'explanation'
       WHERE idempotency_key = $1`,
      [key],
    );
    await expect(replay()).resolves.toEqual(close);

    const explanation = await explanations(at).explainCashClose(
      {
        cashCloseId: close.id,
        reason: 'overcharged',
        detail: null,
        replacesId: null,
      },
      administrator,
      randomUUID(),
    );
    await expect(replay()).resolves.toEqual({ ...close, explanation });
  });

  it('writes one answer for the same key at once, and replays it after a correction', async () => {
    const at = daysLater(4);
    const close = await closeWith(centro, 550, { at });
    const key = randomUUID();
    const input = {
      cashCloseId: close.id,
      reason: 'overcharged' as const,
      detail: null,
      replacesId: null,
    };
    const send = () => explanations(at).explainCashClose(input, assistant, key);
    const [first, same] = await Promise.all([send(), send()]);
    expect(same).toEqual(first);
    await explanations(at).explainCashClose(
      { ...input, reason: 'unrecorded_payment', replacesId: first.id },
      administrator,
      randomUUID(),
    );
    await expect(send()).resolves.toEqual(first);
    await expect(
      world.prisma.cashCloseExplanation.count({
        where: { cashCloseId: close.id },
      }),
    ).resolves.toBe(2);
  });

  it('audits the Administrator who answers while seeing the app as an Assistant', async () => {
    const at = daysLater(5);
    const close = await closeWith(centro, 550, { at });
    const { identity } = assistant;
    if (identity.kind !== 'staff') throw new Error('staff expected');
    const impersonation = await openImpersonation(world.prisma, {
      administratorAccountId: administrator.accountId,
      staffMemberId: identity.staffMemberId,
      now: at,
    });
    await explanations(at).explainCashClose(
      {
        cashCloseId: close.id,
        reason: 'unknown',
        detail: null,
        replacesId: null,
      },
      impersonating(assistant, impersonation),
      randomUUID(),
    );
    await expect(
      world.prisma.auditRecord.findFirstOrThrow({
        where: { targetId: close.id, actionCode: 'cash_close.explained' },
        select: {
          actorAccountId: true,
          actorRole: true,
          impersonationId: true,
        },
      }),
    ).resolves.toEqual({
      actorAccountId: administrator.accountId,
      actorRole: 'ADMINISTRATOR',
      impersonationId: impersonation.id,
    });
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
});
