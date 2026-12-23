import { formatMoney, type ClientPauseDto } from "@pilates/api-contracts";
import { bookingNoticeLine } from "@pilates/mobile-core";

import { awaitsReceipt, pauseReasonLine } from "../subscription/pause-copy";
import { HomeNotice } from "./home-notice";

/**
 * Follow-up 331: Inicio's hero while an observed payment holds the Plan. C2
 * asks for a new receipt with the solid button; C5 says it is in review.
 */
export function HomePauseNotice({
  closed,
  onOpenStatus,
  onRegularize,
  pause,
  planName,
}: {
  /** The studio has not opened booking. */
  closed: boolean;
  onOpenStatus: () => void;
  onRegularize: () => void;
  pause: ClientPauseDto;
  planName: string;
}) {
  const amount = formatMoney(pause.amountDueCentavos);
  if (!awaitsReceipt(pause)) {
    return (
      <HomeNotice
        corner={amount}
        eyebrow="Tu pago está en revisión"
        // Round 2 (C02n2): Inicio's own shorter line.
        lines={[closed ? bookingNoticeLine : "Podrás reservar cuando el estudio lo confirme."]}
        link={{ label: "Ver estado del pago", onPress: onOpenStatus, testID: "home-pause-status" }}
        onPress={onOpenStatus}
        testID="home-pause-card"
        title={planName}
      />
    );
  }
  return (
    <HomeNotice
      action={{
        // Board C2: the upload icon before the words, as C02d's.
        icon: "upload",
        label: "Regularizar mi pago",
        onPress: onRegularize,
        testID: "home-pause-regularize",
      }}
      corner={amount}
      eyebrow="Tienes un pago por regularizar"
      // Round 2 (C02n): the reason, then what still holds. The board draws the
      // reason in destructivo, but the type-scale guard forbids it on the 600
      // card (about 1.4 : 1); left to package Z with the S9 eyebrow.
      lines={[pauseReasonLine(pause), "Tus clases reservadas siguen en pie."]}
      testID="home-pause-card"
      title={planName}
    />
  );
}
