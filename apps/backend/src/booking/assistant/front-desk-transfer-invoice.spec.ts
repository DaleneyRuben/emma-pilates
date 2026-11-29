import { parseRecordFrontDeskTransfer } from './assistant.dto';

const ids = {
  planId: '6f8e7a3e-7a26-4b8f-9d0b-0b3a4a3d1c11',
  branchId: '2b1c3d4e-5f60-4718-8a9b-0c1d2e3f4a5b',
  imageAssetId: '9a8b7c6d-5e4f-4a3b-9c2d-1e0f9a8b7c6d',
};

// Owner, 2026-11-28 (item 6): «Registrar pago» by QR takes the Invoice Data
// the cash sale takes; absent is «Sin factura», as older builds send it.
describe('the front-desk transfer request', () => {
  it('normalizes the Invoice Data it carries', () => {
    expect(
      parseRecordFrontDeskTransfer({
        ...ids,
        invoiceData: { taxId: ' 4567891-1a ', name: ' Ana  Pérez ' },
      }),
    ).toEqual({
      ...ids,
      invoiceData: { taxId: '4567891-1A', name: 'Ana Pérez' },
    });
  });

  it('reads an older build without Invoice Data as «Sin factura»', () => {
    expect(parseRecordFrontDeskTransfer(ids)).toEqual({
      ...ids,
      invoiceData: null,
    });
  });

  it('refuses half the Invoice Data', () => {
    expect(
      parseRecordFrontDeskTransfer({
        ...ids,
        invoiceData: { taxId: '4567891' },
      }),
    ).toBeNull();
  });
});
