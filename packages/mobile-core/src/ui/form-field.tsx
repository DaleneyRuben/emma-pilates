import { type Ref, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";

import { fieldTextProps } from "./field-text";
import { Glyph, type GlyphName } from "./glyph";
import { InlineError } from "./inline-error";
import { useRevealFocusedField } from "./keyboard-sheet";
import { Text } from "./text";
import { colors, radii, spacing } from "./tokens";

const dotsOnly = /^[\s•·*.●]+$/;

type FormFieldProps = TextInputProps & {
  /**
   * AFT-047: a password shown as this many dots, read-only and not a password
   * field, so it looks filled while iOS has no filled password to save.
   */
  maskedLength?: number;
  error?: string;
  /** A line icon before the error, where a board draws one (C01b6). */
  errorIcon?: GlyphName;
  /** A rule under the field, such as «Mínimo 8 caracteres»; never an example
   * («Ej.: …») or a repeat of the label (design principles §3.2). */
  hint?: string;
  label: string;
  /** Says «(opcional)» after the label, at regular weight (FormB). */
  optional?: boolean;
  /** The text field itself, so a return key can move the focus here. */
  ref?: Ref<TextInput>;
};

/**
 * A labelled field (FormB, follow-up 285): the label in `compacto-600`, the
 * text in `cuerpo` (italic while empty), the hint and the error in
 * `secundario`, the error announced as an alert.
 */
export function FormField({
  error,
  errorIcon,
  hint,
  label,
  maskedLength,
  optional = false,
  placeholder,
  ref,
  secureTextEntry,
  style,
  ...inputProps
}: FormFieldProps) {
  const [shown, setShown] = useState(false);
  // Inside a sheet, the field scrolls into view above the keyboard (item 4).
  const reveal = useRevealFocusedField();
  const isPassword = secureTextEntry === true;
  const disabled = inputProps.editable === false;
  // An uncontrolled field keeps its own text: follow it so the example's
  // italic leaves once something is typed (follow-up 285 rule 7).
  const [typed, setTyped] = useState(inputProps.defaultValue ?? "");
  const masked = maskedLength !== undefined;
  // The dots stand for her typed password: its face, not the example's italic.
  const fieldText = fieldTextProps(masked ? "•" : (inputProps.value ?? typed));

  return (
    <View style={styles.field}>
      <Text variant="compacto-600">
        {label}
        {optional ? <Text variant="compacto"> (opcional)</Text> : null}
      </Text>
      <View>
        <TextInput
          {...inputProps}
          onFocus={(event) => {
            inputProps.onFocus?.(event);
            reveal();
          }}
          ref={ref}
          onChangeText={(text) => {
            setTyped(text);
            inputProps.onChangeText?.(text);
          }}
          maxFontSizeMultiplier={fieldText.maxFontSizeMultiplier}
          accessibilityLabel={optional ? `${label} (opcional)` : label}
          // A password field never shows dots as its placeholder (FIX-089).
          placeholder={isPassword && dotsOnly.test(placeholder ?? "") ? undefined : placeholder}
          placeholderTextColor={fieldText.placeholderTextColor}
          secureTextEntry={isPassword && !shown && !masked}
          {...(masked ? { editable: false, value: "•".repeat(maskedLength) } : {})}
          // The field's text last: a caller's style places the box, never
          // its face, size or colour (follow-up 285).
          style={[
            styles.input,
            isPassword ? styles.passwordInput : null,
            error === undefined ? null : styles.inputError,
            style,
            fieldText.style,
          ]}
        />
        {isPassword ? (
          <Pressable
            accessibilityLabel={shown ? "Ocultar contraseña" : "Mostrar contraseña"}
            accessibilityRole="button"
            accessibilityState={{ disabled: disabled || masked }}
            disabled={disabled || masked}
            onPress={() => setShown((current) => !current)}
            style={styles.eye}
          >
            <Glyph
              color={disabled ? colors.iconQuiet : colors.textMuted}
              name={shown ? "eyeOff" : "eye"}
              size={20}
            />
          </Pressable>
        ) : null}
      </View>
      {hint === undefined ? null : <Text variant="secundario">{hint}</Text>}
      {error === undefined ? null : (
        <InlineError field icon={errorIcon}>
          {error}
        </InlineError>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  eye: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    marginTop: -22,
    position: "absolute",
    right: 4,
    top: "50%",
    width: 44,
  },
  field: {
    gap: spacing.smd,
  },
  // Rosa Emma: white, a 1.5 pt 400 outline, radius 14, 52 pt high.
  input: {
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderRadius: radii.inset,
    borderWidth: 1.5,
    minHeight: 52,
    paddingHorizontal: spacing.mdLg,
  },
  inputError: {
    borderColor: colors.destructivo,
    borderWidth: 2,
  },
  passwordInput: {
    paddingRight: 52,
  },
});
