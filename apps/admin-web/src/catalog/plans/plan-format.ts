// Booking ADR-0005 and ADR-0016 (follow-up 333): a Plan lasts 30, 60, or 90
// days and grants a fixed number of classes; any Plan may recommend 1 to 7
// classes a week, which is advice and never limits bookings.
export const planDurations = [30, 60, 90] as const;
export const weeklyRecommendations = [1, 2, 3, 4, 5, 6, 7] as const;

/** RW-ajustes-plan-etiqueta-repetida: «Bimestral», as the app groups Plans. */
export const durationName = (days: number): string =>
  days === 30 ? "Mensual" : days === 60 ? "Bimestral" : "Trimestral";

export const planBadgeMaxLength = 20;

export const durationLabel = (days: number): string => `${days} días`;

export const recommendationOption = (classes: number): string =>
  classes === 1 ? "1 clase por semana" : `${classes} clases por semana`;

/** RW-ajustes-planes-recomendacion's «Recomendado» column. */
export const recommendedLabel = (classes: number | null): string =>
  classes === null ? "—" : `${classes} por semana`;

export const allowanceLabel = (classes: number): string =>
  classes === 1 ? "1 clase" : `${classes} clases`;

/** The app draws the single class as a line of its own, without a tag. */
export const isSingleClass = (classAllowance: number | string): boolean =>
  Number(classAllowance) === 1;
