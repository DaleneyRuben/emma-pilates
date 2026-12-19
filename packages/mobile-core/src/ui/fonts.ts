import { CrimsonPro_600SemiBold } from "@expo-google-fonts/crimson-pro";
import {
  FiraSans_400Regular,
  FiraSans_400Regular_Italic,
  FiraSans_500Medium,
  FiraSans_600SemiBold,
  FiraSans_700Bold,
} from "@expo-google-fonts/fira-sans";
import { Oranienbaum_400Regular } from "@expo-google-fonts/oranienbaum";

import { typeFaces } from "./type-scale";

/** The Brand Book faces the type scale draws with (344j), loaded at launch. */
export const fontAssets = {
  [typeFaces.display]: Oranienbaum_400Regular,
  [typeFaces.serif]: CrimsonPro_600SemiBold,
  [typeFaces.regular]: FiraSans_400Regular,
  [typeFaces.italic]: FiraSans_400Regular_Italic,
  [typeFaces.medium]: FiraSans_500Medium,
  [typeFaces.semibold]: FiraSans_600SemiBold,
  [typeFaces.bold]: FiraSans_700Bold,
};
