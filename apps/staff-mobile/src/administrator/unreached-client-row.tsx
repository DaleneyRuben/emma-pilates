import type { UnreachedClientDto } from "@pilates/api-contracts";
import { ClientFace, colors, Glyph, spacing, Text } from "@pilates/mobile-core";
import { Linking, Pressable, StyleSheet } from "react-native";

import { contactPhoneLabel, contactWhatsAppHref } from "../coordinator/contact-list-copy";
import { useStaffFetcher } from "../staff-fetcher";
import { PersonRow } from "../ui/person-row";
import { cancelledClassMessage } from "./unreached-clients-copy";

/**
 * Boards E7: a Client whose phone gets no notice of the cancelled class, with
 * «WhatsApp» and its message written. A phone that cannot be written to is
 * named instead («Celular incompleto», «Sin teléfono»), without a button.
 */
export function UnreachedClientRow({
  client,
  startsAt,
}: {
  client: UnreachedClientDto;
  startsAt: string;
}) {
  const fetcher = useStaffFetcher();
  const { name, phone, photo } = client;
  const chat = contactWhatsAppHref(phone);
  return (
    <PersonRow
      // The board writes the number alone, without the lists' flag.
      detail={chat === null || phone === null ? contactPhoneLabel(phone) : phone.trim()}
      face={<ClientFace fetcher={fetcher} name={name} photo={photo} size={40} />}
      name={name}
      testID={`unreached-client-${client.clientId}`}
      trailing={
        chat === null ? undefined : (
          <Pressable
            accessibilityLabel={`WhatsApp a ${name}`}
            accessibilityRole="button"
            onPress={() => {
              const text = encodeURIComponent(cancelledClassMessage(client, startsAt));
              void Linking.openURL(`${chat}?text=${text}`);
            }}
            style={({ pressed }) => [styles.write, pressed && styles.pressed]}
          >
            <Glyph color={colors.text} name="whatsapp" size={18} strokeWidth={1.7} />
            <Text variant="boton-chico">WhatsApp</Text>
          </Pressable>
        )
      }
    />
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.7 },
  write: {
    alignItems: "center",
    borderColor: colors.borderStrong,
    borderRadius: 22,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.sm,
    minHeight: 44,
    paddingHorizontal: 14,
  },
});
