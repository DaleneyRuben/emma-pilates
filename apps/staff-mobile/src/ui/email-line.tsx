import { Text, type TextTone, type TextVariant } from "@pilates/mobile-core";

/**
 * A person's email, whole on its one line (UI audit, STA-026): a long one
 * beside large letters is set a little smaller, never parted in «example / .com».
 */
export function EmailLine({
  email,
  tone,
  variant = "secundario",
}: {
  email: string;
  tone?: TextTone;
  variant?: TextVariant;
}) {
  return (
    <Text
      adjustsFontSizeToFit
      ellipsizeMode="tail"
      minimumFontScale={0.7}
      numberOfLines={1}
      tone={tone}
      variant={variant}
    >
      {email}
    </Text>
  );
}
