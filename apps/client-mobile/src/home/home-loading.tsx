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
import { StyleSheet, useWindowDimensions, View } from "react-native";

import { todayLabel } from "./home-header";
import { narrowTabletWidth } from "./home-width";

/**
 * C02i: Inicio's first load in its own shape: the main card, the button
 * under it, the plan card with its ring, the quick links' title and two tiles.
 */
export function HomeLoading() {
  const wide = useWideScreen();
  // CLI-004: as on Inicio, only the wider tablet sets its list beside the shortcuts.
  const paired = useWindowDimensions().width >= narrowTabletWidth && wide;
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
      {wide && !paired ? (
        // 02T Android: only the next class and the plan pair up, the button under both.
        <>
          <TabletColumns
            left={<BoneMainCard height={168} />}
            right={plan}
            testID="home-loading-pair"
          />
          <BoneButton />
        </>
      ) : wide ? (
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
      {paired ? (
        <TabletColumns
          gap={spacing.xl}
          left={
            <View style={styles.section} testID="home-loading-upcoming">
              <Bone height={18} width={90} />
              <BoneDiscRow
                disc={48}
                gap={spacing.smLg}
                lines={[
                  ["44%", 16],
                  ["32%", 12],
                  ["40%", 12],
                ]}
                style={styles.upcoming}
              />
            </View>
          }
          ratio={[1.15, 1]}
          right={<ShortcutBones stacked />}
          testID="home-loading-foot"
        />
      ) : (
        <ShortcutBones />
      )}
    </LoadingState>
  );
}

function ShortcutBones({ stacked = false }: { stacked?: boolean }) {
  return (
    <View style={styles.section}>
      <Bone height={18} width={150} />
      <View style={stacked ? styles.stacked : styles.tiles} testID="home-loading-tiles">
        {[0, 1].map((index) => (
          <View key={index} style={!stacked && styles.tile} testID="home-loading-tile">
            <Bone height={66} radius={radii.card} width="100%" />
          </View>
        ))}
      </View>
    </View>
  );
}

/** Owner decision 9 (C02i): the title and the shape of Inicio. */
export function LoadingHome() {
  const wide = useWideScreen();
  return (
    <Screen>
      {/* CLI-004: on a tablet the title waits under today's date, where Inicio's stands. */}
      <ScreenHeader
        eyebrow={wide ? todayLabel(new Date()) : undefined}
        eyebrowPlain
        title="Inicio"
      />
      <HomeLoading />
    </Screen>
  );
}

const styles = StyleSheet.create({
  plan: { paddingVertical: spacing.mdLg },
  section: { gap: spacing.md },
  stacked: { gap: spacing.smLg },
  tile: { flex: 1 },
  tiles: { flexDirection: "row", gap: spacing.smLg },
  upcoming: { paddingVertical: spacing.md },
});
