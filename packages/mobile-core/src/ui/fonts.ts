import {
  FiraSans_400Regular,
  FiraSans_400Regular_Italic,
  FiraSans_500Medium,
  FiraSans_600SemiBold,
} from "@expo-google-fonts/fira-sans";
import { Oranienbaum_400Regular } from "@expo-google-fonts/oranienbaum";

import { typeFaces } from "./type-scale";

/** The Brand Book faces the type scale draws with (follow-up 371), loaded at launch. */
export const fontAssets = {
  [typeFaces.display]: Oranienbaum_400Regular,
  [typeFaces.regular]: FiraSans_400Regular,
  [typeFaces.italic]: FiraSans_400Regular_Italic,
  [typeFaces.medium]: FiraSans_500Medium,
  [typeFaces.semibold]: FiraSans_600SemiBold,
};
