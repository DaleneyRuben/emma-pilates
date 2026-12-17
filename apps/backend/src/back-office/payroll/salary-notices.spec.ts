import { salaryPaidNotice } from './salary-notices';

const day = (text: string) => new Date(`${text}T00:00:00.000Z`);
const base = {
  accountId: 'account',
  salaryPaymentId: 'payment',
  occurredAt: new Date('2026-12-17T13:41:00.000Z'),
};

// Follow-up 339b (owner, 2026-12-17): «siempre evitemos mensajes largos»: a
// title of about 40 characters, at most one short sentence under it.
describe('salary paid notice', () => {
  it('names the period it paid', () => {
    expect(
      salaryPaidNotice({
        ...base,
        amountCentavos: 84_500,
        period: { from: day('2026-11-16'), until: day('2026-12-01') },
      }),
    ).toMatchObject({
      type: 'salary_paid',
      title: 'Te pagamos Bs 845 por la quincena 16–30 nov.',
      message: '',
      destination: { type: 'own_pay', id: 'payment' },
    });
    expect(
      salaryPaidNotice({
        ...base,
        amountCentavos: 378_000,
        period: { from: day('2026-12-01'), until: day('2027-01-01') },
      }).title,
    ).toBe('Te pagamos Bs 3.780 por diciembre.');
  });

  it('names one Evaluation by its Client and day', () => {
    expect(
      salaryPaidNotice({
        ...base,
        amountCentavos: 5_000,
        period: { from: day('2026-12-16'), until: day('2026-12-17') },
        evaluationClientName: 'Mariana Peña',
      }),
    ).toMatchObject({
      title: 'Te pagamos Bs 50 por una evaluación.',
      message: 'Mariana Peña, mié 16 dic.',
    });
  });

  it('says only the amount of a payment with no statement', () => {
    expect(
      salaryPaidNotice({ ...base, amountCentavos: 20_000, period: null }).title,
    ).toBe('Te pagamos Bs 200.');
  });
});
