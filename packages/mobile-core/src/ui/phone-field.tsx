import { useRef, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";

import { phonePlaceholder, type PhoneCountry } from "../account/phone-number";
import { Chevron } from "./chevron";
import { CountryPicker } from "./country-picker";
import { fieldTextProps } from "./field-text";
import { useMarkedField } from "./first-error";
import { InlineError } from "./inline-error";
import { useRevealFocusedField } from "./keyboard-sheet";
import { Text } from "./text";
import { colors, radii, spacing } from "./tokens";

export type PhoneValue = { country: PhoneCountry; digits: string };

type PhoneFieldProps = {
  value: PhoneValue;
  onChange: (value: PhoneValue) => void;
  label?: string;
  error?: string;
  helper?: string;
  testID?: string;
};

/**
 * FIX-037 (DES-006, follow-up 236, proposal A): one field whose left end is
 * a tappable «🇧🇴 +591 ⌄» prefix; the digits follow. The prefix opens the
 * country list; the value goes out through `storedPhone` as «+<code> <digits>».
 * Label `compacto-600`, digits and code `cuerpo`, helper and error
 * `secundario` (follow-up 285).
 */
export function PhoneField({
  error,
  helper,
  label = "Celular",
  onChange,
  testID,
  value,
}: PhoneFieldProps) {
  const [picking, setPicking] = useState(false);
  const { country, digits } = value;
  const [focused, setFocused] = useState(false);
  const fieldText = fieldTextProps(digits);
  // Inside a sheet, the field scrolls into view above the keyboard (item 4).
  const reveal = useRevealFocusedField();
  const input = useRef<TextInput>(null);
  const block = useMarkedField(error, input);

  return (
    <View collapsable={false} ref={block} style={styles.field}>
      <Text variant="compacto-600">{label}</Text>
      <View
        style={[
          styles.box,
          focused && styles.boxFocused,
          error === undefined ? null : styles.boxError,
        ]}
        testID="phone-field-box"
      >
        <Pressable
          accessibilityLabel={`País: ${country.name}, +${country.dial}`}
          accessibilityRole="button"
          onPress={() => setPicking(true)}
          style={styles.prefix}
          testID={testID === undefined ? undefined : `${testID}-country`}
        >
          <Text variant="cifra">{country.flag}</Text>
          <Text variant="cuerpo">+{country.dial}</Text>
          <Chevron direction="down" size={16} strokeWidth={1.8} testID="phone-country-chevron" />
        </Pressable>
        <TextInput
          accessibilityLabel={label}
          autoComplete="tel"
          keyboardType="phone-pad"
          maxFontSizeMultiplier={fieldText.maxFontSizeMultiplier}
          onChangeText={(typed) => onChange({ country, digits: typed })}
          onBlur={() => setFocused(false)}
          onFocus={() => {
            setFocused(true);
            reveal();
          }}
          ref={input}
          placeholder={phonePlaceholder(country)}
          placeholderTextColor={fieldText.placeholderTextColor}
          cursorColor={fieldText.cursorColor}
          selectionColor={fieldText.selectionColor}
          selectionHandleColor={fieldText.selectionHandleColor}
          style={[fieldText.style, styles.input]}
          testID={testID}
          textContentType="telephoneNumber"
          value={digits}
        />
      </View>
      {error === undefined ? (
        helper === undefined ? null : (
          <Text variant="secundario">{helper}</Text>
        )
      ) : (
        <InlineError field>{error}</InlineError>
      )}
      <CountryPicker
        onClose={() => setPicking(false)}
        onPick={(picked) => {
          setPicking(false);
          onChange({ country: picked, digits });
        }}
        selected={country}
        visible={picking}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    backgroundColor: colors.card,
    borderColor: colors.fieldBorder,
    borderRadius: radii.inset,
    borderWidth: 1,
    flexDirection: "row",
    minHeight: 52,
    overflow: "hidden",
  },
  // Design principles §7b: the field's 2 pt error border in Destructivo.
  boxFocused: { borderColor: colors.text, borderWidth: 2 },
  boxError: { borderColor: colors.destructivo, borderWidth: 2 },
  field: { gap: spacing.smd },
  input: {
    flex: 1,
    minWidth: 0,
    paddingHorizontal: spacing.mdLg,
  },
  prefix: {
    alignItems: "center",
    borderColor: colors.hairline,
    borderRightWidth: 1,
    flexDirection: "row",
    gap: spacing.smd,
    minHeight: 44,
    paddingLeft: spacing.mdLg,
    paddingRight: spacing.smLg,
  },
});
