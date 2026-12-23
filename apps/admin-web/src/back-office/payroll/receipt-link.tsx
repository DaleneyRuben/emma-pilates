import { useState } from "react";
import { TextLink } from "../../components/ui/text-link";
import { ReceiptDialog } from "../../payments/receipt-dialog";

// Follow-up 224: «Ver» opens AW29's enlarged viewer. Finding 112: a payment
// recorded before receipts were required offers «Adjuntar», which opens
// AW12 on it, where saving waits for the photo.
export function ReceiptLink({
  url,
  name,
  onAttach,
}: {
  url: string | null;
  name: string;
  onAttach: () => void;
}) {
  const [open, setOpen] = useState(false);
  return (
    // The row opens AW12 on a click, and React bubbles the dialog's portal
    // events through this cell, so neither may reach the row.
    <span
      className="contents"
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => event.stopPropagation()}
    >
      {url === null ? (
        <TextLink
          aria-label={`Adjuntar comprobante de ${name}`}
          onClick={onAttach}
        >
          Adjuntar
        </TextLink>
      ) : (
        <>
          <TextLink
            aria-label={`Ver comprobante de ${name}`}
            onClick={() => setOpen(true)}
          >
            Ver
          </TextLink>
          <ReceiptDialog
            open={open}
            onOpenChange={setOpen}
            src={url}
            alt={`Comprobante de ${name}, ampliado`}
            caption={`Comprobante de ${name}`}
          />
        </>
      )}
    </span>
  );
}
