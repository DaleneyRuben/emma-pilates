import {
  capacityLabel,
  type AdministratorSessionAvailabilityDto,
} from "@pilates/api-contracts";
import { boliviaParts } from "../lib/bolivia-time";
import { flagLabel, type EquipmentFlag } from "./equipment-flag-data";
import { cancellationOf, causeLabel } from "./session-cancellation";

type Session = AdministratorSessionAvailabilityDto;

/** «Reformer» in a narrow block; the panel says «Reformer Pilates». */
export const shortTypeName = (name: string): string =>
  name.replace(/ pilates$/i, "");

/** «1 lugar», «8 lugares», «Llena». */
export const placesLeft = (left: number): string =>
  left <= 0 ? "Llena" : left === 1 ? "1 lugar" : `${left} lugares`;

/** All a class is, for a screen reader: the block shows less. */
export const sessionLabel = (
  session: Session,
  flag?: EquipmentFlag,
): string => {
  const cancellation = cancellationOf(session);
  const what = [
    session.classTypeName,
    boliviaParts(session.startsAt).time,
    session.trainerName,
  ];
  return (
    cancellation !== null
      ? [...what, causeLabel(cancellation.cause)]
      : [
          ...what,
          capacityLabel(session.bookedCount, session.capacity),
          ...(session.waitlistCount > 0
            ? [`${session.waitlistCount} en lista de espera`]
            : []),
          ...(flag === undefined ? [] : [flagLabel(flag)]),
        ]
  ).join(", ");
};
