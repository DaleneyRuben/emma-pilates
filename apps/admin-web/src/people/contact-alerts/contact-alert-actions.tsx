import type { ContactAlertItemDto } from "@pilates/api-contracts";
import { Check, MessageSquare } from "../../components/ui/icons";
import { Button } from "../../components/ui/button";
import { isCompletePhone } from "../../lib/complete-phone";
import { useMarkClientContacted } from "./contact-alert-queries";
import { whatsAppHref } from "./contact-alert-copy";

export function ContactAlertActions({
  item,
  onMarked,
  onFailed,
}: {
  item: ContactAlertItemDto;
  onMarked: (name: string) => void;
  onFailed: (name: string) => void;
}) {
  const mark = useMarkClientContacted();
  // Walkthrough finding 114: WhatsApp opens only to a usable mobile;
  // the row says «Sin teléfono» or «Celular incompleto» otherwise.
  const href =
    item.phone !== null && isCompletePhone(item.phone)
      ? whatsAppHref(item.phone)
      : null;

  return (
    <span className="flex flex-wrap gap-2">
      {href === null ? null : (
        <Button asChild variant="neutral" size="sm">
          <a href={href} target="_blank" rel="noreferrer">
            <MessageSquare size={16} aria-hidden="true" />
            Abrir WhatsApp
          </a>
        </Button>
      )}
      <Button
        variant="neutral"
        size="sm"
        busy={mark.isPending}
        onClick={() => {
          void mark
            .mutateAsync(item.clientId)
            .then(() => onMarked(item.name))
            .catch(() => onFailed(item.name));
        }}
      >
        <Check size={16} aria-hidden="true" />
        Contactada
      </Button>
    </span>
  );
}
