import {
  Bone,
  BoneButton,
  BoneCard,
  BoneDiscRow,
  BoneList,
  BoneTitle,
  LoadingState,
  spacing,
  SplitPanels,
  tabletPageMargin,
  useWideScreen,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

/** C17a: the billing data, the list's title and three rows; on a tablet (17T), in the list's panel. */
export function MyInvoicesLoading() {
  const wide = useWideScreen();
  const list = <InvoiceListBones />;
  return wide ? (
    <SplitPanels
      detail={null}
      list={
        <View style={styles.panel} testID="invoices-loading-panel">
          {list}
        </View>
      }
    />
  ) : (
    list
  );
}

function InvoiceListBones() {
  return (
    <LoadingState label="Cargando facturas">
      <BoneCard style={styles.data}>
        <BoneDiscRow
          disc={36}
          lines={[
            ["52%", 14],
            ["64%", 12],
          ]}
        />
      </BoneCard>
      <BoneTitle width={120} />
      <BoneList rows={3} />
    </LoadingState>
  );
}

/** C17c2: the page's preview, three facts and the button. */
export function InvoiceLoading() {
  return (
    <LoadingState label="Cargando la factura">
      <BoneCard style={styles.preview}>
        <Bone height={198} testID="invoice-loading-page" width={140} />
      </BoneCard>
      <BoneCard style={styles.facts}>
        {[0, 1, 2].map((index) => (
          <Bone height={16} key={index} testID="invoice-loading-fact" width="100%" />
        ))}
      </BoneCard>
      <BoneButton />
    </LoadingState>
  );
}

const styles = StyleSheet.create({
  data: { paddingVertical: spacing.mdLg },
  facts: { gap: spacing.xlSm, paddingVertical: spacing.lg },
  panel: { padding: spacing.xl, paddingLeft: tabletPageMargin },
  preview: { alignItems: "center", paddingVertical: spacing.md },
});
