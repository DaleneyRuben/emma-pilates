import { NoticeRow, OutlinedButton } from "@pilates/mobile-core";

import type { AssistantApi } from "./assistant-api";
import {
  ClosePurchaseQuestion,
  closeFailedLine,
  useClosePurchase,
} from "./close-purchase-question";

/**
 * «Cerrar su compra»: the purchase a Client left open in her app stops
 * reception from charging.
 */
export function CloseOpenPurchase({
  api,
  clientId,
  onClosed,
  onGone,
  onSent,
}: {
  api: Pick<AssistantApi, "closeOpenPurchase" | "findOpenPurchase">;
  clientId: string;
  onClosed: () => void;
  /** It ended by itself meanwhile: she may be charged. */
  onGone: () => void;
  /** Her receipt is in review: she may not. */
  onSent: () => void;
}) {
  const closing = useClosePurchase(api, { onClosed, onGone });
  return (
    <>
      {closing.unread ? <NoticeRow bordered danger message={closeFailedLine} /> : null}
      <OutlinedButton
        busy={closing.busy && closing.step === null}
        label="Cerrar su compra"
        onPress={() => void closing.ask(clientId)}
        testID="close-purchase"
      />
      <ClosePurchaseQuestion atTheDesk closing={closing} onSent={onSent} />
    </>
  );
}
