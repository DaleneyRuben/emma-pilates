import { useListClientContacts } from "@pilates/api-contracts";
import {
  Chevron,
  joinedCard,
  NoticeRow,
  spacing,
  surfaces,
  Text,
  TextButton,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { Pressable, StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { CardLabel } from "../ui/card-pieces";
import { type ContactLogging, type ContactTarget } from "./contact-logging";
import { ContactActions } from "./contact-list-parts";
import { contactEntryLine, contactUnreachable, contactWhatsAppHref } from "./contact-list-copy";

/** E-C14a: «Sin teléfono: háblale en el estudio.» or the incomplete number. */
const unreachableNote = (phone: string | null): string | null => {
  const unreachable = contactUnreachable(phone);
  if (unreachable === null) return null;
  return unreachable.kind === "none" ? "Sin teléfono: háblale en el estudio." : unreachable.line;
};

/**
 * E-C14 / C14a: WhatsApp and the phone button, or the note when her
 * phone cannot be used. `look="outline"` for C10b (no plan, «Registrar pago»
 * solid).
 */
export function ClientContactActions({
  joined = false,
  logging,
  look = "solid",
  target,
}: {
  /** Right under another block between lines (344u). */
  joined?: boolean;
  logging: ContactLogging;
  look?: "outline" | "solid";
  target: ContactTarget;
}) {
  const whatsApp = contactWhatsAppHref(target.phone);
  if (whatsApp === null) {
    return (
      <View style={[styles.card, joined && joinedCard()]} testID="client-overview-unreachable">
        <Text variant="cuerpo">{unreachableNote(target.phone)}</Text>
      </View>
    );
  }
  return (
    <View testID="client-overview-actions">
      <ContactActions
        look={look}
        name={target.name}
        onReach={(href) => logging.reach(target, href)}
        whatsApp={whatsApp}
      />
    </View>
  );
}

/**
 * E-C14 «Contactos»: «Anotar contacto» on the right of the header (always,
 * OQ-19 a), her latest contact as a row that opens the history (C16), or
 * «Todavía no hay contactos anotados.».
 */
export function ClientContactsCard({
  joined = false,
  logging,
  target,
}: {
  /** Right under another block between lines (344u). */
  joined?: boolean;
  logging: ContactLogging;
  target: ContactTarget;
}) {
  const fetcher = useStaffFetcher();
  const navigation = useNavigation<{
    navigate: (screen: "ClientContacts", params: { clientId: string; clientName: string }) => void;
  }>();
  const contacts = useListClientContacts(target.clientId, { fetcher });
  const latest = contacts.data?.status === 200 ? contacts.data.data.items[0] : undefined;
  const failed = contacts.isError || (contacts.data !== undefined && contacts.data.status !== 200);

  return (
    <View style={[styles.card, joined && joinedCard()]} testID="client-contacts-card">
      <View style={styles.cardHeader}>
        {/* Tester BUG6: the title takes what is left, so the link is never cut. */}
        <View style={styles.title} testID="client-contacts-title">
          <CardLabel title>Contactos</CardLabel>
        </View>
        <TextButton
          label="Anotar contacto"
          onPress={() => logging.startLog(target)}
          style={styles.link}
          testID="client-overview-log-contact"
        />
      </View>
      {contacts.isPending ? null : failed ? (
        <View accessibilityRole="alert">
          <NoticeRow bordered danger message="No pudimos cargar los contactos." />
        </View>
      ) : latest === undefined ? (
        <Text variant="cuerpo">Todavía no hay contactos anotados.</Text>
      ) : (
        <Pressable
          accessibilityLabel={contactEntryLine(latest)}
          accessibilityRole="button"
          onPress={() =>
            navigation.navigate("ClientContacts", {
              clientId: target.clientId,
              clientName: target.name,
            })
          }
          style={styles.latest}
          testID="client-contacts-latest"
        >
          <Text style={styles.latestText} variant="cuerpo">
            {contactEntryLine(latest)}
          </Text>
          <Chevron flush tone="quiet" />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, gap: spacing.xs, paddingVertical: spacing.lg },
  cardHeader: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    marginBottom: -spacing.xs,
    marginTop: -spacing.sm,
  },
  latest: { alignItems: "center", flexDirection: "row", gap: spacing.sm, minHeight: 44 },
  latestText: { flex: 1 },
  link: { flexShrink: 0, paddingHorizontal: 0 },
  title: { flex: 1, minWidth: 0 },
});
