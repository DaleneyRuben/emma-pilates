import type { Prisma } from '../../../generated/prisma/client';
import type { SavedInvoiceDataGateway } from './saved-invoice-data';

// Follow-up 294 §3: the saved Invoice Data lives on the Client's own row;
// clearing it nulls both fields, nothing is deleted.
export const createPrismaSavedInvoiceData = (
  prisma: Prisma.TransactionClient,
  now: () => Date = () => new Date(),
): SavedInvoiceDataGateway => ({
  savedFor: async (clientId) => {
    const client = await prisma.client.findUniqueOrThrow({
      where: { id: clientId },
      select: {
        invoiceTaxId: true,
        invoiceName: true,
        invoiceEveryPayment: true,
      },
    });
    return {
      invoiceData:
        client.invoiceTaxId === null || client.invoiceName === null
          ? null
          : { taxId: client.invoiceTaxId, name: client.invoiceName },
      everyPayment: client.invoiceEveryPayment,
    };
  },
  save: async (clientId, preference) => {
    await prisma.client.update({
      where: { id: clientId },
      data: {
        invoiceTaxId: preference.invoiceData?.taxId ?? null,
        invoiceName: preference.invoiceData?.name ?? null,
        invoiceEveryPayment: preference.everyPayment,
        invoiceDataUpdatedAt: now(),
      },
    });
  },
});
