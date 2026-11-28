import type { AuthenticatedPrincipal } from '../../system-identity/authentication/resolve-authenticated-principal';
import { BackOfficeError } from '../back-office-errors';
import { ImageAssetNotAttachableError } from '../../uploads/image-asset-attachments';
import {
  createPayoutQrs,
  type PayoutQr,
  type PayoutQrGateway,
} from './payout-qrs';

const staff = (
  role: 'trainer' | 'administrator' | 'coordinator',
  staffMemberId = 'staff-daniela',
): AuthenticatedPrincipal =>
  ({
    accountId: `account-${role}`,
    identity: { kind: 'staff', role, staffMemberId },
  }) as unknown as AuthenticatedPrincipal;

const client = {
  accountId: 'account-client',
  identity: { kind: 'client', clientId: 'client-1' },
} as unknown as AuthenticatedPrincipal;

// 2026-11-28 14:00 in La Paz.
const now = new Date('2026-11-28T18:00:00.000Z');
const civil = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const uploadedAt = new Date('2026-11-20T15:00:00.000Z');

const saved: PayoutQr = {
  id: 'qr-1',
  validUntil: null,
  uploadedAt,
  problem: null,
};

const gatewayWith = (
  current: PayoutQr | null,
): jest.Mocked<PayoutQrGateway> => ({
  findCurrent: jest.fn().mockResolvedValue(current),
  replace: jest
    .fn()
    .mockImplementation(({ validUntil }: { validUntil: Date | null }) =>
      Promise.resolve({ ...saved, id: 'qr-new', validUntil, uploadedAt: now }),
    ),
  readImage: jest.fn().mockResolvedValue({
    objectKey: 'key',
    mediaType: 'image/png',
    problemReported: false,
  }),
  reportProblem: jest
    .fn()
    .mockImplementation(({ reason }: { reason: string | null }) =>
      Promise.resolve(
        current === null
          ? null
          : { ...current, problem: { reportedAt: now, reason } },
      ),
    ),
});

const operations = (gateway: PayoutQrGateway) =>
  createPayoutQrs({ gateway, now: () => now });

const actorOf = (role: string, accountId: string) => ({
  accountId,
  role,
  impersonationId: null,
});

// Owner, 2026-11-28 (payout QR 1.3.1): a payout QR has no last valid day any
// more; the Administrator reports a problem instead, and a new upload ends it.
describe('payout QRs', () => {
  it('lets any staff member read her own QR with its upload day and problem', async () => {
    const gateway = gatewayWith(saved);

    await expect(
      operations(gateway).readOwn(staff('trainer')),
    ).resolves.toEqual(saved);
    expect(gateway.findCurrent).toHaveBeenCalledWith('staff-daniela');
  });

  it('reads as none when she has not uploaded one', async () => {
    await expect(
      operations(gatewayWith(null)).readOwn(staff('coordinator')),
    ).resolves.toBeNull();
  });

  it('refuses a Client', async () => {
    await expect(operations(gatewayWith(null)).readOwn(client)).rejects.toEqual(
      new BackOfficeError('back_office_access_denied'),
    );
  });

  it('keeps a new photo with no last valid day', async () => {
    const gateway = gatewayWith(null);

    await expect(
      operations(gateway).setOwn({ imageAssetId: 'asset-1' }, staff('trainer')),
    ).resolves.toEqual({
      id: 'qr-new',
      validUntil: null,
      uploadedAt: now,
      problem: null,
    });
    expect(gateway.replace).toHaveBeenCalledWith({
      staffMemberId: 'staff-daniela',
      accountId: 'account-trainer',
      imageAssetId: 'asset-1',
      validUntil: null,
      actor: actorOf('TRAINER', 'account-trainer'),
      now,
    });
  });

  it('still keeps the day a 1.3.0 build sends, when it is a real day', async () => {
    const gateway = gatewayWith(null);

    await operations(gateway).setOwn(
      { imageAssetId: 'asset-1', validUntil: '2027-01-15' },
      staff('trainer'),
    );
    expect(gateway.replace).toHaveBeenCalledWith(
      expect.objectContaining({ validUntil: civil('2027-01-15') }),
    );
    await expect(
      operations(gateway).setOwn(
        { imageAssetId: 'asset-1', validUntil: '2027-02-30' },
        staff('trainer'),
      ),
    ).rejects.toEqual(new BackOfficeError('payout_qr_valid_until_invalid'));
  });

  it('says the photo is not ready when its upload cannot be attached', async () => {
    const gateway = gatewayWith(null);
    gateway.replace.mockRejectedValue(
      new ImageAssetNotAttachableError('not_ready'),
    );

    await expect(
      operations(gateway).setOwn({ imageAssetId: 'asset-1' }, staff('trainer')),
    ).rejects.toEqual(new BackOfficeError('payout_qr_not_ready'));
  });

  it('shows the Administrator a person’s QR', async () => {
    await expect(
      operations(gatewayWith(saved)).readForStaffMember(
        { staffMemberId: 'staff-daniela' },
        staff('administrator', 'staff-paola'),
      ),
    ).resolves.toEqual(saved);
  });

  it('keeps a person’s QR from anyone but the Administrator', async () => {
    await expect(
      operations(gatewayWith(null)).readForStaffMember(
        { staffMemberId: 'staff-daniela' },
        staff('coordinator', 'staff-paula'),
      ),
    ).rejects.toEqual(new BackOfficeError('back_office_access_denied'));
  });

  it('lets the Administrator report a problem with an optional reason', async () => {
    const gateway = gatewayWith(saved);

    await expect(
      operations(gateway).reportProblem(
        { staffMemberId: 'staff-daniela', reason: '  No se puede leer  ' },
        staff('administrator', 'staff-paola'),
      ),
    ).resolves.toEqual({
      ...saved,
      problem: { reportedAt: now, reason: 'No se puede leer' },
    });
    expect(gateway.reportProblem).toHaveBeenCalledWith({
      staffMemberId: 'staff-daniela',
      reason: 'No se puede leer',
      reporterAccountId: 'account-administrator',
      actor: actorOf('ADMINISTRATOR', 'account-administrator'),
      now,
    });

    await operations(gateway).reportProblem(
      { staffMemberId: 'staff-daniela', reason: '   ' },
      staff('administrator', 'staff-paola'),
    );
    expect(gateway.reportProblem).toHaveBeenLastCalledWith(
      expect.objectContaining({ reason: null }),
    );
  });

  it('refuses a reason over 140 characters, a missing QR, and anyone but the Administrator', async () => {
    await expect(
      operations(gatewayWith(saved)).reportProblem(
        { staffMemberId: 'staff-daniela', reason: 'x'.repeat(141) },
        staff('administrator', 'staff-paola'),
      ),
    ).rejects.toEqual(new BackOfficeError('payout_qr_problem_reason_invalid'));
    await expect(
      operations(gatewayWith(null)).reportProblem(
        { staffMemberId: 'staff-daniela' },
        staff('administrator', 'staff-paola'),
      ),
    ).rejects.toEqual(new BackOfficeError('payout_qr_not_found'));
    await expect(
      operations(gatewayWith(saved)).reportProblem(
        { staffMemberId: 'staff-daniela' },
        staff('coordinator', 'staff-paula'),
      ),
    ).rejects.toEqual(new BackOfficeError('back_office_access_denied'));
  });

  it('serves the Administrator the image of a QR without a reported problem', async () => {
    const gateway = gatewayWith(null);

    await expect(
      operations(gateway).readImageForAdministrator(
        { payoutQrId: 'qr-1', variant: 'readable' },
        staff('administrator', 'staff-paola'),
      ),
    ).resolves.toEqual({ objectKey: 'key', mediaType: 'image/png' });
    expect(gateway.readImage).toHaveBeenCalledWith({
      payoutQrId: 'qr-1',
      variant: 'readable',
      staffMemberId: null,
    });
  });

  it('refuses the Administrator the image of a QR with a reported problem', async () => {
    const gateway = gatewayWith(null);
    gateway.readImage.mockResolvedValue({
      objectKey: 'key',
      mediaType: 'image/png',
      problemReported: true,
    });

    await expect(
      operations(gateway).readImageForAdministrator(
        { payoutQrId: 'qr-1', variant: 'readable' },
        staff('administrator', 'staff-paola'),
      ),
    ).rejects.toEqual(new BackOfficeError('payout_qr_problem_reported'));
  });

  it('serves a staff member only her own QR, with a problem or not', async () => {
    const gateway = gatewayWith(null);
    gateway.readImage.mockResolvedValue(null);

    await expect(
      operations(gateway).readOwnImage(
        { payoutQrId: 'qr-other', variant: 'thumbnail' },
        staff('trainer'),
      ),
    ).rejects.toEqual(new BackOfficeError('payout_qr_not_found'));
    expect(gateway.readImage).toHaveBeenCalledWith({
      payoutQrId: 'qr-other',
      variant: 'thumbnail',
      staffMemberId: 'staff-daniela',
    });
  });
});
