import { useContext, useLayoutEffect } from "react";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { BrandToast } from "../ui/brand-toast";
import { floatingTabBarTop, tabBarNoticeGap, useNoticeOverTabBar } from "../ui/floating-tab-bar";
import { useTransientNotice } from "../ui/transient-notice";
import { biometricCopy } from "./biometric-copy";
import { useMobileIdentity, useOptionalMobileIdentity } from "./identity-provider";

const noticeMs = 5_000;

/** Holds the toast while a screen without the tab bar covers the app, such as the welcome. */
export function useHoldBiometricsEnabledToast(held: boolean) {
  const hold = useOptionalMobileIdentity()?.biometrics.holdEnabledNotice;
  // Before the first paint, so the toast never flashes under that screen.
  useLayoutEffect(() => {
    hold?.(held);
    return () => hold?.(false);
  }, [held, hold]);
}

/**
 * Drawn over the navigators: confirms that biometrics were turned on, before
 * the app or from Perfil, over the tab bar.
 */
export function BiometricsEnabledToast({ app = "client" }: { app?: "client" | "staff" }) {
  const { biometrics } = useMobileIdentity();
  const bottomInset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const notice = useTransientNotice(
    biometrics.enabledNotice ? biometricCopy().enabledToast : undefined,
    noticeMs,
    biometrics.dismissEnabledNotice,
  );
  // Drawn outside the tab screens, so it tells the bar itself that it shows.
  useNoticeOverTabBar(notice !== null);
  return notice === null ? null : (
    <BrandToast
      // E-A11c closes with its ×; C02l has none and leaves by itself.
      {...(app === "staff"
        ? { onClose: biometrics.dismissEnabledNotice }
        : { brief: true as const })}
      style={{ bottom: floatingTabBarTop(bottomInset) + tabBarNoticeGap }}
      testID="biometric-enabled-toast"
      title={notice}
    />
  );
}
