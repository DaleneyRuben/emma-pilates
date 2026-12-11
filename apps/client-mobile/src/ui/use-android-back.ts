import { useFocusEffect } from "@react-navigation/native";
import { useCallback } from "react";
import { BackHandler } from "react-native";

/**
 * The Android back button runs `onBack` instead of leaving the screen while
 * `active` holds, as the screen's own back control does (CL-EVAL, C13v).
 */
export function useAndroidBack(active: boolean, onBack: () => void) {
  useFocusEffect(
    useCallback(() => {
      if (!active) return undefined;
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        onBack();
        return true;
      });
      return () => subscription.remove();
    }, [active, onBack]),
  );
}
