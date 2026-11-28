import type { AuthenticatedPrincipal } from '../../../system-identity/authentication/resolve-authenticated-principal';
import { BookingAccessDeniedError } from '../../commands/create-booking';
import {
  parseInvoicePreference,
  readClientInvoicePreference,
  saveClientInvoicePreference,
  type InvoicePreference,
  type SavedInvoiceDataGateway,
} from './saved-invoice-data';

const client: AuthenticatedPrincipal = {
  accountId: 'account-1',
  authenticationSessionId: 'session-1',
  identity: { kind: 'client', clientId: 'client-1' },
};
const staff: AuthenticatedPrincipal = {
  accountId: 'account-2',
  authenticationSessionId: 'session-2',
  identity: {
    kind: 'staff',
    staffMemberId: 'staff-1',
    role: 'assistant',
    branchIds: [],
  },
};

const ana = { taxId: '4567891', name: 'Ana Pérez' };

const memoryGateway = (initial: InvoicePreference) => {
  let stored = initial;
  const saved: { clientId: string; preference: InvoicePreference }[] = [];
  const gateway: SavedInvoiceDataGateway = {
    savedFor: () => Promise.resolve(stored),
    save: (clientId, preference) => {
      saved.push({ clientId, preference });
      stored = preference;
      return Promise.resolve();
    },
  };
  return { gateway, saved };
};

// Follow-up 294 §3: the Client saves her Invoice Data once, with «Pedir
// factura en cada pago», and her payments use them.
describe('saved Invoice Data', () => {
  it('normalizes the data and the setting she saves', () => {
    expect(
      parseInvoicePreference({
        invoiceData: { taxId: ' 4567891-1a ', name: '  Ana   Pérez ' },
        invoiceEveryPayment: true,
      }),
    ).toEqual({
      invoiceData: { taxId: '4567891-1A', name: 'Ana Pérez' },
      everyPayment: true,
    });
    expect(
      parseInvoicePreference({ invoiceData: null, invoiceEveryPayment: false }),
    ).toEqual({ invoiceData: null, everyPayment: false });
  });

  it('refuses an invoice on every payment without data, half the data, or no setting', () => {
    expect(
      parseInvoicePreference({ invoiceData: null, invoiceEveryPayment: true }),
    ).toBe('invalid');
    expect(
      parseInvoicePreference({
        invoiceData: { taxId: '4567891' },
        invoiceEveryPayment: false,
      }),
    ).toBe('invalid');
    expect(parseInvoicePreference({ invoiceData: ana })).toBe('invalid');
    expect(parseInvoicePreference('nope')).toBe('invalid');
  });

  it("reads her saved data beside the last sale's prefill", async () => {
    const { gateway } = memoryGateway({ invoiceData: ana, everyPayment: true });

    await expect(
      readClientInvoicePreference(client, {
        gateway,
        lastFor: () => Promise.resolve({ taxId: '1020304050', name: 'Otra' }),
      }),
    ).resolves.toEqual({
      last: { taxId: '1020304050', name: 'Otra' },
      saved: { invoiceData: ana, everyPayment: true },
    });
  });

  it('saves for the signed-in Client only', async () => {
    const { gateway, saved } = memoryGateway({
      invoiceData: null,
      everyPayment: false,
    });

    await expect(
      saveClientInvoicePreference(
        { invoiceData: ana, everyPayment: true },
        client,
        { gateway },
      ),
    ).resolves.toEqual({ invoiceData: ana, everyPayment: true });
    expect(saved).toEqual([
      {
        clientId: 'client-1',
        preference: { invoiceData: ana, everyPayment: true },
      },
    ]);
    await expect(
      saveClientInvoicePreference(
        { invoiceData: null, everyPayment: false },
        staff,
        { gateway },
      ),
    ).rejects.toBeInstanceOf(BookingAccessDeniedError);
  });
});
