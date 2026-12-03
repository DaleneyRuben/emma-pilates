import { Bone, BoneList, LoadingState, spacing } from "@pilates/mobile-core";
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

const styles = StyleSheet.create({
  titleRow: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    marginTop: spacing.smd,
  },
});
