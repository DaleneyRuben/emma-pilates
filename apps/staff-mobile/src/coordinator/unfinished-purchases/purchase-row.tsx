import { formatMoney, type UnfinishedPurchaseDto } from "@pilates/api-contracts";
import { ClientFace } from "@pilates/mobile-core";

import { useStaffFetcher } from "../../staff-fetcher";
import { PersonRow, personRowLine } from "../../ui/person-row";
import { purchaseHomeLine, purchaseRowLine } from "./purchase-copy";

/** EQ-lista: her name, when her purchase closes, and its amount. EQ-inicio-coord has no amount. */
export function PurchaseRow({
  atHome = false,
  onOpen,
  purchase,
}: {
  atHome?: boolean;
  onOpen: (purchase: UnfinishedPurchaseDto) => void;
  purchase: UnfinishedPurchaseDto;
}) {
  const fetcher = useStaffFetcher();
  const amount = atHome ? undefined : formatMoney(purchase.amountDueCentavos);
  const line = atHome ? purchaseHomeLine(purchase) : purchaseRowLine(purchase);
  return (
    <PersonRow
      accessibilityLabel={[`${purchase.name}. ${line}`, amount].filter(Boolean).join(". ")}
      amount={amount}
      detail={line}
      face={
        <ClientFace
          fetcher={fetcher}
          name={purchase.name}
          photo={purchase.photo}
          size={40}
          tone="neutral"
        />
      }
      name={purchase.name}
      onPress={() => onOpen(purchase)}
      testID={`unfinished-purchase-${purchase.purchaseIntentId}`}
    />
  );
}

PurchaseRow.rowLine = personRowLine;
