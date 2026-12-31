import {
  createPrismaStudioSettings,
  readCurrentStudioSettings,
} from '../../src/booking/studio-settings/prisma-studio-settings';
import type { CloseDaysWorld } from './close-days-test-support';

/** Ten in the morning of that day, in La Paz. */
export const at = (date: string) => new Date(`${date}T14:00:00.000Z`);

export const settingsAt = (world: CloseDaysWorld, date: string) =>
  createPrismaStudioSettings(world.prisma, { now: () => at(date) });

/** The Administrator saves another Opening Date on that day. */
export const setOpeningDate = async (
  world: CloseDaysWorld,
  openingDate: string,
  date: string,
) => {
  const current = await readCurrentStudioSettings(world.prisma);
  return settingsAt(world, date).update(
    {
      expectedVersion: current.version,
      values: {
        minimumBookings: current.minimumBookings,
        taxRatePercent: current.taxRatePercent,
        renewalTargetMonths1To6Percent: current.renewalTargetMonths1To6Percent,
        renewalTargetMonths7To12Percent:
          current.renewalTargetMonths7To12Percent,
        renewalTargetFromMonth13Percent:
          current.renewalTargetFromMonth13Percent,
        openingDate,
      },
    },
    world.administrator,
  );
};
