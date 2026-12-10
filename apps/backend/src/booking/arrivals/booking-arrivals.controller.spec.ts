import { AdministrationError } from '../administration/administration-errors';
import { BookingArrivalsController } from './booking-arrivals.controller';

const bearer = 'Bearer AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const bookingId = '55555555-5555-4555-8555-555555555555';
const assistant = {
  accountId: 'assistant-account',
  authenticationSessionId: 'session',
  identity: {
    kind: 'staff' as const,
    staffMemberId: 'assistant',
    role: 'assistant' as const,
    branchIds: ['branch'],
  },
};

describe('BookingArrivalsController', () => {
  const resolvePrincipal = jest.fn();
  const change = jest.fn();
  const controller = new BookingArrivalsController(
    { change },
    resolvePrincipal,
  );

  beforeEach(() => {
    jest.resetAllMocks();
    resolvePrincipal.mockResolvedValue(assistant);
  });

  it('marks «Llegó» and answers when it was recorded', async () => {
    const arrivedAt = new Date('2026-11-26T21:40:00.000Z');
    change.mockResolvedValue({ arrivedAt });

    await expect(controller.record(bookingId, bearer)).resolves.toEqual({
      arrivedAt,
    });
    expect(change).toHaveBeenCalledWith(bookingId, 'record', assistant);
  });

  it('undoes «Llegó»', async () => {
    change.mockResolvedValue({ arrivedAt: null });

    await expect(controller.undo(bookingId, bearer)).resolves.toBeUndefined();
    expect(change).toHaveBeenCalledWith(bookingId, 'undo', assistant);
  });

  it('answers each refusal with its stable code', async () => {
    await expect(controller.record('nope', bearer)).rejects.toMatchObject({
      status: 400,
      response: { code: 'invalid_request' },
    });

    change.mockRejectedValue(new AdministrationError('arrival_not_open'));
    await expect(controller.record(bookingId, bearer)).rejects.toMatchObject({
      status: 409,
      response: { code: 'arrival_not_open' },
    });
  });
});
