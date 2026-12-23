import { useListContactAlerts } from "@pilates/api-contracts";
import {
  FootScrollView,
  LoadingState,
  QueryFailure,
  Screen,
  spacing,
  usePullToRefresh,
  useRefetchOnFocus,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { StyleSheet, View } from "react-native";

import { faultsParams } from "../equipment-faults/equipment-faults-row";
import type { EquipmentFaultsParams } from "../equipment-faults/equipment-faults-screen";
import { useOwnRoleLabel } from "../profile/staff-labels";
import { useStaffFetcher } from "../staff-fetcher";
import { bodyScroll } from "../ui/card-pieces";
import { HomeTile } from "../ui/home-tile";
import { RootHeader } from "../ui/root-header";
import { useIsTablet } from "../ui/use-is-tablet";
import { sortContactAlerts } from "./contact-list-copy";
import { useContactLogging } from "./contact-logging";
import { CoordinatorHomeContacts } from "./coordinator-home-contacts";
import { useFirstClassSheet } from "./first-class/first-class-sheet";
import { useFirstClass } from "./first-class/use-first-class";
import { usePurchaseContact } from "./unfinished-purchases/use-purchase-contact";
import { useUnfinishedPurchases } from "./unfinished-purchases/use-unfinished-purchases";
import { coordinatorHomeQueryKeys, useCoordinatorHomeCounts } from "./use-coordinator-home";

type HomeNavigation = {
  navigate: {
    (screen: "EquipmentFaults", params: EquipmentFaultsParams): void;
    (screen: "DaysOffRequest", params: { dayOffId: string }): void;
    (screen: "Freezes" | "Invoices" | "ScheduleTab"): void;
  };
};

// E-K06a: a tile with nothing waiting carries no tag.
const tagWhen = (count: number, tag: string) => (count > 0 ? tag : undefined);

/**
 * E-K06/K06a (K06T/K06aT on a tablet, in a centred 560 column): the
 * Coordinator's Inicio. «Para contactar» leads with its three most urgent
 * rows, unfinished purchases included; tiles count the freezes and days off to approve, the open faults and
 * today's classes; «Facturas por subir» spans the last row. The only
 * money is the price of an unfinished purchase, in its sheet (owner, 2026-12-23).
 */
export function CoordinatorHomeScreen() {
  const navigation = useNavigation<HomeNavigation>();
  const fetcher = useStaffFetcher();
  const roleLabel = useOwnRoleLabel();
  const tablet = useIsTablet();
  const alerts = useListContactAlerts({ fetcher, query: { refetchOnMount: "always" } });
  const purchases = useUnfinishedPurchases();
  const purchaseContact = usePurchaseContact(purchases.items);
  const counts = useCoordinatorHomeCounts();
  const logging = useContactLogging();
  const firstClass = useFirstClass();
  const firstClassSheet = useFirstClassSheet(firstClass.items, logging);
  const queryKeys = coordinatorHomeQueryKeys();
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const header = <RootHeader bell eyebrow={roleLabel} title="Inicio" />;

  if (alerts.isPending || purchases.query.isPending || firstClass.query.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando lo de hoy" />
      </Screen>
    );
  }
  const items = alerts.data?.status === 200 ? sortContactAlerts(alerts.data.data.items) : null;
  const { daysOff, faults, firstDayOffId, freezes } = counts;

  return (
    <Screen style={styles.screen}>
      {header}
      <FootScrollView
        contentContainerStyle={bodyScroll.content}
        refreshControl={refreshControl}
        style={bodyScroll.scroll}
      >
        <View style={[styles.column, tablet && styles.tablet]} testID="coordinator-home-column">
          {items === null ? (
            <QueryFailure
              label="No pudimos cargar la lista."
              onRetry={() => void alerts.refetch()}
            />
          ) : (
            <CoordinatorHomeContacts
              firstClass={firstClass.items ?? []}
              items={items}
              logging={logging}
              onOpenFirstClass={firstClassSheet.open}
              onOpenPurchase={purchaseContact.open}
              purchases={purchases.items ?? []}
            />
          )}
          <View style={styles.grid}>
            <HomeTile
              figure={String(freezes)}
              icon="circlePause"
              label="Pausas"
              onPress={() => navigation.navigate("Freezes")}
              pill={tagWhen(freezes, "Por aprobar")}
              testID="coordinator-home-freezes"
            />
            <HomeTile
              figure={String(daysOff)}
              icon="calendarX"
              label="Días libres"
              // There is no list of requests (no board): the first pending one opens.
              onPress={() => {
                if (firstDayOffId !== null) {
                  navigation.navigate("DaysOffRequest", { dayOffId: firstDayOffId });
                }
              }}
              pill={tagWhen(daysOff, "Por aprobar")}
              testID="coordinator-home-days-off"
            />
          </View>
          <View style={styles.grid}>
            <HomeTile
              figure={String(faults)}
              icon="tool"
              label="Fallas de equipos"
              onPress={() =>
                navigation.navigate("EquipmentFaults", faultsParams(counts.busiestFaultBranchId))
              }
              pill={tagWhen(faults, "Abiertas")}
              testID="coordinator-home-faults"
            />
            <HomeTile
              figure={String(counts.classes)}
              icon="clock"
              label="Clases de hoy"
              onPress={() => navigation.navigate("ScheduleTab")}
              pill={counts.branchName ?? undefined}
              testID="coordinator-home-classes"
            />
          </View>
          <View style={styles.grid}>
            <HomeTile
              figure={String(counts.invoices)}
              icon="document"
              label="Facturas por subir"
              onPress={() => navigation.navigate("Invoices")}
              testID="coordinator-home-invoices"
            />
          </View>
        </View>
      </FootScrollView>
      {firstClassSheet.sheet}
      {logging.overlay}
      {purchaseContact.overlay}
    </Screen>
  );
}

const styles = StyleSheet.create({
  column: { gap: spacing.smLg },
  grid: { flexDirection: "row", gap: spacing.smLg },
  screen: { paddingHorizontal: spacing.lg },
  tablet: { alignSelf: "center", maxWidth: 560, width: "100%" },
});
