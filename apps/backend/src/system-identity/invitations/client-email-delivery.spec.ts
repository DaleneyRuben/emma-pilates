import { readClientEmailDelivery } from './client-email-delivery';
import {
  InvitationAccessDeniedError,
  ClientInvitationNotFoundError,
} from './client-invitations';
import {
  client,
  createTransaction,
  dependencies,
  staff,
} from './client-invitations-test-support';

const bouncedAt = new Date('2026-11-20T15:00:00.000Z');

// Walkthrough n.º 2 and audit V09-6 (owner, 2026-12-31): the Clientas file
// says that her email bounced, whether or not she ever activated.
describe('reading whether a Client’s email bounced', () => {
  it.each([
    ['bounced', bouncedAt, true],
    ['reaches her', null, false],
  ] as const)(
    'answers for any Client whose email %s',
    async (_label, at, bounced) => {
      const transaction = createTransaction({
        // Active: there is no invitation left to follow up.
        findInvitation: jest.fn().mockResolvedValue(null),
        emailBouncedAt: jest.fn().mockResolvedValue(at),
      });

      await expect(
        readClientEmailDelivery(
          { clientId: 'client-1' },
          staff('assistant'),
          dependencies(transaction),
        ),
      ).resolves.toEqual({
        clientId: 'client-1',
        email: 'ana@example.com',
        bounced,
        bouncedAt: at,
      });
      expect(transaction.emailBouncedAt).toHaveBeenCalledWith(
        'ana@example.com',
      );
    },
  );

  it('has nothing to say of a Client without an Account', async () => {
    const transaction = createTransaction({
      findClientEmail: jest.fn().mockResolvedValue(null),
    });

    await expect(
      readClientEmailDelivery(
        { clientId: 'client-1' },
        staff('coordinator'),
        dependencies(transaction),
      ),
    ).rejects.toBeInstanceOf(ClientInvitationNotFoundError);
  });

  it.each([staff('trainer'), client])(
    'is only for the staff who see her file',
    async (principal) => {
      const transaction = createTransaction();

      await expect(
        readClientEmailDelivery(
          { clientId: 'client-1' },
          principal,
          dependencies(transaction),
        ),
      ).rejects.toBeInstanceOf(InvitationAccessDeniedError);
      expect(transaction.findClientEmail).not.toHaveBeenCalled();
    },
  );
});
