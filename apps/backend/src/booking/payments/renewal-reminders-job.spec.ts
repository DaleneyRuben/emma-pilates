import type { PrismaClient } from '../../generated/prisma/client';
import { createSubscriptionReminderJob } from '../../notifications/subscription-reminder-job';
import { createClassesRanOutJob } from './classes-ran-out-job';
import { createRenewalRemindersJob } from './renewal-reminders-job';

jest.mock('../../notifications/subscription-reminder-job', () => ({
  createSubscriptionReminderJob: jest.fn(),
}));
jest.mock('./classes-ran-out-job', () => ({
  createClassesRanOutJob: jest.fn(),
}));

describe('createRenewalRemindersJob', () => {
  const ranOut = jest.fn<Promise<{ sent: number }>, []>();
  const expiring = jest.fn<Promise<{ reminded: number }>, []>();
  const job = () =>
    createRenewalRemindersJob({} as PrismaClient, () => new Date(), jest.fn());

  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(createClassesRanOutJob).mockReturnValue({ execute: ranOut });
    jest
      .mocked(createSubscriptionReminderJob)
      .mockReturnValue({ execute: expiring });
    expiring.mockResolvedValue({ reminded: 2 });
  });

  it('counts both notices', async () => {
    ranOut.mockResolvedValue({ sent: 1 });
    await expect(job().execute()).resolves.toEqual({ reminded: 3 });
  });

  it('still sends the expiry notices when one of the first failed, and says so', async () => {
    ranOut.mockRejectedValue(new Error('one failed'));
    await expect(job().execute()).rejects.toThrow('one failed');
    expect(expiring).toHaveBeenCalledTimes(1);
  });
});
