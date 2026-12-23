import {
  classCountLabel,
  formatMoney,
  unfinishedPurchaseMessage,
  type UnfinishedPurchaseDto,
} from "@pilates/api-contracts";
import { FormSheet, NoticeRow, OutlinedButton, Text } from "@pilates/mobile-core";

import { contactUnreachable, contactWhatsAppHref } from "../contact-list-copy";
import { ContactActions, ContactSheetHeader } from "../contact-list-parts";
import { purchaseSheetLine } from "./purchase-copy";

/**
 * EQ-hoja-foto, EQ-hoja-abierta, EQ-hoja-cerrada: what she chose and did, then
 * WhatsApp with the message written, «Contactada», and «Cerrar compra» while
 * it is open. Nobody writes to her while she still has time and uploaded
 * nothing.
 */
export function PurchaseSheet({
  closing,
  failure,
  marking,
  onClose,
  onClosePurchase,
  onMark,
  onOpenFile,
  onReach,
  purchase,
}: {
  /** Its purchase is being read again before asking. */
  closing: boolean;
  failure: string | null;
  marking: boolean;
  onClose: () => void;
  onClosePurchase: () => void;
  onMark: () => void;
  onOpenFile: () => void;
  onReach: (href: string) => void;
  purchase: UnfinishedPurchaseDto;
}) {
  const { contactable, name, phone } = purchase;
  const whatsApp = contactWhatsAppHref(phone);
  const unreachable = contactUnreachable(phone);
  return (
    <FormSheet onClose={onClose} testID="unfinished-purchase-sheet" visible>
      <ContactSheetHeader
        detail={`${classCountLabel(purchase.classAllowance)} · ${formatMoney(purchase.amountDueCentavos)}`}
        name={name}
        onOpenFile={onOpenFile}
      />
      <Text variant="cuerpo">{purchaseSheetLine(purchase)}</Text>
      {!contactable ? null : whatsApp !== null ? (
        <ContactActions
          name={name}
          onReach={(href) =>
            onReach(
              href === whatsApp
                ? (contactWhatsAppHref(phone, unfinishedPurchaseMessage(purchase)) ?? href)
                : href,
            )
          }
          whatsApp={whatsApp}
        />
      ) : (
        <Text variant="cuerpo">
          {unreachable?.kind === "incomplete"
            ? unreachable.line
            : "Sin teléfono · Háblale en el estudio."}
        </Text>
      )}
      {failure === null ? null : <NoticeRow bordered danger message={failure} />}
      {contactable ? (
        <OutlinedButton busy={marking} disabled={closing} label="Contactada" onPress={onMark} />
      ) : null}
      {purchase.open ? (
        <OutlinedButton
          busy={closing}
          disabled={marking}
          label="Cerrar compra"
          onPress={onClosePurchase}
          tone="error"
        />
      ) : null}
    </FormSheet>
  );
}
