import { useGetUnreadNotificationCount, type ClientProfileDto } from "@pilates/api-contracts";
import {
  colors,
  formatSessionDate,
  Glyph,
  radii,
  ScreenHeader,
  shadows,
  spacing,
  type TabletColumnWidth,
  type TextVariant,
  UnreadCountPill,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { ClientAvatar } from "../profile/client-avatar";
import { useClientPhoto } from "../profile/use-client-photo";
import { firstName } from "./home-format";

/** «Jueves 31 de diciembre» */
export function todayLabel(now: Date): string {
  const label = formatSessionDate(now.toISOString());
  return label.charAt(0).toUpperCase() + label.slice(1);
}

export function bellLabel(unread: number): string {
  return unread > 0 ? `Notificaciones, ${unread} sin leer` : "Notificaciones";
}

/**
 * Inicio's top (redesign C02, rule 1): today's date, the bell on a white disc
 * with the unread count and the avatar, then the greeting. The unread count lives here, not on the
 * Perfil tab (walkthrough n.º 11).
 */
export function HomeHeader({
  onNotifications,
  onProfile,
  profile,
  tabletWidth = 720,
  titleVariant,
  wide = false,
}: {
  onNotifications: () => void;
  onProfile: () => void;
  profile: ClientProfileDto;
  tabletWidth?: TabletColumnWidth;
  /** The larger greeting over the big drawing (follow-up 360). */
  titleVariant?: TextVariant;
  /** 02T: spans the page, in line with the iPad's pairs. */
  wide?: boolean;
}) {
  const fetcher = useClientFetcher();
  const unread = useGetUnreadNotificationCount({ fetcher });
  const count = unread.data?.status === 200 ? unread.data.data.unread : 0;
  const photoUri = useClientPhoto(profile.photo?.imageAssetId ?? null);

  return (
    <ScreenHeader
      action={
        <View style={styles.actions}>
          <Pressable
            accessibilityLabel={bellLabel(count)}
            accessibilityRole="button"
            onPress={onNotifications}
            style={({ pressed }) => [styles.bell, pressed && styles.pressed]}
            testID="home-bell"
          >
            <Glyph color={colors.text} name="bell" size={22} strokeWidth={1.7} />
            <View pointerEvents="none" style={styles.badge}>
              <UnreadCountPill count={count} testID="home-bell-badge" />
            </View>
          </Pressable>
          <Pressable
            accessibilityLabel="Tu perfil"
            accessibilityRole="button"
            onPress={onProfile}
            style={({ pressed }) => pressed && styles.pressed}
            testID="home-avatar"
          >
            <ClientAvatar name={profile.name} photoUri={photoUri} size={44} />
          </Pressable>
        </View>
      }
      eyebrow={todayLabel(new Date())}
      eyebrowPlain
      tabletWidth={wide ? undefined : tabletWidth}
      testID="home-header"
      title={`Hola, ${firstName(profile.name)}`}
      titleLabel="Inicio"
      titleVariant={titleVariant}
    />
  );
}

const styles = StyleSheet.create({
  actions: { alignItems: "center", flexDirection: "row", gap: spacing.smLg },
  badge: { position: "absolute", right: -spacing.xs, top: -spacing.xs },
  bell: {
    ...shadows.disc,
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: radii.pill,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  pressed: { opacity: 0.7 },
});
