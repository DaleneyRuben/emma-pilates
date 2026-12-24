import {
  getListCurrentClientInvoicesQueryKey,
  useListCurrentClientInvoices,
  type ClientInvoiceDto,
} from "@pilates/api-contracts";
import {
  Chevron,
  colors,
  EmptyState,
  illustrations,
  formatBolivianos,
  Glyph,
  joinedCard,
  QueryFailure,
  Screen,
  ScreenTopBar,
  SectionTitle,
  radii,
  spacing,
  SplitPanels,
  surfaces,
  Text,
  usePullToRefresh,
  useWideScreen,
  FootScrollView,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useCallback, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { useBackLabel } from "../ui/back-label";
import { useClientFetcher } from "../client-fetcher";
import { ProfileRowCard } from "../profile/profile-rows";
import { InvoicePanel } from "./invoice-panel";
import { MyInvoicesLoading } from "./invoices-loading";
import { InvoiceProfileCard } from "./invoice-profile-card";
import { invoiceDate, InvoiceState, invoiceStateLabel } from "./invoice-parts";

type InvoicesNavigation = {
  goBack: () => void;
  navigate: (screen: "InvoiceDetail", params: { paymentId: string }) => void;
};

function InvoiceRow({
  invoice,
  onPress,
  selected = false,
}: {
  invoice: ClientInvoiceDto;
  onPress: () => void;
  selected?: boolean;
}) {
  const date = invoiceDate(invoice.paidAt);
  const amount = formatBolivianos(invoice.amountDueCentavos);
  // Audit CH-11 (17T): the chosen row beside the panel is filled 600, its
  // words, chevron and label white and its disc white.
  const tone = selected ? "onDark" : undefined;
  return (
    <Pressable
      accessibilityLabel={`${invoice.purchaseLabel}, ${date}, ${amount}, ${invoiceStateLabel(invoice)}`}
      accessibilityRole="button"
      accessibilityState={selected ? { selected } : undefined}
      onPress={onPress}
      style={({ pressed }) => [
        styles.row,
        pressed && !selected && styles.pressed,
        selected && styles.selected,
      ]}
    >
      {/* Audit CH-23 (C17): the glyph on a 40 pt 100 disc. */}
      <View style={[styles.disc, selected && styles.discSelected]} testID="invoice-row-disc">
        <View testID="invoice-row-glyph">
          <Glyph color={colors.text} name="document" size={20} strokeWidth={1.7} />
        </View>
      </View>
      <View style={styles.text}>
        <Text tone={tone} variant="titulo-fila">
          {invoice.purchaseLabel}
        </Text>
        <Text tone={tone} variant="secundario">{`${date} · ${amount}`}</Text>
      </View>
      <InvoiceState invoice={invoice} onDark={selected} />
      <Chevron flush={!selected} size={16} strokeWidth={1.5} tone={tone} />
    </Pressable>
  );
}

// FIX-044 (follow-up 248, K2/K3): every invoice she asked for, ready to
// download or still being prepared; a voided sale's invoice stays, marked.
export function MyInvoicesScreen() {
  const navigation = useNavigation<InvoicesNavigation>();
  const fetcher = useClientFetcher();
  const list = useListCurrentClientInvoices({ fetcher, query: { refetchOnMount: "always" } });
  const refreshControl = usePullToRefresh([getListCurrentClientInvoicesQueryKey()]);
  const wide = useWideScreen();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const close = useCallback(() => setSelectedId(null), []);
  const backLabel = useBackLabel();
  const header = (
    <ScreenTopBar
      backLabel={backLabel}
      fullBleed
      onBack={() => navigation.goBack()}
      title="Mis facturas"
    />
  );

  if (list.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <MyInvoicesLoading />
      </Screen>
    );
  }
  if (list.isError || list.data.status !== 200) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure label="No pudimos cargar tus facturas." onRetry={() => void list.refetch()} />
      </Screen>
    );
  }
  const items = list.data.data.items;
  // An invoice a refresh no longer lists is not shown.
  const shownId = items.some((invoice) => invoice.paymentId === selectedId) ? selectedId : null;
  // C17 (follow-up 294 §3): her saved data heads the screen, the list under «Tus facturas».
  const profile = (
    <>
      <InvoiceProfileCard />
      <SectionTitle gap={0}>Tus facturas</SectionTitle>
    </>
  );
  const rows = (
    <>
      {profile}
      <ProfileRowCard>
        {items.map((invoice) => (
          <InvoiceRow
            invoice={invoice}
            key={invoice.paymentId}
            onPress={() =>
              wide
                ? setSelectedId(invoice.paymentId)
                : navigation.navigate("InvoiceDetail", { paymentId: invoice.paymentId })
            }
            selected={wide && invoice.paymentId === shownId}
          />
        ))}
      </ProfileRowCard>
      {/* 344u: the list's closing line is the note's too. */}
      <View
        style={[styles.noteCard, joinedCard(wide ? spacing.mdLg : spacing.smLg)]}
        testID="invoices-note"
      >
        <Text variant="secundario">
          Las facturas salen a nombre del NIT o CI que diste al pagar. Si un dato está mal, avísale
          al estudio.
        </Text>
      </View>
    </>
  );

  return (
    <Screen style={styles.screen}>
      {header}
      {items.length === 0 ? (
        <FootScrollView contentContainerStyle={styles.emptyContent} refreshControl={refreshControl}>
          {profile}
          <EmptyState
            icon="receipt"
            // Boards C17b, 17Tb (audit row 20): the side drawing, not a disc.
            illustration={illustrations.side}
            title="Aún no tienes facturas"
          />
        </FootScrollView>
      ) : wide ? (
        // 17T (the S04 split): the list in the 392 pt panel, the chosen invoice beside it.
        <SplitPanels
          detail={<InvoicePanel onClose={close} paymentId={shownId} />}
          list={
            <FootScrollView
              contentContainerStyle={styles.panelList}
              refreshControl={refreshControl}
            >
              {rows}
            </FootScrollView>
          }
        />
      ) : (
        <FootScrollView contentContainerStyle={styles.content} refreshControl={refreshControl}>
          {rows}
        </FootScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { gap: spacing.smLg, paddingBottom: spacing.xl, paddingTop: spacing.xs },
  emptyContent: {
    flexGrow: 1,
    gap: spacing.smLg,
    paddingBottom: spacing.xl,
    paddingTop: spacing.xs,
  },
  disc: {
    alignItems: "center",
    backgroundColor: colors.secondaryTint,
    borderRadius: 20,
    height: 40,
    justifyContent: "center",
    width: 40,
  },
  discSelected: { backgroundColor: colors.card },
  panelList: { gap: spacing.mdLg, padding: spacing.xl },
  noteCard: { ...surfaces.card, paddingVertical: spacing.md },
  pressed: { backgroundColor: colors.rowHover },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 48,
    paddingVertical: spacing.md,
  },
  screen: { gap: spacing.md },
  selected: {
    backgroundColor: colors.primary,
    borderRadius: radii.chosenRow,
    paddingHorizontal: spacing.lg,
  },
  text: { flex: 1, gap: 2 },
});
