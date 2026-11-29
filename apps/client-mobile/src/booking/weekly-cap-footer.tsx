import { PrimaryButton } from "@pilates/mobile-core";

import { FooterNotice } from "./footer-notice";
import { weekReopensLine } from "./session-detail-copy";

/**
 * C04r (follow-up 294 §1): the week's classes are used and no extra class is
 * left, so the server would refuse the booking. The notice, the off button
 * and the Monday she can book again.
 */
export function WeeklyCapFooter({ classDay }: { classDay: string }) {
  return (
    <>
      <FooterNotice>Ya usaste tus clases de esta semana.</FooterNotice>
      <PrimaryButton
        disabled
        disabledReason={weekReopensLine(classDay)}
        label="Reservar esta clase"
      />
    </>
  );
}

/** The server blocks only when the week's count is 0 and no extra class is left. */
export function weeklyCapReached(
  classesLeftThisWeek: number | null | undefined,
  covering: { extraClasses?: number } | null | undefined,
): boolean {
  return classesLeftThisWeek === 0 && (covering?.extraClasses ?? 0) === 0;
}
