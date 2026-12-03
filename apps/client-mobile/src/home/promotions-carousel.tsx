import type { PromotionDto } from "@pilates/api-contracts";
import {
  Bone,
  colors,
  radii,
  spacing,
  surfaces,
  tabletPageMargin,
  Text,
  useWideScreen,
} from "@pilates/mobile-core";
import { useState } from "react";
import { Image, PixelRatio, ScrollView, StyleSheet, View } from "react-native";

import { useResolvePublicUrl } from "../client-fetcher";
import { choosePromotionImageSource } from "./promotion-image";

type PromotionsCarouselProps = {
  loading: boolean;
  promotions: readonly PromotionDto[];
  // A public image that no longer answers means the Promotion changed after
  // the list was read (ADR-0077); Home reads the list again.
  onImageMissing: () => void;
};

// Redesign C02p (owner decision 5): the one horizontal strip of the app, a
// compact card per promotion with the next one peeking, «Promoción · 1 de 3»
// written on each, no dots and no «Ver más»: a promotion is not tappable.
const stripCardWidth = 306;
const stripGap = spacing.smLg;
const thumbSize = 72;

export function PromotionsCarousel({
  loading,
  promotions,
  onImageMissing,
}: PromotionsCarouselProps) {
  const resolve = useResolvePublicUrl();
  const [missingUrls, setMissingUrls] = useState<ReadonlySet<string>>(new Set());
  const wide = useWideScreen();
  const side = wide ? tabletPageMargin : spacing.lg;
  if (loading) {
    return (
      <View accessibilityLabel="Cargando promociones" style={[styles.card, styles.loading]}>
        <Bone height={thumbSize} radius={radii.cell} width={thumbSize} />
        <View style={[styles.copy, styles.loadingCopy]} testID="promotions-loading-copy">
          <Bone height={12} width="46%" />
          <Bone height={18} width="82%" />
          <Bone height={12} width="60%" />
        </View>
      </View>
    );
  }
  const cards = promotions.flatMap((promotion) => {
    const source = choosePromotionImageSource(promotion.image.sources, thumbSize, PixelRatio.get());
    return source === undefined || missingUrls.has(source.url)
      ? []
      : [{ promotion, uri: resolve(source.url), sourceUrl: source.url }];
  });
  if (cards.length === 0) return null;
  const markMissing = (sourceUrl: string) => {
    setMissingUrls((previous) => new Set(previous).add(sourceUrl));
    onImageMissing();
  };
  return (
    <ScrollView
      contentContainerStyle={[styles.track, { paddingHorizontal: side }]}
      decelerationRate="fast"
      disableIntervalMomentum
      horizontal
      showsHorizontalScrollIndicator={false}
      snapToAlignment="start"
      snapToInterval={stripCardWidth + stripGap}
      style={[styles.scroller, { marginHorizontal: -side }]}
      testID="promotions-carousel"
    >
      {cards.map(({ promotion, uri, sourceUrl }, index) => (
        <View
          accessibilityLabel={`Promoción ${index + 1} de ${cards.length}: ${promotion.headline}. ${promotion.description}`}
          accessible
          key={promotion.id}
          style={styles.card}
          testID="promotion-card"
        >
          <Image
            accessibilityIgnoresInvertColors
            onError={() => markMissing(sourceUrl)}
            resizeMode="cover"
            source={{ uri }}
            style={styles.image}
            testID="promotion-image"
          />
          <View style={styles.copy}>
            <Text variant="etiqueta">{`Promoción · ${index + 1} de ${cards.length}`}</Text>
            <Text numberOfLines={2} variant="titulo-lista">
              {promotion.headline}
            </Text>
            <Text numberOfLines={2} variant="secundario">
              {promotion.description}
            </Text>
          </View>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  card: {
    ...surfaces.card,
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.smLg,
    width: stripCardWidth,
  },
  copy: { flex: 1, gap: spacing.xxs, minWidth: 0 },
  image: {
    backgroundColor: colors.primaryTint,
    borderRadius: radii.cell,
    height: thumbSize,
    width: thumbSize,
  },
  // C02p2: the loading card spans the column, its three bones 9 apart.
  loading: { alignSelf: "stretch", width: undefined },
  loadingCopy: { gap: 9 },
  scroller: { flexGrow: 0 },
  track: { gap: stripGap },
});
