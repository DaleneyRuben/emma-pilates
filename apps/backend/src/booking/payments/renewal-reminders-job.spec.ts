import type { PrismaClient } from '../../generated/prisma/client';
import { createSubscriptionReminderJob } from '../../notifications/subscription-reminder-job';
import { createClassesRanOutJob } from './classes-ran-out-job';
import { createLeftBehindClassesJob } from './left-behind-classes-job';
import { createRenewalRemindersJob } from './renewal-reminders-job';

jest.mock('../../notifications/subscription-reminder-job', () => ({
  createSubscriptionReminderJob: jest.fn(),
}));
jest.mock('./classes-ran-out-job', () => ({
  createClassesRanOutJob: jest.fn(),
}));
jest.mock('./left-behind-classes-job', () => ({
  createLeftBehindClassesJob: jest.fn(),
}));

describe('createRenewalRemindersJob', () => {
  const ranOut = jest.fn<Promise<{ sent: number }>, []>();
  const expiring = jest.fn<Promise<{ reminded: number }>, []>();
  const leftBehind = jest.fn<Promise<{ moved: number }>, []>();
  const job = () =>
    createRenewalRemindersJob({} as PrismaClient, () => new Date(), jest.fn());

  beforeEach(() => {
    jest.resetAllMocks();
    jest.mocked(createClassesRanOutJob).mockReturnValue({ execute: ranOut });
    jest
      .mocked(createSubscriptionReminderJob)
      .mockReturnValue({ execute: expiring });
    jest
      .mocked(createLeftBehindClassesJob)
      .mockReturnValue({ execute: leftBehind });
    leftBehind.mockResolvedValue({ moved: 0 });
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

  it('passes the classes left behind before it tells anyone she has none', async () => {
    ranOut.mockResolvedValue({ sent: 0 });
    await job().execute();
    expect(leftBehind.mock.invocationCallOrder[0]).toBeLessThan(
      ranOut.mock.invocationCallOrder[0],
    );
  });

  it('sends both notices when passing a class failed, and says so', async () => {
    leftBehind.mockRejectedValue(new Error('one plan failed'));
    ranOut.mockResolvedValue({ sent: 1 });
    await expect(job().execute()).rejects.toThrow('one plan failed');
    expect(ranOut).toHaveBeenCalledTimes(1);
    expect(expiring).toHaveBeenCalledTimes(1);
  });
});
