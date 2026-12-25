import type { UnfinishedPurchaseDto } from "@pilates/api-contracts";
import { illustrations, NoticeRow, StateScreen } from "@pilates/mobile-core";

import { RowCard } from "../../ui/card-pieces";
import { PurchaseRow } from "./purchase-row";

/** EQ-lista: who uploaded the photo first, then who did not. EQ-vacia when nobody waits. */
export function UnfinishedPurchasesList({
  items,
  onOpen,
}: {
  items: readonly UnfinishedPurchaseDto[];
  onOpen: (purchase: UnfinishedPurchaseDto) => void;
}) {
  if (items.length === 0) {
    return (
      <StateScreen
        illustration={illustrations.emptyGeneral}
        layout="ground"
        note="Aquí aparece quien empieza una compra en la app y no envía su comprobante."
        title="Ninguna compra quedó a medias"
      />
    );
  }
  const groups = [
    { hasReceipt: true, title: "Subieron la foto y falta enviarla" },
    { hasReceipt: false, title: "No subieron la foto" },
  ];
  return (
    <>
      <NoticeRow
        bordered
        icon="info"
        message="Escribe una sola vez por compra. Salen de la lista cuando las contactas, envían su comprobante o pasan 3 días."
      />
      {groups.map(({ hasReceipt, title }) => {
        const rows = items.filter((item) => item.hasReceipt === hasReceipt);
        return rows.length === 0 ? null : (
          <RowCard key={title} label={`${title} · ${rows.length}`}>
            {rows.map((purchase) => (
              <PurchaseRow key={purchase.purchaseIntentId} onOpen={onOpen} purchase={purchase} />
            ))}
          </RowCard>
        );
      })}
    </>
  );
}
