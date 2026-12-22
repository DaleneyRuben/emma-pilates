import type { ContactAlertItemDto } from "@pilates/api-contracts";
import { Chevron, NoticeRow, SectionTitle, spacing, Text } from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { RowCard } from "../ui/card-pieces";
import type { ContactLogging } from "./contact-logging";
import { ContactRow, ContactSheet } from "./contact-list-parts";

type ContactsNavigation = {
  navigate: {
    (screen: "ContactList"): void;
    (
      tab: "ClientsTab",
      nested: { screen: "ClientOverview"; params: { clientId: string }; initial: false },
    ): void;
  };
};

/** E-K06: Inicio shows the first three; «Ver todas» opens the rest. */
const shownRows = 3;

/**
 * E-K06 «Para contactar · N» with «Ver todas» and the three most urgent rows
 * (already sorted, OQ-20); each row opens her K02/K03 sheet, as on Para
 * contactar. E-K06a: «Para contactar» over the «Nadie para contactar» aviso.
 * The sheet's K07/K08/K04 overlay is the screen's (`logging`).
 */
export function CoordinatorHomeContacts({
  items,
  logging,
}: {
  items: readonly ContactAlertItemDto[];
  logging: ContactLogging;
}): ReactNode {
  const navigation = useNavigation<ContactsNavigation>();
  const [openId, setOpenId] = useState<string | null>(null);
  const open = items.find((item) => item.clientId === openId) ?? null;

  if (items.length === 0) {
    return (
      <View>
        <SectionTitle>Para contactar</SectionTitle>
        <NoticeRow
          bordered
          icon="check"
          message="Nadie para contactar"
          soft
          strong
          testID="coordinator-home-contacts-clear"
        />
      </View>
    );
  }
  return (
    <View>
      {/* `SectionTitle`, with the board's arrow after the link, its tip on the line's end (344u). */}
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={styles.title} variant="titulo-lista">
          {`Para contactar · ${items.length}`}
        </Text>
        <Pressable
          accessibilityLabel="Ver todas"
          accessibilityRole="button"
          hitSlop={spacing.sm}
          onPress={() => navigation.navigate("ContactList")}
          style={styles.link}
          testID="coordinator-home-contacts"
        >
          <Text tone="link" variant="enlace">
            Ver todas
          </Text>
          <Chevron flush size={16} strokeWidth={1.7} tone="link" />
        </Pressable>
      </View>
      <RowCard>
        {items.slice(0, shownRows).map((item) => (
          <ContactRow item={item} key={item.clientId} onOpen={(row) => setOpenId(row.clientId)} />
        ))}
      </RowCard>
      <ContactSheet
        item={open}
        onClose={() => setOpenId(null)}
        onLog={(target) => {
          setOpenId(null);
          logging.startLog(target);
        }}
        onOpenFile={(item) => {
          setOpenId(null);
          navigation.navigate("ClientsTab", {
            screen: "ClientOverview",
            params: { clientId: item.clientId },
            initial: false,
          });
        }}
        onReach={(target, href) => {
          setOpenId(null);
          logging.reach(target, href);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  link: { alignItems: "center", flexDirection: "row", gap: spacing.xxs, minHeight: 44 },
  title: { flexShrink: 1 },
  titleRow: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
    marginBottom: spacing.md,
    paddingTop: spacing.smd,
  },
});
