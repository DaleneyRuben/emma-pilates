import { countFormat } from "../components/table/pagination";
import { NeutralNotice } from "../components/ui/neutral-notice";

/**
 * List 19 (follow-ups 389, 393): the new receipt of an observed Payment is
 * reviewed only in the Staff app, so Pagos and Inicio say it waits there.
 */
export function NewReceiptsNotice({ count }: { count: number }) {
  return (
    <NeutralNotice still icon="info">
      {count === 1
        ? "Hay un comprobante nuevo de un pago que no había llegado. Revísalo en la app Emma Pilates Staff."
        : `Hay ${countFormat.format(count)} comprobantes nuevos de pagos que no habían llegado. Revísalos en la app Emma Pilates Staff.`}
    </NeutralNotice>
  );
}
