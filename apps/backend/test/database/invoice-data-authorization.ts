import type { MatrixRow } from './authorization-matrix';

// Follow-up 294 §3: a Client saves her own Invoice Data; no Staff Role does.
// Kept out of authorization-matrix.ts, which is past the file-size limit.
export const invoiceDataAuthorizationRows = (): Record<string, MatrixRow> => ({
  'PUT /api/v1/clients/current/invoice-data': {
    administrator: 'deny',
    coordinator: 'deny',
    body: { invoiceData: null, invoiceEveryPayment: false },
  },
});
