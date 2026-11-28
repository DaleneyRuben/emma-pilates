import { createPrismaSavedInvoiceData } from '../../src/booking/payments/invoice-data/prisma-saved-invoice-data';
import {
  startPaymentWorld,
  type PaymentWorld,
} from './payment-lifecycle-test-support';

// Follow-up 294 §3 (owner-approved migration of 2026-11-28): the Invoice
// Data a Client saves once and «Pedir factura en cada pago», on her row.
describe('saved Invoice Data (PostgreSQL)', () => {
  let world: PaymentWorld;
  const saved = () => createPrismaSavedInvoiceData(world.prisma);

  beforeAll(async () => {
    world = await startPaymentWorld();
  });

  afterAll(async () => {
    await world?.stop();
  });

  it('reads nothing saved for a Client who never saved', async () => {
    const buyer = await world.newClient('Sin datos guardados');

    await expect(saved().savedFor(buyer.clientId)).resolves.toEqual({
      invoiceData: null,
      everyPayment: false,
    });
  });

  it('keeps what she saves, changes it, and clears it without deleting anything', async () => {
    const buyer = await world.newClient('Datos guardados');
    const ana = { taxId: '4567891', name: 'Ana Pérez' };

    await saved().save(buyer.clientId, {
      invoiceData: ana,
      everyPayment: true,
    });
    await expect(saved().savedFor(buyer.clientId)).resolves.toEqual({
      invoiceData: ana,
      everyPayment: true,
    });

    await saved().save(buyer.clientId, {
      invoiceData: { taxId: '1020304050', name: 'Estudio Ana SRL' },
      everyPayment: false,
    });
    await expect(saved().savedFor(buyer.clientId)).resolves.toEqual({
      invoiceData: { taxId: '1020304050', name: 'Estudio Ana SRL' },
      everyPayment: false,
    });

    await saved().save(buyer.clientId, {
      invoiceData: null,
      everyPayment: false,
    });
    await expect(saved().savedFor(buyer.clientId)).resolves.toEqual({
      invoiceData: null,
      everyPayment: false,
    });
    await expect(
      world.prisma.client.findUniqueOrThrow({
        where: { id: buyer.clientId },
        select: { deletedAt: true, invoiceDataUpdatedAt: true },
      }),
    ).resolves.toEqual({
      deletedAt: null,
      invoiceDataUpdatedAt: expect.any(Date) as Date,
    });
  });

  it('refuses half the Invoice Data in the database too', async () => {
    const buyer = await world.newClient('Medio dato');

    await expect(
      world.prisma.client.update({
        where: { id: buyer.clientId },
        data: { invoiceTaxId: '4567891' },
      }),
    ).rejects.toThrow();
  });
});
