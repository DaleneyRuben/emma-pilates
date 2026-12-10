import { useEffect, useState } from "react";
import { AppState } from "react-native";

/**
 * E-K08 (OQ-21 a): after WhatsApp or a call opened from the app, the moment
 * the app is active again it offers «¿Anotar el contacto con Carla?». `arm`
 * is called just before leaving; the banner shows only if the app really went
 * to the background and came back.
 */
export function useContactReturnBanner<Target>() {
  const [armed, setArmed] = useState<Target | null>(null);
  const [banner, setBanner] = useState<Target | null>(null);

  useEffect(() => {
    if (armed === null) return;
    let left = false;
    const subscription = AppState.addEventListener("change", (state) => {
      if (state !== "active") {
        left = true;
        return;
      }
      if (!left) return;
      setBanner(armed);
      setArmed(null);
    });
    return () => subscription.remove();
  }, [armed]);

  return {
    arm: (target: Target) => setArmed(target),
    banner,
    dismiss: () => setBanner(null),
  };
}
