import {
  Bone,
  BoneFacts,
  BoneList,
  BoneMainCard,
  BoneTitle,
  LoadingState,
  spacing,
  TabletColumn,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

/** C03a: the day's title and its count over the list of classes. */
export function BrowseLoading() {
  return (
    <LoadingState label="Cargando clases">
      <View style={styles.titleRow} testID="browse-loading-title">
        <Bone height={20} width={190} />
        <Bone height={16} width={60} />
      </View>
      <BoneList />
    </LoadingState>
  );
}

/** C04a: the class's main card over its four facts, words alone. */
export function SessionDetailLoading() {
  return (
    <TabletColumn width={520}>
      <LoadingState label="Cargando clase">
        <BoneMainCard height={176} />
        <BoneFacts rows={4} />
      </LoadingState>
    </TabletColumn>
  );
}

/** C05a: «Próximas» — the next class's card, the list's title and two rows. */
export function BookingsLoading() {
  return (
    <LoadingState label="Cargando reservas">
      <BoneMainCard height={212} />
      <BoneTitle width={96} />
      <BoneList rows={2} />
    </LoadingState>
  );
}

/** C05d2: «Historial» — the summary card, then two months of two rows. */
export function HistoryLoading() {
  return (
    <LoadingState label="Cargando historial">
      <BoneMainCard height={92} />
      <BoneTitle width={150} />
      <BoneList rows={2} />
      <BoneTitle width={130} />
      <BoneList rows={2} />
    </LoadingState>
  );
}

/** 05T: «Historial» beside «Próximas» — her last three classes and the way to the rest. */
export function RecentHistoryLoading() {
  return (
    <LoadingState label="Cargando historial">
      <BoneList rows={3} />
      <Bone height={16} width={170} />
    </LoadingState>
  );
}

/** C06c: the other classes' title over three rows. */
export function RescheduleLoading() {
  return (
    <LoadingState label="Cargando alternativas">
      <BoneTitle width={170} />
      <BoneList rows={3} />
    </LoadingState>
  );
}

const styles = StyleSheet.create({
  titleRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.smd,
  },
});
