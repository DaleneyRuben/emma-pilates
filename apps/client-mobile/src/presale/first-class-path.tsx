import { getGetStudioRulesQueryKey } from "@pilates/api-contracts";
import {
  FootScrollView,
  illustrations,
  Screen,
  ScreenHeader,
  spacing,
  TabletColumn,
  Text,
  useRefetchOnFocus,
  useWideScreen,
} from "@pilates/mobile-core";
import { Image, StyleSheet, useWindowDimensions, View } from "react-native";

import { LastLayer, LayerGround, layerStyle } from "../plans/layer";
import { threeTones } from "../plans/layer-tones";
import { PresaleAsk } from "./coming-soon";
import { usePresaleRequest } from "./presale-request";

const steps = [
  {
    detail: "Te avisamos en la app.",
    drawing: illustrations.giftBox,
    title: "Empieza la preventa",
  },
  {
    detail: "El que va con tu semana.",
    drawing: illustrations.reformer,
    title: "Eliges tu plan",
  },
  {
    detail: "El día y la hora que quieras.",
    drawing: illustrations.giftedMat,
    title: "Reservas aquí",
  },
] as const;

/** The type size from which a step gives its drawing's room to the words. */
const largeTypeScale = 1.2;

/**
 * Reservar while the studio has no opening date (owner, 2026-12-26, «Tu
 * camino», C03s and 03Ts): the three steps to her first class, none of them to
 * tap, and «Avísame» as Elige tu plan has it. No Branch, days nor classes.
 */
export function FirstClassPath() {
  const { ask, asked, busy, sheets } = usePresaleRequest();
  const wide = useWideScreen();
  const { fontScale, width } = useWindowDimensions();
  // The tab stays mounted: the date may be set while she is elsewhere.
  useRefetchOnFocus([getGetStudioRulesQueryKey()]);
  // The same path on a tablet, in its column: a phone's layers.
  const layout = { margin: width < 360 ? 16 : 24, tablet: false };
  return (
    <Screen>
      <ScreenHeader tabletWidth={520} testID="browse-header" title="Reservar" />
      <FootScrollView style={styles.toEdges} testID="first-class-path">
        <TabletColumn width={520}>
          <Text
            accessibilityRole="header"
            // In a tablet's column it starts where the title and the layers do (R01).
            style={[styles.title, wide && styles.titleInColumn]}
            variant="titulo-seccion"
          >
            Tu camino a la primera clase
          </Text>
          <View>
            {steps.map(({ detail, drawing, title }, place) => {
              const tone = threeTones[place]!;
              return (
                <View
                  accessibilityLabel={`${place + 1}. ${title}. ${detail}`}
                  accessible
                  key={title}
                  style={[layerStyle(layout, tone), styles.step, place === 0 && styles.first]}
                  testID="first-class-step"
                >
                  <LayerGround layout={layout} tone={tone} />
                  <Text
                    style={styles.number}
                    tone={tone === "rose" ? "ink" : "link"}
                    variant="titulo-pagina"
                  >
                    {place + 1}
                  </Text>
                  <View style={styles.words}>
                    <Text variant="valor">{title}</Text>
                    <Text variant="compacto">{detail}</Text>
                  </View>
                  {fontScale > largeTypeScale ? null : (
                    <Image source={drawing} style={styles.drawing} testID="first-class-drawing" />
                  )}
                </View>
              );
            })}
            <LastLayer layout={layout}>
              <PresaleAsk asked={asked} busy={busy} onAsk={ask} />
            </LastLayer>
          </View>
        </TabletColumn>
      </FootScrollView>
      {sheets}
    </Screen>
  );
}

const styles = StyleSheet.create({
  drawing: { height: 76, resizeMode: "contain", width: 92 },
  first: { marginTop: 0 },
  number: { minWidth: 30 },
  step: {
    alignItems: "center",
    flexDirection: "row",
    gap: 14,
    minHeight: 132,
    paddingBottom: 44,
    paddingTop: 20,
  },
  title: { marginBottom: spacing.lg, marginTop: spacing.lg, paddingHorizontal: spacing.lg },
  titleInColumn: { paddingHorizontal: 0 },
  toEdges: { marginHorizontal: -spacing.lg },
  words: { flex: 1, gap: 3 },
});
