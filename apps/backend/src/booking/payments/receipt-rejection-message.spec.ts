import { receiptRejectionMessage } from './receipt-rejection-message';

describe('receiptRejectionMessage', () => {
  it.each([
    ['El monto no coincide', 'El monto no coincide.'],
    ['El monto no coincide.', 'El monto no coincide.'],
    ['¿Es de otra cuenta?', '¿Es de otra cuenta?'],
    ['¡No se lee!', '¡No se lee!'],
    ['No se lee…', 'No se lee…'],
    ['No se lee  ', 'No se lee.'],
  ])('closes the reason «%s» once', (reason, sentence) => {
    expect(
      receiptRejectionMessage(reason, 'Sube uno nuevo para activar tu plan.'),
    ).toBe(`Motivo: ${sentence} Sube uno nuevo para activar tu plan.`);
  });
});
