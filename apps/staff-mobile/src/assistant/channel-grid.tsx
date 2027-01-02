import {
  acquisitionChannelOptions,
  chipStyles,
  type AcquisitionChannelChoice,
  colors,
  InlineError,
  spacing,
  Text,
  useMarkedField,
} from "@pilates/mobile-core";
import { Keyboard, Pressable, StyleSheet, View } from "react-native";

import { useNarrowPhone } from "../ui/narrow-phone";

/** STA-030: two columns at any width; «48 %» and the gap overflowed a narrow one. */
const pairs = acquisitionChannelOptions.flatMap((_, index) =>
  index % 2 === 0 ? [acquisitionChannelOptions.slice(index, index + 2)] : [],
);

/**
 * S05's «¿Cómo nos conoció?» as a two-column grid of Lino tiles (walkthrough
 * 20) in palette B: the chosen one Rosa profundo (FIX-089). Same answers as
 * the shared chip field. The chosen tile changes its ground, never its
 * weight (follow-up 285).
 */
export function ChannelGrid({
  error,
  label,
  onChange,
  value,
}: {
  error?: string;
  label: string;
  onChange: (value: AcquisitionChannelChoice) => void;
  value: AcquisitionChannelChoice | null;
}) {
  const block = useMarkedField(error);
  const narrow = useNarrowPhone();
  return (
    <View collapsable={false} ref={block} style={styles.field}>
      <View accessibilityLabel={label} accessibilityRole="radiogroup" style={styles.grid}>
        {pairs.map((pair) => (
          <View key={pair[0]?.value} style={styles.pair} testID="acquisition-channel-row">
            {pair.map((option) => {
              const selected = option.value === value;
              return (
                <Pressable
                  accessibilityLabel={option.label}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  key={option.value}
                  onPress={() => {
                    // The phone pad has no return key to close it over the submit.
                    Keyboard.dismiss();
                    onChange(option.value);
                  }}
                  style={[
                    styles.tile,
                    chipStyles.box,
                    selected && chipStyles.boxSelected,
                    error && !selected && styles.alert,
                  ]}
                  testID={`acquisition-channel-${option.value}`}
                >
                  <Text
                    // «Recomendación» whole in half a narrow phone (STA-031).
                    maxFontSizeMultiplier={narrow ? 1 : 1.15}
                    tone={selected ? "onDark" : "ink"}
                    variant="compacto"
                  >
                    {option.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
      {error === undefined ? null : (
        // The margin around it, not on its words: the icon stays level with them (STA-029).
        <View style={styles.error}>
          <InlineError field>{error}</InlineError>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  alert: { borderColor: colors.destructivo, borderWidth: 2 },
  // 12 under the options (E-C06), 8 of them the field's own gap.
  error: { marginTop: spacing.xs },
  field: { gap: spacing.sm },
  grid: { gap: spacing.sm },
  pair: { flexDirection: "row", gap: spacing.sm },
  tile: {
    borderRadius: 12,
    flex: 1,
    justifyContent: "center",
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
  },
});
