import { formatMoney, type ClientPauseDto } from "@pilates/api-contracts";

import { awaitsReceipt, pauseInReviewLine, pauseReasonLine } from "../subscription/pause-copy";
import { HomeNotice } from "./home-notice";

/** The locked booking row's note while an observed payment holds the Plan. */
export function pauseLockNote(pause: Pick<ClientPauseDto, "regularization">): string {
  return awaitsReceipt(pause) ? "Tu pago no se confirmó" : "Tu pago está en revisión";
}

/**
 * Follow-up 331: Inicio's hero while an observed payment holds the Plan. C2
 * asks for a new receipt with the solid button; C5 says it is in review.
 */
export function HomePauseNotice({
  onOpenStatus,
  onRegularize,
  pause,
  planName,
}: {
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
        lines={[pauseInReviewLine]}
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
      eyebrow="Tu plan está en pausa"
      lines={[
        pauseReasonLine(pause),
        "Regularízalo para volver a reservar. Tus clases reservadas siguen en pie.",
      ]}
      testID="home-pause-card"
      title={planName}
    />
  );
}
