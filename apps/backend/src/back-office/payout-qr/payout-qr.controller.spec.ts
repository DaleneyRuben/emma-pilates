import type { Response } from 'express';
import type { BackOfficeOperations } from '../back-office-http';
import { BackOfficeError } from '../back-office-errors';
import {
  AdministratorPayoutQrController,
  OwnPayoutQrController,
} from './payout-qr.controller';

const bearer = 'Bearer AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA';
const qrId = '0b0f7a52-7d7c-4bbf-9d49-5d7bd4a1b2c3';
const staffId = '5c7a1c55-2d6e-4b1f-8f0e-3c2a9d8e7f61';
const principal = {
  accountId: 'account-id',
  authenticationSessionId: 'session-id',
  identity: {
    kind: 'staff' as const,
    staffMemberId: 'me',
    role: 'trainer' as const,
  },
};
const civil = (iso: string) => new Date(`${iso}T00:00:00.000Z`);
const uploadedAt = new Date('2026-11-28T15:00:00.000Z');
const saved = { id: qrId, validUntil: null, uploadedAt, problem: null };
const flagged = {
  ...saved,
  problem: { reportedAt: uploadedAt, reason: 'No se puede leer' },
};
const responseSink = () => {
  const headers: Record<string, string> = {};
  return {
    headers,
    response: {
      setHeader: (name: string, value: string) => (headers[name] = value),
    } as unknown as Response,
  };
};

describe('payout QR controllers (FIX-072)', () => {
  const resolvePrincipal = jest.fn();
  const payoutQrs = {
    readOwn: jest.fn(),
    setOwn: jest.fn(),
    readOwnImage: jest.fn(),
    readForStaffMember: jest.fn(),
    readImageForAdministrator: jest.fn(),
    reportProblem: jest.fn(),
  };
  const get = jest.fn();
  const operations = { payoutQrs } as unknown as BackOfficeOperations;
  const own = new OwnPayoutQrController(operations, resolvePrincipal, { get });
  const admin = new AdministratorPayoutQrController(
    operations,
    resolvePrincipal,
    { get },
  );

  beforeEach(() => {
    jest.resetAllMocks();
    resolvePrincipal.mockResolvedValue(principal);
  });

  // Owner, 2026-11-28: no last valid day; 1.3.0 builds still read
  // `validUntil` and `standing`, so the upload day and «expired» for a
  // reported problem keep them asking for a new QR.
  it('returns her QR with its upload day, its problem, and the fields 1.3.0 reads', async () => {
    payoutQrs.readOwn.mockResolvedValue(flagged);

    await expect(own.read(bearer)).resolves.toEqual({
      payoutQr: {
        id: qrId,
        uploadedAt,
        problem: { reportedAt: uploadedAt, reason: 'No se puede leer' },
        validUntil: '2026-11-28',
        standing: 'expired',
        imageUrl: `/api/v1/staff-members/current/payout-qr/${qrId}/image`,
      },
    });
    payoutQrs.readOwn.mockResolvedValue({
      ...saved,
      validUntil: civil('2027-01-15'),
    });
    await expect(own.read(bearer)).resolves.toMatchObject({
      payoutQr: { validUntil: '2027-01-15', standing: 'valid', problem: null },
    });
  });

  it('says she has none', async () => {
    payoutQrs.readOwn.mockResolvedValue(null);

    await expect(own.read(bearer)).resolves.toEqual({ payoutQr: null });
  });

  it('saves a new QR without a day, or with the one 1.3.0 sends, and refuses a malformed body', async () => {
    payoutQrs.setOwn.mockResolvedValue(saved);

    await expect(
      own.set(bearer, { imageAssetId: staffId }),
    ).resolves.toMatchObject({
      payoutQr: { id: qrId, problem: null },
    });
    expect(payoutQrs.setOwn).toHaveBeenCalledWith(
      { imageAssetId: staffId },
      principal,
    );
    const old = { imageAssetId: staffId, validUntil: '2027-01-15' };
    await own.set(bearer, old);
    expect(payoutQrs.setOwn).toHaveBeenLastCalledWith(old, principal);
    await expect(
      own.set(bearer, { imageAssetId: 'x', validUntil: '15/01/2027' }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it('refuses replacing her QR while the Administrator sees the app as her', async () => {
    resolvePrincipal.mockResolvedValue({
      ...principal,
      impersonation: { id: 'imp-1', administratorAccountId: 'admin-1' },
    });

    await expect(
      own.set(bearer, { imageAssetId: staffId, validUntil: '2027-01-15' }),
    ).rejects.toMatchObject({
      response: { code: 'impersonation_forbidden' },
      status: 403,
    });
    expect(payoutQrs.setOwn).not.toHaveBeenCalled();
  });

  it('maps a refused last day to its problem', async () => {
    payoutQrs.setOwn.mockRejectedValue(
      new BackOfficeError('payout_qr_valid_until_invalid'),
    );

    await expect(
      own.set(bearer, { imageAssetId: staffId, validUntil: '2026-11-18' }),
    ).rejects.toMatchObject({
      response: { code: 'payout_qr_valid_until_invalid' },
      status: 400,
    });
  });

  it('shows the Administrator no image route for a QR with a reported problem', async () => {
    payoutQrs.readForStaffMember.mockResolvedValue(flagged);

    await expect(admin.read(staffId, bearer)).resolves.toMatchObject({
      payoutQr: {
        id: qrId,
        problem: { reason: 'No se puede leer' },
        imageUrl: null,
      },
    });
    expect(payoutQrs.readForStaffMember).toHaveBeenCalledWith(
      { staffMemberId: staffId },
      principal,
    );
  });

  it('gives the Administrator the image route of a QR without a problem', async () => {
    payoutQrs.readForStaffMember.mockResolvedValue(saved);

    await expect(admin.read(staffId, bearer)).resolves.toMatchObject({
      payoutQr: { imageUrl: `/api/v1/administrator/payout-qrs/${qrId}/image` },
    });
  });

  it('streams a QR image uncached, readable by default', async () => {
    payoutQrs.readImageForAdministrator.mockResolvedValue({
      objectKey: 'private/qr',
      mediaType: 'image/jpeg',
    });
    get.mockResolvedValue(Buffer.from('qr'));
    const { headers, response } = responseSink();

    await admin.image(qrId, undefined, bearer, response);

    expect(payoutQrs.readImageForAdministrator).toHaveBeenCalledWith(
      { payoutQrId: qrId, variant: 'readable' },
      principal,
    );
    expect(headers).toEqual({
      'Content-Type': 'image/jpeg',
      'Cache-Control': 'no-store',
      'X-Content-Type-Options': 'nosniff',
    });
  });

  it('refuses the image of a QR with a reported problem', async () => {
    payoutQrs.readImageForAdministrator.mockRejectedValue(
      new BackOfficeError('payout_qr_problem_reported'),
    );

    await expect(
      admin.image(qrId, 'thumbnail', bearer, responseSink().response),
    ).rejects.toMatchObject({
      response: { code: 'payout_qr_problem_reported' },
      status: 409,
    });
  });

  it('reports a problem with an optional reason', async () => {
    payoutQrs.reportProblem.mockResolvedValue(flagged);

    await expect(
      admin.reportProblem(staffId, bearer, { reason: 'No se puede leer' }),
    ).resolves.toMatchObject({
      payoutQr: { problem: { reason: 'No se puede leer' } },
    });
    expect(payoutQrs.reportProblem).toHaveBeenCalledWith(
      { staffMemberId: staffId, reason: 'No se puede leer' },
      principal,
    );
    await admin.reportProblem(staffId, bearer, {});
    expect(payoutQrs.reportProblem).toHaveBeenLastCalledWith(
      { staffMemberId: staffId },
      principal,
    );
    await expect(
      admin.reportProblem(staffId, bearer, { reason: 7 }),
    ).rejects.toMatchObject({ status: 400 });
    payoutQrs.reportProblem.mockRejectedValue(
      new BackOfficeError('payout_qr_problem_reason_invalid'),
    );
    await expect(
      admin.reportProblem(staffId, bearer, { reason: 'x'.repeat(141) }),
    ).rejects.toMatchObject({
      response: { code: 'payout_qr_problem_reason_invalid' },
      status: 400,
    });
  });

  it('streams her own image through her own read', async () => {
    payoutQrs.readOwnImage.mockResolvedValue({
      objectKey: 'k',
      mediaType: 'image/png',
    });
    get.mockResolvedValue(Buffer.from('qr'));

    await own.image(qrId, 'thumbnail', bearer, responseSink().response);

    expect(payoutQrs.readOwnImage).toHaveBeenCalledWith(
      { payoutQrId: qrId, variant: 'thumbnail' },
      principal,
    );
  });
});
