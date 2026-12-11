import {
  type ClientContactDto,
  getGetAssistantClientOverviewQueryKey,
  useListClientContacts,
} from "@pilates/api-contracts";
import { Chevron, NoticeRow, spacing, surfaces, Text, TextButton } from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { Pressable, StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { CardLabel } from "../ui/card-pieces";
import { type ContactLogging, type ContactTarget, useContactLogging } from "./contact-logging";
import { ContactActions } from "./contact-list-parts";
import { contactEntryLine, contactUnreachable, contactWhatsAppHref } from "./contact-list-copy";

export { callHref } from "./contact-list-copy";

/** E-C14a: «Sin teléfono: háblale en el estudio.» or the incomplete number. */
export const unreachableNote = (phone: string | null): string | null => {
  const unreachable = contactUnreachable(phone);
  if (unreachable === null) return null;
  return unreachable.kind === "none" ? "Sin teléfono: háblale en el estudio." : unreachable.line;
};

/** Her name from the ficha already on screen, when the caller does not pass it. */
function useOverviewName(clientId: string, given: string | undefined): string {
  const queryClient = useQueryClient();
  if (given !== undefined) return given;
  const cached = queryClient.getQueryData<{
    status: number;
    data?: { client?: { name?: string } };
  }>(getGetAssistantClientOverviewQueryKey(clientId));
  return cached?.data?.client?.name ?? "";
}

/**
 * E-C14 / C14a: WhatsApp and the phone button, or the note card when her
 * phone cannot be used. `look="outline"` for C10b (no plan, «Registrar pago»
 * solid).
 */
export function ClientContactActions({
  logging,
  look = "solid",
  target,
}: {
  logging: ContactLogging;
  look?: "outline" | "solid";
  target: ContactTarget;
}) {
  const whatsApp = contactWhatsAppHref(target.phone);
  if (whatsApp === null) {
    // Small text never sits on the 100 screen: the note rides a white card.
    return (
      <View style={styles.card} testID="client-overview-unreachable">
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
  logging,
  target,
}: {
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
    <View style={styles.card} testID="client-contacts-card">
      <View style={styles.cardHeader}>
        {/* Tester BUG6: the title takes what is left, so the link is never cut. */}
        <View style={styles.title} testID="client-contacts-title">
          <CardLabel>Contactos</CardLabel>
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
          <Chevron tone="quiet" />
        </Pressable>
      )}
    </View>
  );
}

/**
 * The Coordinator's contact block on the ficha (E-C14): the actions, then
 * «Contactos». A screen that owns its notices passes its own `logging` and
 * renders `logging.overlay` as the last child of its `Screen`; without one the
 * panel keeps its own and draws the sheet and notices inline.
 */
export function ClientContactPanel({
  clientId,
  logging: given,
  look,
  name,
  phone,
}: {
  clientId: string;
  /** Kept for the ficha's call; the card reads `listClientContacts` instead. */
  contact?: ClientContactDto;
  logging?: ContactLogging;
  look?: "outline" | "solid";
  name?: string;
  phone: string | null;
}) {
  const own = useContactLogging();
  const logging = given ?? own;
  const target = { clientId, name: useOverviewName(clientId, name), phone };
  return (
    <>
      <ClientContactActions logging={logging} look={look} target={target} />
      <ClientContactsCard logging={logging} target={target} />
      {given === undefined ? own.overlay : null}
    </>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, gap: spacing.xs, padding: spacing.lg },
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
