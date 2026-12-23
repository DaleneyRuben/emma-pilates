import {
  getListContactAlertsQueryKey,
  useListContactAlerts,
  type ContactAlertItemDto,
} from "@pilates/api-contracts";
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
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { bodyScroll, RowCard } from "../ui/card-pieces";
import { useIsTablet } from "../ui/use-is-tablet";
import { useContactLogging } from "./contact-logging";
import { sortContactAlerts } from "./contact-list-copy";
import { ContactRow, ContactSheet } from "./contact-list-parts";

type ContactNavigation = {
  goBack: () => void;
  navigate: (
    tab: "ClientsTab",
    nested?: { screen: "ClientOverview"; params: { clientId: string }; initial: false },
  ) => void;
};

/**
 * E-K01 Para contactar, pushed from the Coordinator's Inicio («Ver todas»):
 * one line per Client, the most urgent first (OQ-20). A row opens her sheet
 * (K02/K03); WhatsApp or a call brings back K08, which opens K07 «Anotar
 * contacto» and its K04 «Deshacer». K05 when nobody is left.
 */
export function ContactListScreen() {
  const navigation = useNavigation<ContactNavigation>();
  const fetcher = useStaffFetcher();
  const tablet = useIsTablet();
  const list = useListContactAlerts({ fetcher, query: { refetchOnMount: "always" } });
  const queryKeys = [getListContactAlertsQueryKey()];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const logging = useContactLogging();
  // The open sheet follows the live list: she leaves it when she leaves the list.
  const [openId, setOpenId] = useState<string | null>(null);
  const items = list.data?.status === 200 ? sortContactAlerts(list.data.data.items) : [];
  const open = items.find((item) => item.clientId === openId) ?? null;

  const onOpenFile = (item: ContactAlertItemDto) => {
    setOpenId(null);
    navigation.navigate("ClientsTab", {
      screen: "ClientOverview",
      params: { clientId: item.clientId },
      initial: false,
    });
  };
  const header = <BackBar onBack={() => navigation.goBack()} title="Para contactar" />;

  return (
    // E-K01, E-K01T: an inner screen whose board keeps the branch.
    <Screen decoration="rama" style={styles.screen}>
      {header}
      {list.isPending ? (
        <LoadingState label="Cargando la lista" />
      ) : list.isError || list.data?.status !== 200 ? (
        <QueryFailure label="No pudimos cargar la lista." onRetry={() => void list.refetch()} />
      ) : items.length === 0 ? (
        <>
          <View style={styles.balance} />
          <StateScreen
            icon="person"
            illustration={illustrations.side}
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
        <FootScrollView
          contentContainerStyle={[bodyScroll.content, tablet && styles.tablet]}
          refreshControl={refreshControl}
          style={bodyScroll.scroll}
        >
          <RowCard label={items.length === 1 ? "1 clienta" : `${items.length} clientas`}>
            {items.map((item) => (
              <ContactRow
                item={item}
                key={item.clientId}
                onOpen={(row) => setOpenId(row.clientId)}
              />
            ))}
          </RowCard>
        </FootScrollView>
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
      {logging.overlay}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Board K05: the empty card sits in the middle of the space under the band.
  balance: { flex: 1 },
  screen: { paddingHorizontal: spacing.lg },
  tablet: { alignSelf: "center", maxWidth: 560, width: "100%" },
});
