import {
  getListEquipmentIssuesQueryKey,
  listEquipmentIssues,
  type EquipmentIssueDto,
  type EquipmentIssuePageDto,
} from "@pilates/api-contracts";
import {
  BrandToast,
  colors,
  DetailPanel,
  EmptyState,
  FootScrollView,
  illustrations,
  ListDetail,
  LoadingState,
  QueryFailure,
  Screen,
  SegmentedTabs,
  spacing,
  surfaces,
  useListDetail,
  usePullToRefresh,
  useRefetchOnFocus,
  useStickyNotice,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { useCashBranches } from "../ui/branch-chips";
import { BranchField } from "../ui/branch-field";
import { bodyScroll } from "../ui/card-pieces";
import { EquipmentFaultScreen } from "./equipment-fault-screen";
import { FaultRow } from "./fault-row";
import { useIsTablet } from "../ui/use-is-tablet";
import { openFaultsParams, useOpenFaults } from "./use-open-fault-count";

export type EquipmentFaultsParams = { branchId?: string; resolved?: string };

type FaultsNavigation = {
  goBack: () => void;
  navigate: (
    screen: "EquipmentFault",
    params: { issue: EquipmentIssueDto; branchId: string; branchName: string },
  ) => void;
  setParams: (params: { resolved?: string }) => void;
};

type Status = "open" | "resolved";

function useFaultPage(branchId: string | null, status: Status) {
  const fetcher = useStaffFetcher();
  const params = { ...openFaultsParams(branchId ?? ""), status };
  return useQuery({
    queryKey: getListEquipmentIssuesQueryKey(params),
    enabled: branchId !== null,
    queryFn: async ({ signal }) => {
      const response = await listEquipmentIssues(params, { signal }, fetcher);
      if (response.status !== 200) throw new Error("equipment_issues_failed");
      return response.data as EquipmentIssuePageDto;
    },
  });
}

/**
 * Owner, 2026-11-28 (placement A, E-H06, E-H09–E-H11): the open and resolved
 * equipment faults of one Branch, for the Administrator and the Coordinator.
 * «Dar de baja» stays on the web.
 */
export function EquipmentFaultsScreen({
  route,
}: {
  route?: { params?: EquipmentFaultsParams };
} = {}) {
  const navigation = useNavigation<FaultsNavigation>();
  const branches = useCashBranches();
  const [picked, setPicked] = useState<string | null>(route?.params?.branchId ?? null);
  const branch =
    branches.options.find((option) => option.id === picked) ?? branches.options[0] ?? null;
  const [status, setStatus] = useState<Status>("open");
  const open = useFaultPage(branch?.id ?? null, "open");
  const resolved = useFaultPage(branch?.id ?? null, "resolved");
  const keys = [getListEquipmentIssuesQueryKey()];
  useRefetchOnFocus(keys);
  const refreshControl = usePullToRefresh(keys);
  const dismiss = () => navigation.setParams({ resolved: undefined });
  const notice = useStickyNotice(route?.params?.resolved, dismiss);
  const header = <BackBar onBack={() => navigation.goBack()} title="Fallas de equipos" />;
  const page = status === "open" ? open : resolved;
  // Audit E1 (decision 7, H06T): on a tablet the chosen open fault stands beside the list.
  const tablet = useIsTablet();
  const openItems = status === "open" ? (open.data?.items ?? []) : [];
  const panel = useListDetail(openItems.map((issue) => issue.id));
  const split = tablet && panel.chosenId !== null;
  const chosenIssue = openItems.find((issue) => issue.id === panel.chosenId);
  // Item 11: each Branch's open count on its choice.
  const perBranch = useOpenFaults()?.perBranch;
  const branchChoices = branches.options.map((option) => {
    const count = perBranch?.get(option.id) ?? 0;
    return count > 0 ? { ...option, name: `${option.name} · ${count}` } : option;
  });

  if (branches.isPending || (branch !== null && page.isPending)) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando fallas" />
      </Screen>
    );
  }
  if (branches.isError || page.isError || branch === null) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure
          label="No pudimos cargar las fallas."
          onRetry={() => {
            branches.refetch();
            void page.refetch();
          }}
        />
      </Screen>
    );
  }

  const items = page.data?.items ?? [];
  const list = (
    <FootScrollView
      contentContainerStyle={bodyScroll.content}
      refreshControl={refreshControl}
      style={bodyScroll.scroll}
    >
      {branches.options.length > 1 ? (
        <View style={styles.card}>
          <BranchField
            onSelect={setPicked}
            options={branchChoices}
            selectedId={branch.id}
            selectedName={branch.name}
          />
        </View>
      ) : null}
      <SegmentedTabs
        onSelect={setStatus}
        options={[
          { key: "open", label: `Abiertas · ${open.data?.totalItems ?? 0}` },
          { key: "resolved", label: "Resueltas" },
        ]}
        selected={status}
      />
      {items.length === 0 ? (
        status === "open" ? (
          <EmptyState
            icon="check"
            illustration={illustrations.side}
            message={`Todo el equipo de ${branch.name} se puede usar. Si una instructora reporta una falla, te avisamos y aparece aquí.`}
            title="No hay fallas abiertas"
            variant="card"
          />
        ) : null
      ) : (
        <View style={styles.list}>
          {items.map((issue, index) => (
            <View key={issue.id}>
              {index === 0 ? null : <View style={styles.divider} />}
              <FaultRow
                issue={issue}
                onPress={
                  status !== "open"
                    ? undefined
                    : split
                      ? () => panel.choose(issue.id)
                      : () =>
                          navigation.navigate("EquipmentFault", {
                            issue,
                            branchId: branch.id,
                            branchName: branch.name,
                          })
                }
                selected={split && issue.id === panel.chosenId}
              />
            </View>
          ))}
        </View>
      )}
    </FootScrollView>
  );
  const toast = notice === null ? null : <BrandToast onClose={dismiss} title={notice} />;

  if (split && chosenIssue !== undefined) {
    return (
      <Screen style={styles.screen} testID="equipment-faults">
        <ListDetail
          detail={
            <DetailPanel onClose={panel.close}>
              <EquipmentFaultScreen
                key={chosenIssue.id}
                route={{
                  params: { issue: chosenIssue, branchId: branch.id, branchName: branch.name },
                }}
              />
            </DetailPanel>
          }
          list={
            <>
              {header}
              {list}
            </>
          }
        />
        {toast}
      </Screen>
    );
  }
  return (
    <Screen style={styles.screen} testID="equipment-faults">
      {header}
      {list}
      {toast}
    </Screen>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.card, paddingHorizontal: spacing.lg, paddingVertical: spacing.sm },
  divider: { backgroundColor: colors.hairline, height: 1, marginHorizontal: spacing.lg },
  list: { ...surfaces.card, overflow: "hidden" },
  screen: { paddingHorizontal: spacing.lg },
});
