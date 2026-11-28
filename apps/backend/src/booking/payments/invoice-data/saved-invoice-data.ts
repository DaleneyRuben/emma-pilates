import type { AuthenticatedPrincipal } from '../../../system-identity/authentication/resolve-authenticated-principal';
import { BookingAccessDeniedError } from '../../commands/create-booking';
import { normalizeInvoiceData, type InvoiceData } from './invoice-data';

/**
 * Follow-up 294 §3 (C17, C17e): the Invoice Data a Client saves once, and
 * whether her payments ask for an invoice by default («Pedir factura en cada
 * pago»). A payment still carries its own Invoice Data, as since PAY-007.
 */
export type InvoicePreference = {
  invoiceData: InvoiceData | null;
  everyPayment: boolean;
};

export type SavedInvoiceDataGateway = {
  savedFor: (clientId: string) => Promise<InvoicePreference>;
  save: (clientId: string, preference: InvoicePreference) => Promise<void>;
};

const isRecord = (value: unknown): value is Record<string, unknown> =>
  typeof value === 'object' && value !== null;

/** An invoice on every payment needs data to put on it. */
export const parseInvoicePreference = (
  body: unknown,
): InvoicePreference | 'invalid' => {
  if (!isRecord(body) || typeof body.invoiceEveryPayment !== 'boolean') {
    return 'invalid';
  }
  const invoiceData = normalizeInvoiceData(body.invoiceData);
  if (invoiceData === 'invalid') return 'invalid';
  if (body.invoiceEveryPayment && invoiceData === null) return 'invalid';
  return { invoiceData, everyPayment: body.invoiceEveryPayment };
};

const clientIdOf = (principal: AuthenticatedPrincipal): string => {
  if (principal.identity.kind !== 'client') {
    throw new BookingAccessDeniedError();
  }
  return principal.identity.clientId;
};

export const readClientInvoicePreference = async (
  principal: AuthenticatedPrincipal,
  dependencies: {
    gateway: SavedInvoiceDataGateway;
    lastFor: (clientId: string) => Promise<InvoiceData | null>;
  },
): Promise<{ last: InvoiceData | null; saved: InvoicePreference }> => {
  const clientId = clientIdOf(principal);
  const [last, saved] = await Promise.all([
    dependencies.lastFor(clientId),
    dependencies.gateway.savedFor(clientId),
  ]);
  return { last, saved };
};

export const saveClientInvoicePreference = async (
  preference: InvoicePreference,
  principal: AuthenticatedPrincipal,
  { gateway }: { gateway: SavedInvoiceDataGateway },
): Promise<InvoicePreference> => {
  await gateway.save(clientIdOf(principal), preference);
  return preference;
};
