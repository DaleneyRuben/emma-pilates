import { useContext, useEffect, useRef, useState } from "react";
import { SafeAreaInsetsContext } from "react-native-safe-area-context";

import { BiometricOfferSheet } from "../ui/biometric-offer-sheet";
import { BrandToast } from "../ui/brand-toast";
import { floatingTabBarTop, tabBarNoticeGap, useNoticeOverTabBar } from "../ui/floating-tab-bar";
import { useTransientNotice } from "../ui/transient-notice";
import { biometricCopy } from "./biometric-copy";
import { useMobileIdentity } from "./identity-provider";
import { useSettledActive } from "./settled-active";

const noticeMs = 5_000;
// Follow-up 340: long enough for iOS to ask «Save Password?» first.
const settleAfterSignInMs = 1_500;

/**
 * Drawn over the navigators: the offer after a password sign-in, and the
 * toast that confirms biometrics were turned on (here or from Perfil), which
 * floats over the tab bar.
 */
export function BiometricOffer({
  app = "client",
  settleMs = settleAfterSignInMs,
}: { app?: "client" | "staff"; settleMs?: number } = {}) {
  const { biometrics } = useMobileIdentity();
  const [busy, setBusy] = useState(false);
  // Follow-up 340: on her first screen, never over the system's save prompt.
  const visible = useSettledActive(biometrics.offer, settleMs, busy);
  // The Staff app's notification sheet opens once this one has left the screen.
  const { setOfferOnScreen } = biometrics;
  useEffect(() => {
    if (visible) setOfferOnScreen(true);
  }, [setOfferOnScreen, visible]);
  useEffect(() => () => setOfferOnScreen(false), [setOfferOnScreen]);
  const enabling = useRef(false);
  const bottomInset = useContext(SafeAreaInsetsContext)?.bottom ?? 0;
  const notice = useTransientNotice(
    biometrics.enabledNotice ? biometricCopy().enabledToast : undefined,
    noticeMs,
    biometrics.dismissEnabledNotice,
  );
  // Drawn outside the tab screens, so it tells the bar itself that it shows.
  useNoticeOverTabBar(notice !== null);
  const enable = async () => {
    // A second quick tap comes before the button is drawn busy.
    if (enabling.current) return;
    enabling.current = true;
    setBusy(true);
    try {
      await biometrics.enable();
    } finally {
      enabling.current = false;
      setBusy(false);
    }
  };

  return (
    <>
      <BiometricOfferSheet
        busy={busy}
        onDismissed={() => setOfferOnScreen(false)}
        onDismiss={() => void biometrics.dismissOffer()}
        onEnable={() => void enable()}
        visible={visible}
      />
      {notice === null ? null : (
        <BrandToast
          // E-A11c closes with its ×; C02l has none and leaves by itself.
          {...(app === "staff"
            ? { onClose: biometrics.dismissEnabledNotice }
            : { brief: true as const })}
          style={{
            bottom: floatingTabBarTop(bottomInset) + tabBarNoticeGap,
          }}
          testID="biometric-enabled-toast"
          title={notice}
        />
      )}
    </>
  );
}
