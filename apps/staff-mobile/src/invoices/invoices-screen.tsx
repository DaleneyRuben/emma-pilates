import { useListStaffInvoices, type StaffInvoiceDto, formatMoney } from "@pilates/api-contracts";
import {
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
  useListDetail,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { StyleSheet } from "react-native";

import { bodyScroll, RowCard } from "../ui/card-pieces";
import { readFailed } from "../query-reads";
import { useStaffFetcher } from "../staff-fetcher";
import { unknownFigure } from "../ui/home-tile";
import { BackBar } from "../ui/back-bar";
import { PersonRow } from "../ui/person-row";
import { useIsTablet } from "../ui/use-is-tablet";
import { ReviewColumn } from "../ui/review-column";
import { InvoiceScreen } from "./invoice-screen";

type InvoicesNavigation = {
  goBack: () => void;
  navigate: (screen: "Invoice", params: { paymentId: string }) => void;
};

type Filter = "pending" | "uploaded";

/** The pending count for the «Facturas por subir» entry rows; undefined until it is known. */
export function usePendingInvoices(): { count: number | undefined; failed: boolean } {
  const fetcher = useStaffFetcher();
  const list = useListStaffInvoices(
    { filter: "pending" },
    { fetcher, query: { refetchOnMount: "always" } },
  );
  return {
    count: list.data?.status === 200 ? list.data.data.items.length : undefined,
    failed: readFailed(list),
  };
}

/** The entry rows' figure: how many wait, nothing with none, «—» when the read failed. */
export const waitingFigure = ({ count = 0, failed }: ReturnType<typeof usePendingInvoices>) =>
  failed ? unknownFigure : count > 0 ? String(count) : undefined;

const detailOf = (invoice: StaffInvoiceDto, filter: Filter) =>
  filter === "pending" || invoice.file === null
    ? `NIT ${invoice.invoiceData?.taxId ?? ""} · ${invoice.purchaseLabel}`
    : `NIT ${invoice.invoiceData?.taxId ?? ""} · subida por ${invoice.file.uploadedByName.split(" ")[0]}`;

// FIX-044 (follow-up 248, E4): the confirmed sales whose Client asked an
// invoice, still to upload, and the ones already uploaded.
export function InvoicesScreen() {
  const navigation = useNavigation<InvoicesNavigation>();
  const fetcher = useStaffFetcher();
  const [filter, setFilter] = useState<Filter>("pending");
  const list = useListStaffInvoices({ filter }, { fetcher, query: { refetchOnMount: "always" } });
  const items = list.data?.status === 200 ? list.data.data.items : [];
  const { count: pendingCount } = usePendingInvoices();
  // Audit E1 (decision 7, D16T): on a tablet the chosen invoice stands beside the list.
  const tablet = useIsTablet();
  const panel = useListDetail(
    items.map((invoice) => invoice.paymentId),
    filter,
  );
  const split = tablet && panel.chosenId !== null;

  const tabs = (
    <SegmentedTabs
      accessibilityLabel="Facturas"
      onSelect={setFilter}
      options={[
        {
          key: "pending",
          label: pendingCount === undefined ? "Por subir" : `Por subir · ${pendingCount}`,
        },
        { key: "uploaded", label: "Subidas" },
      ]}
      selected={filter}
    />
  );

  let body;
  if (list.isPending) {
    body = <LoadingState label="Cargando facturas" />;
  } else if (list.isError || list.data.status !== 200) {
    body = (
      <QueryFailure label="No pudimos cargar las facturas." onRetry={() => void list.refetch()} />
    );
  } else if (items.length === 0) {
    // E-D17a / E-D18 (round 2): the title alone.
    body = (
      <EmptyState
        icon="receipt"
        illustration={illustrations.empty}
        title={filter === "pending" ? "No hay facturas por subir" : "Sin facturas"}
      />
    );
  } else {
    // E-D16 (round 2): the list with no intro line under it.
    body = (
      <RowCard>
        {items.map((invoice) => (
          <PersonRow
            accessibilityLabel={`${invoice.clientName}, ${detailOf(invoice, filter)}`}
            amount={formatMoney(invoice.amountDueCentavos)}
            detail={detailOf(invoice, filter)}
            detailLines={3}
            key={invoice.paymentId}
            name={invoice.clientName}
            onPress={() =>
              split
                ? panel.choose(invoice.paymentId)
                : navigation.navigate("Invoice", { paymentId: invoice.paymentId })
            }
            selected={split && invoice.paymentId === panel.chosenId}
          />
        ))}
      </RowCard>
    );
  }

  const header = <BackBar column onBack={() => navigation.goBack()} title="Facturas" />;
  const scroll = (
    <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
      {tabs}
      {body}
    </FootScrollView>
  );
  if (split && panel.chosenId !== null) {
    return (
      <Screen style={styles.screen}>
        <ListDetail
          detail={
            <DetailPanel onClose={panel.close}>
              <InvoiceScreen
                key={panel.chosenId}
                route={{ params: { paymentId: panel.chosenId } }}
              />
            </DetailPanel>
          }
          list={
            <>
              {header}
              {scroll}
            </>
          }
        />
      </Screen>
    );
  }
  return (
    <Screen style={styles.screen}>
      {header}
      <ReviewColumn>{scroll}</ReviewColumn>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screen: { paddingHorizontal: spacing.lg },
});
