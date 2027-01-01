import { useWindowDimensions } from "react-native";

import { useIsTablet } from "./use-is-tablet";

/** Under it, the 320 boards: shorter words and smaller figures. */
const smallPhoneWidth = 360;

/** A phone narrower than the boards' 390, whose long words need a short form. */
export function useNarrowPhone(): boolean {
  const { width } = useWindowDimensions();
  const tablet = useIsTablet();
  return !tablet && width < smallPhoneWidth;
}
