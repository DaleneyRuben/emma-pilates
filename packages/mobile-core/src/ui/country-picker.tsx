import { useState } from "react";
import {
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Pressable,
  StyleSheet,
  TextInput,
  View,
} from "react-native";

import {
  frequentPhoneCountries,
  phoneCountries,
  searchPhoneCountries,
  type PhoneCountry,
} from "../account/phone-number";
import { fieldTextProps } from "./field-text";
import { Glyph } from "./glyph";
import { PickerCheck } from "./picker-check";
import { SheetGrabber } from "./sheet-pieces";
import { SheetTitle } from "./sheet-title";
import { Text } from "./text";
import { colors, radii, spacing } from "./tokens";

type CountryPickerProps = {
  visible: boolean;
  selected: PhoneCountry;
  onPick: (country: PhoneCountry) => void;
  onClose: () => void;
};

/**
 * FIX-037, board C01b9 (audit row 27): the country list behind the phone
 * prefix, the same white sheet on iPhone and Android: «Elige el país» and
 * «Cancelar», a white search field with its icon, the chosen country filled
 * rosa profundo with its check, then «Frecuentes» and «Todos los países».
 */
export function CountryPicker({ onClose, onPick, selected, visible }: CountryPickerProps) {
  const [query, setQuery] = useState("");
  // The list (a FlatList of every country) is created on the first open and
  // then kept, so the sheet slides out with its rows; a closed picker under
  // every phone field never builds it.
  const [listMounted, setListMounted] = useState(visible);
  if (visible && !listMounted) setListMounted(true);
  const close = () => {
    setQuery("");
    onClose();
  };
  const pick = (country: PhoneCountry) => {
    setQuery("");
    onPick(country);
  };

  const fieldText = fieldTextProps(query);
  const search = (
    <View style={styles.searchField} testID="country-search">
      <Glyph color={colors.text} name="search" size={18} strokeWidth={1.7} />
      <TextInput
        {...fieldText}
        accessibilityLabel="Buscar país o código"
        autoCorrect={false}
        returnKeyType="search"
        onChangeText={setQuery}
        placeholder="Buscar país o código"
        style={[fieldText.style, styles.searchInput]}
        value={query}
      />
    </View>
  );

  return (
    <Modal
      animationType="slide"
      onRequestClose={close}
      presentationStyle="overFullScreen"
      transparent
      visible={visible}
    >
      {/* The list ends above the keyboard, so its last rows stay reachable (item 4). */}
      <KeyboardAvoidingView behavior="padding" style={styles.scrim}>
        <View style={styles.sheet} testID="country-sheet">
          <SheetGrabber />
          <View style={styles.header} testID="country-sheet-header">
            <SheetTitle style={styles.title}>Elige el país</SheetTitle>
            <Pressable accessibilityRole="button" onPress={close} style={styles.cancel}>
              <Text variant="enlace">Cancelar</Text>
            </Pressable>
          </View>
          {search}
          {listMounted ? <CountryList onPick={pick} query={query} selected={selected} /> : null}
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

/** Every country libphonenumber knows (about 245 rows): only the rows on screen mount. */
function CountryList({
  onPick,
  query,
  selected,
}: {
  onPick: (country: PhoneCountry) => void;
  query: string;
  selected: PhoneCountry;
}) {
  return (
    <FlatList
      data={countryItems(query, selected)}
      initialNumToRender={20}
      keyExtractor={(item) => item.key}
      keyboardShouldPersistTaps="handled"
      renderItem={({ item }) =>
        item.kind === "section" ? (
          <Text style={styles.section} variant="etiqueta">
            {item.title}
          </Text>
        ) : (
          <CountryRow country={item.country} onPick={onPick} selected={item.selected} />
        )
      }
    />
  );
}

type CountryItem =
  | { kind: "section"; key: string; title: string }
  | { kind: "country"; key: string; country: PhoneCountry; selected: boolean };

const countryItem = (country: PhoneCountry, selected: boolean, group: string): CountryItem => ({
  country,
  key: `${group}-${country.iso}`,
  kind: "country",
  selected,
});

/** The chosen country, «Frecuentes» and «Todos los países»; or the matches. */
function countryItems(query: string, selected: PhoneCountry): CountryItem[] {
  if (query.trim() !== "") {
    return searchPhoneCountries(query).map((country) =>
      countryItem(country, country.iso === selected.iso, "match"),
    );
  }
  const others = (list: readonly PhoneCountry[], group: string) =>
    list
      .filter((country) => country.iso !== selected.iso)
      .map((country) => countryItem(country, false, group));
  return [
    countryItem(selected, true, "chosen"),
    { key: "frequent", kind: "section", title: "Frecuentes" },
    ...others(frequentPhoneCountries, "frequent"),
    { key: "all", kind: "section", title: "Todos los países" },
    ...others(phoneCountries, "all"),
  ];
}

function CountryRow({
  country,
  onPick,
  selected,
}: {
  country: PhoneCountry;
  onPick: (country: PhoneCountry) => void;
  selected: boolean;
}) {
  return (
    <Pressable
      accessibilityLabel={`${country.name}, +${country.dial}`}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      onPress={() => onPick(country)}
      style={[styles.row, selected ? styles.rowSelected : null]}
    >
      <Text tone={selected ? "onDark" : "ink"} variant="destacado">
        {country.flag}
      </Text>
      <Text style={styles.name} tone={selected ? "onDark" : "ink"} variant="cuerpo">
        {country.name}
      </Text>
      <Text tone={selected ? "onDark" : "ink"} variant="cuerpo">
        +{country.dial}
      </Text>
      {selected ? (
        <Glyph color={colors.onPrimary} name="check" size={18} strokeWidth={1.7} />
      ) : (
        <PickerCheck selected={false} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  cancel: { justifyContent: "center", minHeight: 44, paddingHorizontal: spacing.md },
  header: {
    alignItems: "center",
    flexDirection: "row",
    paddingLeft: spacing.xlSm,
    paddingRight: spacing.sm,
  },
  name: { flex: 1 },
  // Board C01b9: rows of 48 pt with a cell's corners, inset 8 pt from the sheet.
  row: {
    alignItems: "center",
    borderRadius: radii.cell,
    flexDirection: "row",
    gap: spacing.md,
    marginHorizontal: spacing.sm,
    minHeight: 48,
    paddingHorizontal: spacing.md,
  },
  // Rule 32: the chosen country is filled rosa profundo, its words white.
  rowSelected: { backgroundColor: colors.primary },
  scrim: { backgroundColor: colors.scrim, flex: 1, paddingTop: 84 },
  section: {
    paddingBottom: spacing.smd,
    paddingHorizontal: spacing.xlSm,
    paddingTop: spacing.lg,
  },
  sheet: {
    backgroundColor: colors.card,
    // C22k: 28 pt upper corners, the grabber 10 pt below the top.
    borderTopLeftRadius: radii.band,
    borderTopRightRadius: radii.band,
    flex: 1,
    paddingBottom: spacing.xl,
    paddingTop: spacing.smLg,
  },
  searchInput: { flex: 1, minHeight: 50 },
  // Kit `field` with its icon: white, a 1 pt 400 rule, 52 pt tall.
  searchField: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.border,
    borderRadius: radii.cell,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.smLg,
    marginBottom: spacing.xs,
    marginHorizontal: spacing.xlSm,
    marginTop: spacing.sm,
    minHeight: 52,
    paddingHorizontal: spacing.mdLg,
  },
  title: { flex: 1 },
});
