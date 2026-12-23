import { type FirstClassItemDto, firstClassMessage } from "@pilates/api-contracts";
import { colors, FormSheet, OutlinedButton, radii, spacing, Text } from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { type ReactNode, useState } from "react";
import { StyleSheet, View } from "react-native";

import { contactUnreachable, contactWhatsAppHref } from "../contact-list-copy";
import { ContactActions, ContactSheetHeader } from "../contact-list-parts";
import type { ContactLogging } from "../contact-logging";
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
  const whatsApp = contactWhatsAppHref(person.phone);
  const unreachable = contactUnreachable(person.phone);
  const message = firstClassMessage(person);
  return (
    <FormSheet onClose={onClose} testID="first-class-sheet" visible>
      <ContactSheetHeader
        detail={firstClassSheetLine(person)}
        name={person.name}
        onOpenFile={onOpenFile}
      />
      {whatsApp !== null ? (
        <>
          <View style={styles.written}>
            <Text variant="compacto-600">El mensaje ya va escrito</Text>
            <View style={styles.message}>
              <Text variant="cuerpo">{message}</Text>
            </View>
          </View>
          <ContactActions
            name={person.name}
            onReach={(href) =>
              onReach(
                href === whatsApp ? (contactWhatsAppHref(person.phone, message) ?? href) : href,
              )
            }
            whatsApp={whatsApp}
          />
        </>
      ) : (
        <>
          {unreachable?.kind === "incomplete" ? (
            <Text variant="cuerpo">{unreachable.line}</Text>
          ) : (
            <View style={styles.noPhone}>
              <Text variant="secundario">Sin teléfono</Text>
              <Text variant="cuerpo">Háblale en el estudio.</Text>
            </View>
          )}
          <OutlinedButton label="Anotar contacto" onPress={onLog} />
        </>
      )}
    </FormSheet>
  );
}

const styles = StyleSheet.create({
  message: {
    backgroundColor: colors.surface,
    borderColor: colors.hairline,
    borderRadius: radii.inset,
    borderWidth: 1,
    paddingHorizontal: 14,
    paddingVertical: spacing.md,
  },
  noPhone: { gap: spacing.xs },
  written: { gap: 6 },
});
