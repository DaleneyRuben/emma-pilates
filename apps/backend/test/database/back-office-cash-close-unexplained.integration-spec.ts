import { randomUUID } from 'node:crypto';
import {
  centro,
  civil,
  equipetrol,
  evening,
  urubo,
  startCashCloseWorld,
  type CashCloseWorld,
} from './cash-close-test-support';

describe('Prisma Back Office cash closes still to explain (17B)', () => {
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
