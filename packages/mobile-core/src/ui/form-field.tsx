import { type Ref, useImperativeHandle, useRef, useState } from "react";
import { Pressable, StyleSheet, TextInput, View } from "react-native";
import type { TextInputProps } from "react-native";

import { fieldTextProps } from "./field-text";
import { useMarkedField } from "./first-error";
import { Glyph, type GlyphName } from "./glyph";
import { InlineError } from "./inline-error";
import { useRevealFocusedField } from "./keyboard-sheet";
import { Text } from "./text";
import { colors, radii, spacing } from "./tokens";

const dotsOnly = /^[\s•·*.●]+$/;

type FormFieldProps = TextInputProps & {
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
  const input = useRef<TextInput>(null);
  useImperativeHandle(ref, () => input.current as TextInput, []);
  const block = useMarkedField(error, input);
  const isPassword = secureTextEntry === true;
  const disabled = inputProps.editable === false;
  // An uncontrolled field keeps its own text: follow it so the example's
  // italic leaves once something is typed (follow-up 285 rule 7).
  const [typed, setTyped] = useState(inputProps.defaultValue ?? "");
  const [focused, setFocused] = useState(false);
  const fieldText = fieldTextProps(inputProps.value ?? typed);

  return (
    <View collapsable={false} ref={block} style={styles.field}>
      <Text variant="compacto-600">
        {label}
        {optional ? <Text variant="compacto"> (opcional)</Text> : null}
      </Text>
      <View>
        <TextInput
          {...inputProps}
          onFocus={(event) => {
            inputProps.onFocus?.(event);
            setFocused(true);
            reveal();
          }}
          onBlur={(event) => {
            inputProps.onBlur?.(event);
            setFocused(false);
          }}
          ref={input}
          onChangeText={(text) => {
            setTyped(text);
            inputProps.onChangeText?.(text);
          }}
          maxFontSizeMultiplier={fieldText.maxFontSizeMultiplier}
          accessibilityLabel={optional ? `${label} (opcional)` : label}
          // A password field never shows dots as its placeholder (FIX-089).
          placeholder={isPassword && dotsOnly.test(placeholder ?? "") ? undefined : placeholder}
          placeholderTextColor={fieldText.placeholderTextColor}
          cursorColor={fieldText.cursorColor}
          selectionColor={fieldText.selectionColor}
          selectionHandleColor={fieldText.selectionHandleColor}
          secureTextEntry={isPassword && !shown}
          // The field's text last: a caller's style places the box, never
          // its face, size or colour (follow-up 285).
          style={[
            styles.input,
            isPassword ? styles.passwordInput : null,
            inputProps.multiline === true ? styles.multiline : null,
            focused ? styles.inputFocused : null,
            error === undefined ? null : styles.inputError,
            style,
            fieldText.style,
          ]}
        />
        {isPassword ? (
          <Pressable
            accessibilityLabel={shown ? "Ocultar contraseña" : "Mostrar contraseña"}
            accessibilityRole="button"
            accessibilityState={{ disabled }}
            disabled={disabled}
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
  // 344j: white, a 1 pt outline, radius 14, 52 pt high.
  input: {
    backgroundColor: colors.card,
    borderColor: colors.fieldBorder,
    borderRadius: radii.inset,
    borderWidth: 1,
    minHeight: 52,
    paddingHorizontal: spacing.mdLg,
  },
  // C01b3, C01b4: the field being written.
  inputFocused: { borderColor: colors.text, borderWidth: 2 },
  inputError: {
    borderColor: colors.destructivo,
    borderWidth: 2,
  },
  // The same air over and under the words on both systems.
  multiline: { paddingVertical: spacing.md, textAlignVertical: "top" },
  passwordInput: {
    paddingRight: 52,
  },
});
