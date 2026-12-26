import { contactAlertMessage, type ContactAlertItemDto } from "@pilates/api-contracts";
import { FormSheet } from "@pilates/mobile-core";

import { contactRowLine } from "./contact-list-copy";
import { ContactSheetHeader } from "./contact-list-parts";
import type { ContactTarget } from "./contact-logging";
import { ContactReach, useSenderName } from "./contact-reach";

/**
 * E-K02 / K03 / K03a, the Para contactar sheet: her name and reason (›
 * opens her ficha), then the message, WhatsApp and the phone. With a phone
 * there is no «Anotar contacto»: K08 offers it when she comes back.
 */
export function ContactSheet({
  item,
  onClose,
  onLog,
  onOpenFile,
  onReach,
}: {
  item: ContactAlertItemDto | null;
  onClose: () => void;
  onLog: (target: ContactTarget) => void;
  onOpenFile: (item: ContactAlertItemDto) => void;
  onReach: (target: ContactTarget, href: string) => void;
}) {
  const sender = useSenderName();
  if (item === null) return null;
  const target = { clientId: item.clientId, name: item.name, phone: item.phone };
  return (
    <FormSheet onClose={onClose} testID="contact-sheet" visible>
      <ContactSheetHeader
        detail={contactRowLine(item)}
        name={item.name}
        onOpenFile={() => onOpenFile(item)}
      />
      <ContactReach
        message={contactAlertMessage(item, sender)}
        name={item.name}
        onLog={() => onLog(target)}
        onReach={(href) => onReach(target, href)}
        phone={item.phone}
      />
    </FormSheet>
  );
}
