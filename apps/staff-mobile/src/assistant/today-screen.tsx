import {
  getGetTodayCashCloseQueryKey,
  getListSessionAvailabilityQueryKey,
  getListStaffInvoicesQueryKey,
} from "@pilates/api-contracts";
import {
  LoadingState,
  QueryFailure,
  Screen,
  spacing,
  usePullToRefresh,
  useBoliviaDay,
  useRefetchOnFocus,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { Keyboard, StyleSheet, View } from "react-native";

import { useOwnRoleLabel } from "../profile/staff-labels";
import { BranchField } from "../ui/branch-field";
import { cashBranchesQueryKeys, useCashBranches } from "../ui/branch-chips";
import { useRoleDayEyebrow } from "../ui/role-day-eyebrow";
import { RootHeader } from "../ui/root-header";
import { CenteredCard } from "./assistant-layout";
import { useAssistantWorkspace } from "./assistant-workspace";
import {
  ClientSearchField,
  ClientSearchResults,
  NewClientLink,
  useClientSearch,
} from "./client-search-parts";
import { TodayAgenda } from "./today-agenda";
import { TodayPending } from "./today-pending";
import { FootColumnScrollView } from "../ui/foot-column";
import { useIsTablet } from "../ui/use-is-tablet";

const refreshKeys = [
  getListSessionAvailabilityQueryKey(),
  getGetTodayCashCloseQueryKey(),
  getListStaffInvoicesQueryKey(),
];

type TodayNavigation = {
  navigate: {
    (screen: "NewClient" | "Invoices"): void;
    (screen: "ClientOverview", params: { clientId: string }): void;
    (screen: "CashTab"): void;
    (screen: "ClientsTab", params: { screen: "ClientSearch" }): void;
  };
};

/**
 * E7 pick A: the Assistant's «Hoy en <sucursal>», her first tab. The Client
 * search on top (the same one as Clientas), today's next class with who is
 * coming, what is still to do, and the classes later in the day.
 */
export function TodayScreen() {
  const tablet = useIsTablet();
  const navigation = useNavigation<TodayNavigation>();
  const search = useClientSearch();
  const workspace = useAssistantWorkspace();
  const branches = useCashBranches();
  const roleLabel = useOwnRoleLabel();
  // A sale made from any tab leaves an invoice to upload and moves the cash.
  useRefetchOnFocus(refreshKeys);
  const refreshControl = usePullToRefresh([...refreshKeys, ...cashBranchesQueryKeys()]);
  const branch = branches.branch;
  const eyebrow = useRoleDayEyebrow(roleLabel, useBoliviaDay());
  // E-S01a: with several Branches the field under the title names the one picked.
  const title = branch === null || branches.options.length > 1 ? "Hoy" : `Hoy en ${branch.name}`;

  const open = (clientId: string) => {
    if (!workspace.split) {
      navigation.navigate("ClientOverview", { clientId });
      return;
    }
    // On a tablet her file opens in Clientas' detail panel, beside the search.
    Keyboard.dismiss();
    workspace.show({ view: "overview", clientId });
    navigation.navigate("ClientsTab", { screen: "ClientSearch" });
  };
  const newClient = () => navigation.navigate("NewClient");

  let day;
  if (search.searching) {
    day = (
      <ClientSearchResults
        newClientLink={<NewClientLink onPress={newClient} />}
        onNewClient={newClient}
        onOpen={open}
        search={search}
        wrapperReachesFoot
      />
    );
  } else if (branches.isPending) {
    day = <LoadingState label="Cargando el día" />;
  } else if (branches.isError || branch === null) {
    day = <QueryFailure label="No pudimos cargar las sucursales." onRetry={branches.refetch} />;
  } else {
    day = (
      <FootColumnScrollView
        contentContainerStyle={[styles.day, tablet && styles.spaced]}
        refreshControl={refreshControl}
        style={styles.scroll}
      >
        <NewClientLink onPress={newClient} small />
        <TodayAgenda
          branchId={branch.id}
          key={branch.id}
          pending={
            <TodayPending
              branchId={branch.id}
              onCashClose={() => navigation.navigate("CashTab")}
              onInvoices={() => navigation.navigate("Invoices")}
            />
          }
        />
      </FootColumnScrollView>
    );
  }

  return (
    <Screen style={styles.screen}>
      {/* E-S01T, 10A: the header keeps the edges of the centred day. */}
      <View style={styles.header}>
        <RootHeader bell eyebrow={eyebrow} tabletWidth={640} title={title} />
      </View>
      <CenteredCard maxWidth={640} reachesFoot>
        <View style={[styles.top, tablet && styles.spaced]}>
          {branch !== null && branches.options.length > 1 ? (
            <BranchField
              block={{ style: styles.branchCard, testID: "today-branch-card" }}
              onSelect={branches.select}
              options={branches.options}
              selectedId={branch.id}
              selectedName={branch.name}
            />
          ) : null}
          <ClientSearchField search={search} />
        </View>
        {day}
      </CenteredCard>
    </Screen>
  );
}

const styles = StyleSheet.create({
  branchCard: { paddingVertical: spacing.xs },
  header: { marginBottom: spacing.md },
  day: {
    gap: spacing.sm,
    paddingBottom: spacing.xxl,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.xs,
  },
  screen: { paddingHorizontal: spacing.lg },
  // The day reaches the screen's sides so the cards' shadows show.
  scroll: { marginHorizontal: -spacing.lg },
  // The tablet boards keep 12 between the blocks (E-S01T), the phone 8.
  spaced: { gap: spacing.md },
  top: { gap: spacing.sm },
});
