import { useListContactAlerts, type ContactAlertItemDto } from "@pilates/api-contracts";
import {
  FootScrollView,
  illustrations,
  LoadingState,
  QueryFailure,
  Screen,
  spacing,
  StateScreen,
  usePullToRefresh,
  useRefetchOnFocus,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { type ReactNode, useState } from "react";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { bodyScroll, RowCard } from "../ui/card-pieces";
import { FilterChips } from "../ui/filter-chips";
import { useIsTablet } from "../ui/use-is-tablet";
import { useContactLogging } from "./contact-logging";
import { sortContactAlerts } from "./contact-list-copy";
import { ContactRow } from "./contact-list-parts";
import { ContactSheet } from "./contact-sheet";
import { FirstClassList } from "./first-class/first-class-list";
import { useFirstClassSheet } from "./first-class/first-class-sheet";
import { useFirstClass } from "./first-class/use-first-class";
import { contactCountQueryKeys } from "./use-contact-count";
import { UnfinishedPurchasesList } from "./unfinished-purchases/unfinished-purchases-list";
import { usePurchaseContact } from "./unfinished-purchases/use-purchase-contact";
import { useUnfinishedPurchases } from "./unfinished-purchases/use-unfinished-purchases";

type ContactView = "first-class" | "follow-up" | "purchases";

type ContactNavigation = {
  goBack: () => void;
  navigate: (
    tab: "ClientsTab",
    nested?: { screen: "ClientOverview"; params: { clientId: string }; initial: false },
  ) => void;
};

/**
 * E-K01 Para contactar, pushed from the Coordinator's or the Administrator's
 * Inicio, with «Seguimiento», «Compras sin terminar» (EQ-lista) and «Primera clase». Seguimiento:
 * one line per Client, the most urgent first (OQ-20). A row opens her sheet
 * (K02/K03); WhatsApp or a call brings back K08, which opens K07 «Anotar
 * contacto» and its K04 «Deshacer». K05 when nobody is left.
 */
export function ContactListScreen() {
  const navigation = useNavigation<ContactNavigation>();
  const fetcher = useStaffFetcher();
  const tablet = useIsTablet();
  const list = useListContactAlerts({ fetcher, query: { refetchOnMount: "always" } });
  const queryKeys = contactCountQueryKeys();
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const logging = useContactLogging();
  const purchases = useUnfinishedPurchases();
  const purchaseContact = usePurchaseContact(purchases.items);
  const firstClass = useFirstClass();
  const firstClassSheet = useFirstClassSheet(firstClass.items, logging);
  const items = list.data?.status === 200 ? sortContactAlerts(list.data.data.items) : [];
  // Inicio has read the lists: it opens on the purchases while there are any,
  // and on the first class when only that list has somebody.
  const [view, setView] = useState<ContactView>(() => {
    if ((purchases.items?.length ?? 0) > 0) return "purchases";
    return items.length === 0 && (firstClass.items?.length ?? 0) > 0 ? "first-class" : "follow-up";
  });
  // The open sheet follows the live list: she leaves it when she leaves the list.
  const [openId, setOpenId] = useState<string | null>(null);
  const open = items.find((item) => item.clientId === openId) ?? null;

  const onOpenFile = (item: ContactAlertItemDto) => {
    setOpenId(null);
    navigation.navigate("ClientsTab", {
      screen: "ClientOverview",
      params: { clientId: item.clientId },
      initial: false,
    });
  };
  const counted = (label: string, count: number | undefined) =>
    count === undefined ? label : `${label} · ${count}`;
  const scroll = (children: ReactNode) => (
    <FootScrollView
      contentContainerStyle={[bodyScroll.content, tablet && styles.tabletList]}
      refreshControl={refreshControl}
      style={bodyScroll.scroll}
    >
      {children}
    </FootScrollView>
  );

  return (
    // E-K01, E-K01T: an inner screen whose board keeps the branch.
    <Screen decoration="rama" style={styles.screen}>
      <BackBar onBack={() => navigation.goBack()} title="Para contactar" />
      <View style={tablet && styles.tablet} testID="contact-list-column">
        <FilterChips
          // STA-040: on a narrow phone the third list shows at the edge.
          edgeToEdge={!tablet}
          label="Qué lista ver"
          onSelect={(id) => setView(id as ContactView)}
          options={[
            {
              id: "follow-up",
              label: counted("Seguimiento", list.data?.status === 200 ? items.length : undefined),
            },
            { id: "purchases", label: counted("Compras sin terminar", purchases.items?.length) },
            { id: "first-class", label: counted("Primera clase", firstClass.items?.length) },
          ]}
          role="tab"
          selected={view}
        />
      </View>
      {view === "purchases" ? (
        purchases.items !== null ? (
          scroll(<UnfinishedPurchasesList items={purchases.items} onOpen={purchaseContact.open} />)
        ) : purchases.query.isPending ? (
          <LoadingState label="Cargando la lista" />
        ) : (
          <QueryFailure
            label="No pudimos cargar las compras sin terminar."
            onRetry={() => void purchases.query.refetch()}
          />
        )
      ) : view === "first-class" ? (
        firstClass.items !== null && firstClass.month !== null ? (
          scroll(
            <FirstClassList
              items={firstClass.items}
              month={firstClass.month}
              onOpen={firstClassSheet.open}
              onSearch={() => navigation.navigate("ClientsTab")}
            />,
          )
        ) : firstClass.query.isPending ? (
          <LoadingState label="Cargando la lista" />
        ) : (
          <QueryFailure
            label="No pudimos cargar la lista."
            onRetry={() => void firstClass.query.refetch()}
          />
        )
      ) : list.isPending ? (
        <LoadingState label="Cargando la lista" />
      ) : list.isError || list.data?.status !== 200 ? (
        <QueryFailure label="No pudimos cargar la lista." onRetry={() => void list.refetch()} />
      ) : items.length === 0 ? (
        <>
          <View style={styles.balance} />
          <StateScreen
            icon="person"
            illustration={illustrations.empty}
            layout="card"
            textAction={{
              label: "Buscar una clienta",
              onPress: () => navigation.navigate("ClientsTab"),
            }}
            title="Nadie para contactar"
          />
          <View style={styles.balance} />
        </>
      ) : (
        scroll(
          <RowCard>
            {items.map((item) => (
              <ContactRow
                item={item}
                key={item.clientId}
                onOpen={(row) => setOpenId(row.clientId)}
              />
            ))}
          </RowCard>,
        )
      )}
      <ContactSheet
        item={open}
        onClose={() => setOpenId(null)}
        onLog={(target) => {
          setOpenId(null);
          logging.startLog(target);
        }}
        onOpenFile={onOpenFile}
        onReach={(target, href) => {
          setOpenId(null);
          logging.reach(target, href);
        }}
      />
      {firstClassSheet.sheet}
      {logging.overlay}
      {purchaseContact.overlay}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Board K05: the empty card sits in the middle of the space under the band.
  balance: { flex: 1 },
  screen: { paddingHorizontal: spacing.lg },
  tablet: { alignSelf: "center", maxWidth: 560, width: "100%" },
  // STA-037: the 560 column is the chips' one, with no side padding of its own.
  tabletList: { alignSelf: "center", maxWidth: 560, paddingHorizontal: 0, width: "100%" },
});
