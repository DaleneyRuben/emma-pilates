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
import { useContext, useEffect, useRef, useState } from "react";
import {
  Image,
  type LayoutChangeEvent,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  PixelRatio,
  Pressable,
  ScrollView,
  StyleSheet,
  useWindowDimensions,
  View,
} from "react-native";

import { useResolvePublicUrl } from "../client-fetcher";
import { HomeStageContext } from "./home-stage";
import { choosePromotionImageSource } from "./promotion-image";
import { PromotionExpandBadge } from "./promotion-expand-badge";
import { PromotionViewer } from "./promotion-viewer";

type PromotionsCarouselProps = {
  loading: boolean;
  promotions: readonly PromotionDto[];
  // A public image that no longer answers means the Promotion changed after
  // the list was read (ADR-0077); Home reads the list again.
  onImageMissing: () => void;
};

// Follow-up 319 (C02p): the one horizontal strip of the app, one compact card
// across the column at a time, «Promoción · 1 de 3» on each and dots under it.
// A tap opens the image full screen (C02v); no «Ver más».
const thumbSize = 72;

export function PromotionsCarousel({
  loading,
  promotions,
  onImageMissing,
}: PromotionsCarouselProps) {
  const resolve = useResolvePublicUrl();
  const [missingUrls, setMissingUrls] = useState<ReadonlySet<string>>(new Set());
  const [current, setCurrent] = useState(0);
  const [opened, setOpened] = useState<number | null>(null);
  // Beside Inicio's drawing the strip stays in its column, clear of the figure.
  const contained = useContext(HomeStageContext)?.layout.side !== undefined;
  const wide = useWideScreen();
  const side = wide ? tabletPageMargin : spacing.lg;
  const window = useWindowDimensions();
  // Large type needs more lines for the same words.
  const lines = window.fontScale > 1.15 ? 4 : 2;
  const [column, setColumn] = useState(window.width - side * 2);
  // Follow-up 320: the card spans the row it sits in, on a tablet too.
  const cardWidth = column;
  // The strip bleeds to the screen's edges: past the 16 or 32 pt margin, and on
  // a tablet past the centred column too. The gap between cards equals that
  // bleed, so the next card starts past the screen's edge and never peeks.
  const bleed = contained ? spacing.lg : Math.max(side, (window.width - column) / 2);
  const page = cardWidth + bleed;
  // A rotation changes the page but not the strip's offset, and iOS does not
  // snap again: put the current card back in place.
  const strip = useRef<ScrollView>(null);
  const laidOut = useRef(page);
  useEffect(() => {
    // Only a new page size moves the strip; a swipe has already settled it.
    if (laidOut.current === page) return;
    laidOut.current = page;
    strip.current?.scrollTo({ animated: false, x: current * page });
  }, [current, page]);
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
  const several = cards.length > 1;
  const shown = Math.min(current, cards.length - 1);
  const measure = (event: LayoutChangeEvent) => setColumn(event.nativeEvent.layout.width);
  const settle = (event: NativeSyntheticEvent<NativeScrollEvent>) => {
    const at = Math.round(event.nativeEvent.contentOffset.x / page);
    setCurrent(Math.max(0, Math.min(cards.length - 1, at)));
  };
  return (
    <View onLayout={measure} style={styles.block} testID="promotions">
      <ScrollView
        contentContainerStyle={{ gap: bleed, paddingHorizontal: bleed }}
        decelerationRate="fast"
        disableIntervalMomentum
        horizontal
        onMomentumScrollEnd={settle}
        ref={strip}
        scrollEnabled={several}
        showsHorizontalScrollIndicator={false}
        snapToAlignment="start"
        snapToInterval={page}
        style={[styles.scroller, { marginHorizontal: -bleed }]}
        testID="promotions-carousel"
      >
        {cards.map(({ promotion, uri, sourceUrl }, index) => {
          const eyebrow = several ? `Promoción · ${index + 1} de ${cards.length}` : "Promoción";
          return (
            <Pressable
              accessibilityHint="Abre la imagen en pantalla completa"
              accessibilityLabel={`${eyebrow}: ${promotion.headline}. ${promotion.description}`}
              accessibilityRole="button"
              key={promotion.id}
              onPress={() => setOpened(index)}
              style={[styles.card, { width: cardWidth }]}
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
                <Text variant="etiqueta">{eyebrow}</Text>
                <Text numberOfLines={lines} variant="titulo-seccion">
                  {promotion.headline}
                </Text>
                <Text numberOfLines={lines} variant="secundario">
                  {promotion.description}
                </Text>
              </View>
              <PromotionExpandBadge />
            </Pressable>
          );
        })}
      </ScrollView>
      {several ? (
        <View
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          style={styles.dots}
          testID="promotions-dots"
        >
          {cards.map(({ promotion }, index) => (
            <View
              key={promotion.id}
              style={[styles.dot, index === shown && styles.dotOn]}
              testID={index === shown ? "promotions-dot-current" : "promotions-dot"}
            />
          ))}
        </View>
      ) : null}
      <PromotionViewer
        onClose={() => setOpened(null)}
        onImageMissing={(promotionId) => {
          // The viewer's large image is gone: hide the promotion as its
          // thumbnail would, by the thumbnail's URL.
          const card = cards.find(({ promotion }) => promotion.id === promotionId);
          if (card !== undefined) markMissing(card.sourceUrl);
        }}
        promotions={cards.map(({ promotion }) => promotion)}
        startIndex={opened}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  block: { alignSelf: "stretch", gap: spacing.sm },
  card: {
    // 344q (owner, 2026-12-19): a closed outlined card like the plan card; the artwork is untouched.
    ...surfaces.outlined,
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    padding: spacing.smLg,
    // The expand disc sits in the top-right corner (30 + 10 + 4).
    paddingRight: 44,
  },
  copy: { flex: 1, gap: spacing.xxs, minWidth: 0 },
  dot: { backgroundColor: colors.skeleton, borderRadius: 3, height: 6, width: 6 },
  dotOn: { backgroundColor: colors.primary, width: 16 },
  dots: { alignSelf: "center", flexDirection: "row", gap: spacing.smd },
  image: {
    backgroundColor: colors.primaryTint,
    borderRadius: radii.cell,
    height: thumbSize,
    width: thumbSize,
  },
  // C02p2: the loading card spans the column, its three bones 9 apart.
  loading: { alignSelf: "stretch", paddingRight: spacing.smLg, width: undefined },
  loadingCopy: { gap: 9 },
  scroller: { flexGrow: 0 },
});
