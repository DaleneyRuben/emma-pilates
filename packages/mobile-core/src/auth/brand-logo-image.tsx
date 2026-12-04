import { Image, type ImageStyle, type StyleProp } from "react-native";

import logo from "../../assets/emma-logo.png";

// The logo is 1312 × 565 (the owner's file, background removed).
const logoAspect = 565 / 1312;

/**
 * The studio's logo image at `width`, its height kept to the file's
 * proportions: the sign-in, the tablet auth sheet, the staff access sheet and
 * the client's link pages all draw this one.
 */
export function BrandLogoImage({ style, width }: { style?: StyleProp<ImageStyle>; width: number }) {
  return (
    <Image
      accessibilityLabel="Emma Pilates Studio"
      accessibilityRole="image"
      accessible
      resizeMode="contain"
      source={logo}
      style={[{ height: Math.round(width * logoAspect), width }, style]}
    />
  );
}
