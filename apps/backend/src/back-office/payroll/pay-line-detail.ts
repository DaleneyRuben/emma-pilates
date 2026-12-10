import { boliviaDate } from '../../time/bolivia-time';
import { civilListDate, clockOf } from '../../time/list-moment';

export { civilListDate };

// Finding 105: a pay line says which class or which Client it pays, so the
// Administrator can check it before approving. The text is the line's
// snapshot: an approved statement keeps it even if a name changes later.

// «lun 2 nov · 10:45», in Bolivia.
export const classMoment = (startsAt: Date): string =>
  `${civilListDate(boliviaDate(startsAt))} · ${clockOf(startsAt)}`;

// «Bs 480» or «Bs 1.534,90».
export const bolivianosText = (centavos: number): string => {
  const whole = Math.trunc(centavos / 100)
    .toString()
    .replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  const cents = centavos % 100;
  return cents === 0
    ? `Bs ${whole}`
    : `Bs ${whole},${cents.toString().padStart(2, '0')}`;
};

export const studentsText = (students: number): string =>
  `${students} ${students === 1 ? 'clienta' : 'clientas'}`;

export type ClassPlace = {
  startsAt: Date;
  branchName: string;
  classTypeName: string;
};

export const classPlaceText = (place: ClassPlace): string =>
  `${classMoment(place.startsAt)} · ${place.branchName} · ${place.classTypeName}`;
