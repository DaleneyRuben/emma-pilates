import { useState } from "react";
import { FlatList, Pressable, StyleSheet, TextInput, View } from "react-native";

import {
  frequentPhoneCountries,
  phoneCountries,
  searchPhoneCountries,
  type PhoneCountry,
} from "../account/phone-number";
import { fieldTextProps } from "./field-text";
import { useFootFade } from "./foot-fade";
import { Glyph } from "./glyph";
import { PickerCheck } from "./picker-check";
import { FormSheet } from "./form-sheet";
import { SheetHeading } from "./sheet-header";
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
 * prefix, the shared tall sheet on iPhone and Android: «Elige el país» beside
 * the X (design principles §2), a white search field with its icon, the
 * chosen country filled rosa profundo with its check, then «Frecuentes» and
 * «Todos los países».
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

  // The list ends above the keyboard, so its last rows stay reachable (item 4).
  return (
    <FormSheet
      contentStyle={styles.content}
      layout="fill"
      onClose={close}
      testID="country-sheet"
      visible={visible}
    >
      <SheetHeading>Elige el país</SheetHeading>
      {search}
      {listMounted ? <CountryList onPick={pick} query={query} selected={selected} /> : null}
    </FormSheet>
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
  const { fade, handlers } = useFootFade({}, { ground: "card" });
  return (
    <>
      <FlatList
        {...handlers}
        data={countryItems(query, selected)}
        showsVerticalScrollIndicator={false}
        style={styles.list}
        testID="country-list"
        initialNumToRender={20}
        keyExtractor={(item) => item.key}
        keyboardShouldPersistTaps="handled"
        renderItem={({ item }) =>
          item.kind === "section" ? (
            <Text style={styles.section} variant="titulo-seccion">
              {item.title}
            </Text>
          ) : (
            <CountryRow country={item.country} onPick={onPick} selected={item.selected} />
          )
        }
      />
      {fade}
    </>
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
      <Text tone={selected ? "onDark" : "ink"} variant="cifra">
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
  content: { gap: spacing.xs },
  // The flags line up with the title; the chosen fill runs past them, so the
  // list is that much wider: a scroll view cuts what leaves it.
  list: { marginHorizontal: -spacing.md },
  name: { flex: 1 },
  // Board C01b9: rows of 48 pt with a cell's corners, inset 8 pt from the sheet.
  row: {
    alignItems: "center",
    borderRadius: radii.cell,
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 48,
    paddingHorizontal: spacing.md,
  },
  // Rule 32: the chosen country is filled rosa profundo, its words white.
  rowSelected: { backgroundColor: colors.primary },
  section: {
    paddingBottom: spacing.xxs,
    paddingHorizontal: spacing.md,
    paddingTop: spacing.smLg,
  },
  searchInput: { flex: 1, minHeight: 50 },
  // Kit `field` with its icon: white, a 1 pt 400 rule, 52 pt tall.
  searchField: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderColor: colors.fieldBorder,
    borderRadius: radii.cell,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.smLg,
    marginBottom: spacing.xs,
    marginTop: spacing.sm,
    minHeight: 52,
    paddingHorizontal: spacing.mdLg,
  },
});
