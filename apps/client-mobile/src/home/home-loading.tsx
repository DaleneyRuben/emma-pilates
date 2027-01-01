import {
  Bone,
  BoneButton,
  BoneCard,
  BoneDiscRow,
  BoneMainCard,
  LoadingState,
  radii,
  Screen,
  ScreenHeader,
  spacing,
  TabletColumns,
  useWideScreen,
} from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

/**
 * C02i: Inicio's first load in its own shape: the main card, the button
 * under it, the plan card with its ring, the quick links' title and two tiles.
 */
export function HomeLoading() {
  const wide = useWideScreen();
  const plan = (
    <BoneCard style={styles.plan}>
      <BoneDiscRow
        disc={72}
        gap={spacing.mdLg}
        lines={[
          ["64%", 16],
          ["52%", 12],
          ["44%", 12],
        ]}
        linesGap={spacing.sm}
      />
    </BoneCard>
  );
  return (
    <LoadingState label="Cargando inicio">
      {wide ? (
        // 02T: the next class beside the plan and the button.
        <TabletColumns
          gap={spacing.xl}
          left={<BoneMainCard height={168} />}
          ratio={[1.15, 1]}
          right={
            <>
              {plan}
              <BoneButton />
            </>
          }
          stackGap={spacing.md}
        />
      ) : (
        <>
          <BoneMainCard height={168} />
          <BoneButton />
          {plan}
        </>
      )}
      <Bone height={18} width={150} />
      <View style={styles.tiles}>
        {[0, 1].map((index) => (
          <View key={index} style={styles.tile} testID="home-loading-tile">
            <Bone height={66} radius={radii.card} width="100%" />
          </View>
        ))}
      </View>
    </LoadingState>
  );
}

/** Owner decision 9 (C02i): the title and the shape of Inicio. */
export function LoadingHome() {
  return (
    <Screen>
      <ScreenHeader title="Inicio" />
      <HomeLoading />
    </Screen>
  );
}

const styles = StyleSheet.create({
  plan: { paddingVertical: spacing.mdLg },
  tile: { flex: 1 },
  tiles: { flexDirection: "row", gap: spacing.smLg },
});
