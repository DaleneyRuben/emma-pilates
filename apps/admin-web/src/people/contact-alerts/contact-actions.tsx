import { Button } from "../../components/ui/button";
import { Check, MessageSquare } from "../../components/ui/icons";
import { whatsAppHref } from "./contact-alert-copy";

/** Who a contact is noted with: enough for the panel's line. */
export type ContactTarget = {
  clientId: string;
  name: string;
  phone: string | null;
};

/**
 * What the team does about one person to contact. WhatsApp opens only to a
 * usable mobile (walkthrough finding 114), with the message written, or empty
 * without one.
 */
export function ContactActions({
  person,
  message,
  onLog,
}: {
  person: ContactTarget;
  message: string | null;
  onLog: (person: ContactTarget) => void;
}) {
  const href = whatsAppHref(person.phone, message ?? undefined);
  return (
    <span className="flex flex-wrap gap-2">
      {href === null ? null : (
        <Button asChild variant="neutral" size="sm">
          <a href={href} target="_blank" rel="noreferrer">
            <MessageSquare size={16} aria-hidden="true" />
            WhatsApp
          </a>
        </Button>
      )}
      <Button variant="neutral" size="sm" onClick={() => onLog(person)}>
        <Check size={16} aria-hidden="true" />
        Anotar contacto
      </Button>
    </span>
  );
}
