import type {
  ContactAlertItemDto,
  FirstClassItemDto,
  UnfinishedPurchaseDto,
} from "@pilates/api-contracts";
import { NoticeRow, SectionTitle } from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useState, type ReactNode } from "react";
import { View } from "react-native";

import { RowCard } from "../ui/card-pieces";
import type { ContactLogging } from "./contact-logging";
import { ContactRow } from "./contact-list-parts";
import { ContactSheet } from "./contact-sheet";
import { FirstClassRow } from "./first-class/first-class-list";
import { homeOrder } from "./unfinished-purchases/purchase-copy";
import { PurchaseRow } from "./unfinished-purchases/purchase-row";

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
 * contactar. EQ-inicio-coord: the purchases that only lack the receipt lead,
 * and the count adds every list, «Primera clase» too. E-K06a: «Para contactar» over the «Nadie para contactar» aviso.
 * The sheet's K07/K08/K04 overlay is the screen's (`logging`).
 */
export function CoordinatorHomeContacts({
  firstClass,
  items,
  logging,
  onOpenFirstClass,
  onOpenPurchase,
  purchases,
}: {
  firstClass: readonly FirstClassItemDto[];
  items: readonly ContactAlertItemDto[];
  logging: ContactLogging;
  onOpenFirstClass: (person: FirstClassItemDto) => void;
  onOpenPurchase: (purchase: UnfinishedPurchaseDto) => void;
  purchases: readonly UnfinishedPurchaseDto[];
}): ReactNode {
  const navigation = useNavigation<ContactsNavigation>();
  const [openId, setOpenId] = useState<string | null>(null);
  const open = items.find((item) => item.clientId === openId) ?? null;

  const waiting = homeOrder(purchases, items, firstClass);

  if (waiting.length === 0) {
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
      <SectionTitle
        action={{
          arrow: true,
          label: "Ver todas",
          onPress: () => navigation.navigate("ContactList"),
          testID: "coordinator-home-contacts",
        }}
      >
        {`Para contactar · ${waiting.length}`}
      </SectionTitle>
      <RowCard>
        {waiting
          .slice(0, shownRows)
          .map((row) =>
            row.kind === "purchase" ? (
              <PurchaseRow
                atHome
                key={row.purchase.purchaseIntentId}
                onOpen={onOpenPurchase}
                purchase={row.purchase}
              />
            ) : row.kind === "first-class" ? (
              <FirstClassRow
                key={row.person.clientId}
                onOpen={onOpenFirstClass}
                person={row.person}
              />
            ) : (
              <ContactRow
                item={row.alert}
                key={row.alert.clientId}
                onOpen={(item) => setOpenId(item.clientId)}
              />
            ),
          )}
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
