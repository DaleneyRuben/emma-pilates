import { PrimaryButton, TextButton } from "@pilates/mobile-core";

const weekdays = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];

/** «jue 3»: the last frozen day as C04j names it. */
export function frozenUntilDay(civil: string): string {
  const day = new Date(`${civil}T12:00:00.000Z`);
  return `${weekdays[day.getUTCDay()]} ${day.getUTCDate()}`;
}

/**
 * Class detail on a frozen day (FIX-082; round 2, C04j): the off button says
 * until when the plan is frozen, and the link goes back to another day.
 */
export function FrozenBookingFooter({
  endsOn,
  onOtherDay,
}: {
  endsOn: string;
  onOtherDay: () => void;
}) {
  return (
    <>
      <PrimaryButton
        disabled
        disabledReason={`Congelado hasta el ${frozenUntilDay(endsOn)}`}
        label="Reservar esta clase"
      />
      <TextButton label="Elegir otro día" onPress={onOtherDay} />
    </>
  );
}
