import { type FirstClassItemDto, firstClassMessage } from "@pilates/api-contracts";
import { FormSheet } from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { type ReactNode, useState } from "react";

import { ContactSheetHeader } from "../contact-list-parts";
import type { ContactLogging } from "../contact-logging";
import { ContactReach } from "../contact-reach";
import { firstClassSheetLine } from "./first-class-copy";

type FirstClassNavigation = {
  navigate: (
    tab: "ClientsTab",
    nested: { screen: "ClientOverview"; params: { clientId: string }; initial: false },
  ) => void;
};

/**
 * The sheet of «Primera clase», for Para contactar and the Coordinator's
 * Inicio: her class, the message as it will be sent, and WhatsApp or the phone.
 * The contact is logged as any other (`logging`), which takes her off the list.
 */
export function useFirstClassSheet(
  people: readonly FirstClassItemDto[] | null,
  logging: ContactLogging,
): { open: (person: FirstClassItemDto) => void; sheet: ReactNode } {
  const navigation = useNavigation<FirstClassNavigation>();
  const [openId, setOpenId] = useState<string | null>(null);
  // The sheet follows the live list: she leaves it when she leaves the list.
  const person = people?.find((item) => item.clientId === openId) ?? null;
  const shut = () => setOpenId(null);
  return {
    open: ({ clientId }) => setOpenId(clientId),
    sheet:
      person === null ? null : (
        <FirstClassSheet
          onClose={shut}
          onLog={() => {
            shut();
            logging.startLog(person);
          }}
          onOpenFile={() => {
            shut();
            navigation.navigate("ClientsTab", {
              initial: false,
              params: { clientId: person.clientId },
              screen: "ClientOverview",
            });
          }}
          onReach={(href) => {
            shut();
            logging.reach(person, href);
          }}
          person={person}
        />
      ),
  };
}

function FirstClassSheet({
  onClose,
  onLog,
  onOpenFile,
  onReach,
  person,
}: {
  onClose: () => void;
  onLog: () => void;
  onOpenFile: () => void;
  onReach: (href: string) => void;
  person: FirstClassItemDto;
}) {
  return (
    <FormSheet onClose={onClose} testID="first-class-sheet" visible>
      <ContactSheetHeader
        detail={firstClassSheetLine(person)}
        name={person.name}
        onOpenFile={onOpenFile}
      />
      <ContactReach
        message={firstClassMessage(person)}
        name={person.name}
        onLog={onLog}
        onReach={onReach}
        phone={person.phone}
      />
    </FormSheet>
  );
}
