import { getListEquipmentIssuesQueryKey, type EquipmentIssueDto } from "@pilates/api-contracts";
import {
  BrandToast,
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
  RowLines,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { BackBar } from "../ui/back-bar";
import { cashBranchesQueryKeys, useCashBranches } from "../ui/branch-chips";
import { BranchField } from "../ui/branch-field";
import { bodyScroll } from "../ui/card-pieces";
import { EquipmentFaultScreen } from "./equipment-fault-screen";
import { FaultRow } from "./fault-row";
import { useIsTablet } from "../ui/use-is-tablet";
import { ReviewColumn } from "../ui/review-column";
import { useFaultPage, useOpenFaults } from "./use-open-fault-count";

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
  const refreshControl = usePullToRefresh([...keys, ...cashBranchesQueryKeys()]);
  const dismiss = () => navigation.setParams({ resolved: undefined });
  const notice = useStickyNotice(route?.params?.resolved, dismiss);
  const page = status === "open" ? open : resolved;
  // Audit E1 (decision 7, H06T): on a tablet the chosen open fault stands beside the list.
  const tablet = useIsTablet();
  const openItems = status === "open" ? (open.data?.items ?? []) : [];
  const panel = useListDetail(openItems.map((issue) => issue.id));
  const chosenIssue = openItems.find((issue) => issue.id === panel.chosenId);
  // «Resueltas» has none of them, so it keeps its one column (E-H10).
  const split = tablet && chosenIssue !== undefined;
  const header = (
    <BackBar column={!split} onBack={() => navigation.goBack()} title="Fallas de equipos" />
  );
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
        <BranchField
          onSelect={setPicked}
          options={branchChoices}
          selectedId={branch.id}
          selectedName={branch.name}
        />
      ) : null}
      <SegmentedTabs
        onSelect={setStatus}
        options={[
          {
            key: "open",
            label: open.data === undefined ? "Abiertas" : `Abiertas · ${open.data.totalItems}`,
          },
          { key: "resolved", label: "Resueltas" },
        ]}
        selected={status}
      />
      {items.length === 0 ? (
        <EmptyState
          icon="check"
          illustration={illustrations.empty}
          title={status === "open" ? "No hay fallas abiertas" : "Sin fallas resueltas"}
          variant="card"
        />
      ) : (
        <View style={styles.list} testID="equipment-faults-list">
          <RowLines>
            {items.map((issue) => (
              <FaultRow
                key={issue.id}
                issue={issue}
                onPress={
                  status !== "open"
                    ? undefined
                    : // Also where the chosen one is gone, as after another Branch.
                      tablet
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
            ))}
          </RowLines>
        </View>
      )}
    </FootScrollView>
  );
  const toast = notice === null ? null : <BrandToast onClose={dismiss} title={notice} />;

  if (split) {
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
      <ReviewColumn>{list}</ReviewColumn>
      {toast}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { ...surfaces.card, overflow: "hidden" },
  screen: { paddingHorizontal: spacing.lg },
});
