import { useGetCurrentStaffMemberProfile } from "@pilates/api-contracts";
import { colors, OutlinedButton, radii, spacing, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { contactUnreachable, contactWhatsAppHref } from "./contact-list-copy";
import { ContactActions } from "./contact-list-parts";

/** Who signs the messages: the signed-in person's name, once it is read. */
export function useSenderName(): string | null {
  const profile = useGetCurrentStaffMemberProfile({ fetcher: useStaffFetcher() });
  return profile.data?.status === 200 ? profile.data.data.name : null;
}

/**
 * How to reach somebody from a Para contactar sheet: the message as WhatsApp
 * will open with it, WhatsApp and the phone, or why there is none with
 * «Anotar contacto» (OQ-19 a). Without a message WhatsApp opens empty.
 */
export function ContactReach({
  message,
  name,
  onLog,
  onReach,
  phone,
}: {
  message: string | null;
  name: string;
  onLog: () => void;
  onReach: (href: string) => void;
  phone: string | null;
}) {
  const chat = contactWhatsAppHref(phone);
  if (chat === null) {
    const unreachable = contactUnreachable(phone);
    return (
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
    );
  }
  const written = message === null ? chat : (contactWhatsAppHref(phone, message) ?? chat);
  return (
    <>
      {message === null ? null : (
        <View style={styles.written}>
          <Text variant="compacto-600">El mensaje ya va escrito</Text>
          <View style={styles.message}>
            <Text variant="cuerpo">{message}</Text>
          </View>
        </View>
      )}
      <ContactActions
        name={name}
        onReach={(href) => onReach(href === chat ? written : href)}
        whatsApp={chat}
      />
    </>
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
