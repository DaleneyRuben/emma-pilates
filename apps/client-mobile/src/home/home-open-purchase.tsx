import { formatDeadline, formatMoney, type PurchaseIntentDto } from "@pilates/api-contracts";

import { ChangePlanSheet, useChangePlan } from "../payments/change-plan";
import { useKeptReceipt } from "../payments/kept-receipt";
import { HomeNotice } from "./home-notice";
import { HomeStage } from "./home-stage";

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
  staged = false,
}: {
  hasActivePlan: boolean;
  /** Its purchase is closed: «Elige tu plan». */
  onChoosePlan: () => void;
  onOpenPayment: () => void;
  onOpenStatus: () => void;
  purchase: PurchaseIntentDto;
  /** Without a Plan, under Inicio's big drawing (C02x2). */
  staged?: boolean;
}) {
  const kept = useKeptReceipt(purchase.id);
  const change = useChangePlan();
  const hasPhoto = kept.uri !== null;
  const send = { label: "Enviar comprobante", onPress: onOpenPayment, testID: "home-send-receipt" };
  const second = {
    label: "Elegir otro plan",
    onPress: () => change.ask(purchase),
    testID: "home-change-plan",
  };
  const amount = formatMoney(purchase.amountDueCentavos);
  const card = {
    corner: amount,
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
      {staged ? (
        <HomeStage
          action={{ ...send, icon: "upload" }}
          lines={[`${purchase.planName} · ${amount}`, ...card.lines]}
          second={second}
          testID={card.testID}
          title={card.eyebrow}
        />
      ) : (
        <HomeNotice {...card} action={{ ...send, icon: "upload" }} second={second} />
      )}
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
