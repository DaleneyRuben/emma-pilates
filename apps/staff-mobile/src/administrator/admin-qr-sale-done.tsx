import { PrimaryButton } from "@pilates/mobile-core";

import { SaleResultFrame } from "../assistant/sale-result-frame";
import { ValueRow } from "../ui/value-row";

/**
 * E-D42 «Comprobante guardado»: the Administrator's own QR sale waits for a
 * confirmation only she gives, so its one action, «Confirmar ahora», opens
 * Confirmar pago for it. No «¿Te equivocaste?»: the board draws none.
 */
export function AdminQrSaleDone({
  amount,
  classes,
  closed,
  firstName,
  onBack,
  onConfirm,
  startsOn,
}: {
  amount: string;
  classes: string;
  /** Before the studio opens booking, confirming does not let her book. */
  closed: boolean;
  firstName: string;
  onBack: () => void;
  onConfirm: () => void;
  /** A next Plan's first day, «vie 4 dic»; left out when it starts at once. */
  startsOn?: string;
}) {
  const rows = [
    <ValueRow compact key="plan" label="Plan" value={classes} />,
    ...(startsOn === undefined
      ? []
      : [<ValueRow compact key="starts" label="Empieza" value={startsOn} />]),
    <ValueRow compact key="amount" label="Transferencia por QR" value={amount} />,
    <ValueRow compact key="state" label="Estado" value="Por confirmar" />,
  ];
  return (
    <SaleResultFrame
      actions={
        <PrimaryButton label="Confirmar ahora" onPress={onConfirm} testID="admin-qr-confirm-now" />
      }
      note={closed ? undefined : `Confirma el pago para que ${firstName} pueda reservar.`}
      onBack={onBack}
      rows={rows}
      title="Comprobante guardado"
    />
  );
}
