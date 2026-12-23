import { formatDeadline, formatMoney, type PurchaseIntentDto } from "@pilates/api-contracts";

import { ChangePlanSheet, useChangePlan } from "../payments/change-plan";
import { useKeptReceipt } from "../payments/kept-receipt";
import { HomeNotice } from "./home-notice";

/**
 * I2-inicio-falta, I2-inicio-renueva: the purchase she started and did not
 * finish, with its deadline. In a renewal «Reservar otra clase» stays the
 * screen's solid button, so the card only links to the payment.
 */
export function HomeOpenPurchase({
  hasActivePlan,
  onChoosePlan,
  onOpenPayment,
  onOpenStatus,
  purchase,
}: {
  hasActivePlan: boolean;
  /** Its purchase is closed: «Elige tu plan». */
  onChoosePlan: () => void;
  onOpenPayment: () => void;
  onOpenStatus: () => void;
  purchase: PurchaseIntentDto;
}) {
  const kept = useKeptReceipt(purchase.id);
  const change = useChangePlan();
  const hasPhoto = kept.uri !== null;
  const send = { label: "Enviar comprobante", onPress: onOpenPayment, testID: "home-send-receipt" };
  const card = {
    corner: formatMoney(purchase.amountDueCentavos),
    eyebrow: "Te falta enviar tu comprobante",
    lines: [
      ...(hasPhoto ? ["Tu foto ya está lista."] : []),
      `Tienes hasta ${formatDeadline(purchase.expiresAt)}.`,
    ],
    onPress: onOpenPayment,
    testID: "home-open-purchase",
    title: purchase.planName,
  };
  if (hasActivePlan) return <HomeNotice {...card} link={send} />;
  return (
    <>
      <HomeNotice
        {...card}
        action={{ ...send, icon: "upload" }}
        second={{
          label: "Elegir otro plan",
          onPress: () => change.ask(purchase),
          testID: "home-change-plan",
        }}
      />
      <ChangePlanSheet
        change={change}
        hasPhoto={hasPhoto}
        onClosed={onChoosePlan}
        onSend={() => {
          change.dismiss();
          onOpenPayment();
        }}
        onStatus={() => {
          change.dismiss();
          onOpenStatus();
        }}
      />
    </>
  );
}
