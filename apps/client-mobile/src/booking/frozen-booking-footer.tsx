import { formatCivilDate } from "../home/home-format";
import { BlockedFooter } from "./blocked-footer";

/**
 * Class detail on a frozen day (FIX-082; follow-up 337h, C04j): one neutral
 * line says until when the plan is frozen, the outlined button goes back to
 * another day.
 */
export function FrozenBookingFooter({
  endsOn,
  onOtherDay,
}: {
  endsOn: string;
  onOtherDay: () => void;
}) {
  return (
    <BlockedFooter
      action={{ label: "Elegir otro día", onPress: onOtherDay }}
      reason={`Tu plan está congelado hasta el ${formatCivilDate(endsOn)}.`}
    />
  );
}
