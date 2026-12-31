import {
  colors,
  Glyph,
  type MobileImpersonation,
  NoticeRow,
  spacing,
  StripClock,
  Text,
} from "@pilates/mobile-core";
import { useEffect, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { staffRoleLabel } from "@pilates/api-contracts";

const minute = 60_000;
/** How often the way back is tried again once the time ran out. */
const retryMilliseconds = 5000;

export const impersonationBannerHeight = 52;

export function minutesLeft(expiresAt: string, now: number): number {
  return Math.max(0, Math.ceil((new Date(expiresAt).getTime() - now) / minute));
}

// Follow-up 108: the fixed Palo de rosa profundo strip above every screen
// while an Administrator sees the app as a Staff Member (ADR-0100).
export function ImpersonationBanner({
  exitFailed = false,
  impersonation,
  onExit,
  onExpire,
}: {
  /** «Salir» did not reach the server. */
  exitFailed?: boolean;
  impersonation: MobileImpersonation;
  onExit: () => void;
  onExpire: () => void;
}) {
  const [now, setNow] = useState(() => Date.now());
  const expiresAt = new Date(impersonation.expiresAt).getTime();

  // The minutes tick down, and the expiry returns the Administrator on its own:
  // with no connection at that moment it is tried until it works.
  useEffect(() => {
    const tick = setInterval(() => setNow(Date.now()), 30_000);
    let retry: ReturnType<typeof setInterval> | undefined;
    const expiry = setTimeout(
      () => {
        onExpire();
        retry = setInterval(onExpire, retryMilliseconds);
      },
      Math.max(0, expiresAt - Date.now()),
    );
    return () => {
      clearInterval(tick);
      clearTimeout(expiry);
      clearInterval(retry);
    };
  }, [expiresAt, onExpire]);

  const name = impersonation.staffMemberName;
  const minutes = Math.max(1, minutesLeft(impersonation.expiresAt, now));
  const left = minutes === 1 ? "Queda 1 min" : `Quedan ${minutes} min`;
  const insets = useSafeAreaInsets();
  return (
    <View accessibilityRole="header" style={[styles.strip, { paddingTop: insets.top }]}>
      <StripClock />
      <View style={styles.row}>
        <Glyph color={colors.white} name="eye" size={18} strokeWidth={1.6} />
        <View style={styles.text}>
          <Text numberOfLines={1} tone="onDark" variant="titulo-fila">
            {`Viendo como ${name}`}
          </Text>
          <Text numberOfLines={1} tone="onDark" variant="secundario">
            {`${staffRoleLabel(impersonation.role, impersonation.gender)} · ${left}`}
          </Text>
        </View>
        <Pressable
          accessibilityLabel={`Salir de ver como ${name}`}
          accessibilityRole="button"
          onPress={onExit}
          style={({ pressed }) => [styles.exit, pressed && styles.exitPressed]}
          testID="impersonation-exit"
        >
          <Text tone="onDark" variant="boton-chico">
            Salir
          </Text>
        </Pressable>
      </View>
      {exitFailed ? (
        <NoticeRow
          bordered
          danger
          message="No pudimos salir. Inténtalo de nuevo."
          style={styles.failure}
          testID="impersonation-exit-failed"
        />
      ) : null}
    </View>
  );
}

// Rosa Emma (E-D25): the 600 strip with white text and an outlined «Salir»
// (`boton-chico`: a small button, not a link).
const styles = StyleSheet.create({
  exit: {
    alignItems: "center",
    borderColor: colors.white,
    borderRadius: spacing.md,
    borderWidth: 1.5,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: spacing.lgXl,
  },
  exitPressed: { opacity: 0.7 },
  // Part of the strip while it shows; the screens under it do not move.
  failure: { marginBottom: spacing.sm, marginHorizontal: spacing.lg },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 52,
    paddingHorizontal: spacing.lg,
  },
  // Over the top inset; navigation.tsx pushes the screens down by the inset
  // plus the strip, so their own safe-area views add nothing more.
  strip: { backgroundColor: colors.primary, left: 0, position: "absolute", right: 0, top: 0 },
  text: { flex: 1 },
});
