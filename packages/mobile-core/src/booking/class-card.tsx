import { useState, type ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { CardDrawing, useCardWords } from "../ui/card-drawing";
import { Chevron } from "../ui/chevron";
import { Glyph, type GlyphName } from "../ui/glyph";
import { Text } from "../ui/text";
import { ClassThumb } from "../ui/redesign-pieces";
import { attendeesLabel, HeroAttendees } from "./hero-attendees";
import { RowLines } from "../ui/row-lines";
import { colors, radii, spacing, surfaces } from "../ui/tokens";

/** The places of a class, «N de M» (FIX-089). */
export function placesLabel(booked: number, capacity: number): string {
  return `${booked} de ${capacity}`;
}

/**
 * At or under this many free places, a class row says how few are left
 * (FIX-082; from 3 since the owner's walk of 2026-11-28).
 */
const fewPlaces = 3;

/**
 * The warning under a class row, the Client's Reservar and the Assistant's
 * «Reservar una clase» alike: «Quedan 3 lugares» or «Queda 1 lugar» once few
 * are left, nothing otherwise. Its own line (test session, item 4), so the
 * class and the trainer keep theirs; the places stay «N de M» at the end.
 */
export function fewPlacesNote({ availableSeats }: { availableSeats: number }): string | undefined {
  if (availableSeats === 1) return "Queda 1 lugar";
  if (availableSeats > 1 && availableSeats <= fewPlaces) return `Quedan ${availableSeats} lugares`;
  return undefined;
}

/** The next-class hero's one label: the warning when few are left, else «N de M». */
export function rowPlacesLabel(seats: {
  availableSeats: number;
  bookedCount: number;
  capacity: number;
}): string {
  return fewPlacesNote(seats) ?? placesLabel(seats.bookedCount, seats.capacity);
}

/**
 * The next class (Rosa Emma): the solid 600 hero with the time and class in
 * large Lora, the places, and the branch and who is coming.
 */
export function NextClassHero({
  accessibilityLabel,
  action,
  attendees = [],
  detail,
  detailIcon,
  eyebrow,
  figure,
  onPress,
  places,
  placesAtFoot = false,
  placesChevron = false,
  placesPill = false,
  selected = false,
  smallFigure: closer = false,
  testID = "next-class-hero",
  title,
}: {
  accessibilityLabel?: string;
  /** Redesign E-S01: a line glyph before the detail, such as the person. */
  detailIcon?: GlyphName;
  /** Redesign E-S01: the class's white drawing on the right of the card. */
  figure?: number;
  /** The places on their own line at the foot, the chevron at its end (E-R01, E-R01a). */
  placesAtFoot?: boolean;
  /** Redesign E-D12a: an 18 pt white chevron after the places label. */
  placesChevron?: boolean;
  /** Redesign E-S01: the places as a plain label, top right. */
  placesPill?: boolean;
  /** A control under the hero's group, such as «Cancelar reserva» (C05). */
  action?: ReactNode;
  /** Who else is coming, by initials. */
  attendees?: readonly string[];
  detail?: string;
  /** Left out (E-I05's «Quién viene»), the line goes unless the places show. */
  eyebrow?: string;
  onPress?: () => void;
  places?: string;
  /** Rule 32 beside a panel: the hero's class is the one open there, ringed in rosa 300. */
  selected?: boolean;
  /** A tighter card, beside two short facts (E-D12a). */
  smallFigure?: boolean;
  testID?: string;
  title: string;
}) {
  const { card, onCard, onText, onWords, words } = useCardWords(
    (line) => line === "detail" && detail === undefined,
  );
  const content = (
    <>
      {figure === undefined ? null : (
        <CardDrawing
          card={card}
          // Beside the words, never under them nor over the places.
          foot={card === null || words === null ? 0 : card.height - words.bottom}
          source={figure}
          testID={`${testID}-figure`}
          top={words?.top}
          words={words}
        />
      )}
      {eyebrow === undefined && (places === undefined || placesAtFoot) ? null : (
        <View style={styles.heroTop} testID="next-class-hero-top">
          {eyebrow === undefined ? (
            <View style={styles.heroEyebrow} />
          ) : (
            <Text style={styles.heroEyebrow} tone="onRose" variant="etiqueta">
              {eyebrow}
            </Text>
          )}
          {places === undefined || placesAtFoot ? null : placesPill ? (
            <View style={styles.heroPlaces}>
              <Text style={styles.heroPlacesText} tone="onRose" variant="etiqueta">
                {places}
              </Text>
              {placesChevron ? (
                <Chevron size={18} testID="hero-places-chevron" tone="onRose" />
              ) : null}
            </View>
          ) : (
            <Text tone="onRose" variant="pastilla">
              {places}
            </Text>
          )}
        </View>
      )}
      <View
        onLayout={onWords}
        style={[styles.heroWords, figure !== undefined && styles.heroText]}
        testID={`${testID}-words`}
      >
        <Text
          onTextLayout={onText("title")}
          tone="onRose"
          variant={figure === undefined ? "titulo-seccion" : "hora-tarjeta"}
        >
          {title}
        </Text>
        {detail === undefined ? null : (
          <View style={styles.heroDetail}>
            {detailIcon === undefined ? null : (
              <Glyph color={colors.onEmphasis} name={detailIcon} size={16} strokeWidth={1.7} />
            )}
            <Text
              onTextLayout={onText("detail", detailIcon === undefined ? 0 : 16 + spacing.smd)}
              style={styles.heroDetailText}
              tone="onRose"
              variant={detailIcon === undefined && figure === undefined ? "cuerpo" : "compacto"}
            >
              {detail}
            </Text>
          </View>
        )}
      </View>
      <HeroAttendees initials={attendees} />
      {places === undefined || !placesAtFoot ? null : (
        <View style={styles.heroFoot} testID="next-class-hero-foot">
          <Text style={styles.heroEyebrow} tone="onRose" variant="etiqueta">
            {places}
          </Text>
          {onPress === undefined ? null : (
            <Chevron size={18} testID="hero-places-chevron" tone="onRose" />
          )}
        </View>
      )}
    </>
  );
  const label = [
    accessibilityLabel ?? [eyebrow, title, places, detail].filter(Boolean).join(", "),
    attendees.length === 0 ? undefined : attendeesLabel(attendees.length),
  ]
    .filter(Boolean)
    .join(", ");
  const group =
    onPress === undefined ? (
      <View
        accessibilityLabel={label}
        accessible
        onLayout={onCard}
        style={[styles.hero, closer && styles.heroSmall]}
        testID={testID}
      >
        {content}
      </View>
    ) : (
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={selected ? { selected } : undefined}
        onLayout={onCard}
        onPress={onPress}
        style={({ pressed }) => [
          styles.hero,
          closer && styles.heroSmall,
          pressed && styles.pressed,
          selected && styles.heroChosen,
        ]}
        testID={testID}
      >
        {content}
      </Pressable>
    );
  if (action === undefined) return group;
  // The action stays outside the hero's accessible group, on the same 600.
  return (
    <View style={styles.heroWithAction}>
      {group}
      <View style={styles.heroAction}>{action}</View>
    </View>
  );
}

/** The drawing and the gap: a class row's words start here. */
export const classRowInset = 48 + spacing.smLg;

/** Rows of classes, a soft line between them (follow-up 370). */
export function ClassList({
  children,
  testID = "class-list",
}: {
  children: ReactNode;
  testID?: string;
}) {
  return (
    <View style={styles.list} testID={testID}>
      <RowLines inset={classRowInset} testID="class-list-divider">
        {children}
      </RowLines>
    </View>
  );
}

/**
 * Any other class (kit `row` with its type; audit E30, E11): the class's
 * thumbnail, the hour in `hora-lista`, the class and one quiet line, the
 * places «N de M» at the end. `standalone` gives a lone row its own card;
 * `tile` makes it a closed card in a tablet grid (344q);
 * otherwise put rows in a `ClassList`.
 */
export function ClassRow({
  accessibilityLabel,
  detail,
  detailLines,
  end,
  note,
  onPress,
  places,
  selected = false,
  standalone = false,
  testID,
  tile = false,
  time,
  title,
  typeName,
}: {
  accessibilityLabel?: string;
  detail?: string;
  /** Keeps the quiet line to this many lines. */
  detailLines?: number;
  /** Replaces the places, such as an exception pill. */
  end?: ReactNode;
  /** A bold line under the detail, such as «Quedan 3 lugares». */
  note?: string;
  onPress?: () => void;
  places?: string;
  /** The row whose detail shows beside the list on a tablet (redesign, decision 7). */
  selected?: boolean;
  standalone?: boolean;
  testID?: string;
  /** A closed outlined card in a tablet grid. */
  tile?: boolean;
  time: string;
  title: string;
  /** The class type that colours the bar, when the title is not its name. */
  typeName?: string;
}) {
  // R05: whether the places went under the words, where both did not fit.
  const [stacked, setStacked] = useState(false);
  // The chosen row beside a tablet's detail is filled 600: its words turn white.
  const tone = selected ? "onDark" : "ink";
  // E-I01: «quedan 3 lugares» reads under «5/8 reservas», on the right.
  const noteUnderPlaces = end === undefined && places !== undefined;
  const noteLine =
    note === undefined ? null : (
      <Text testID="class-row-note" tone={tone} variant="secundario">
        {note}
      </Text>
    );
  const content = (
    <>
      <ClassThumb classType={typeName ?? title} />
      <View style={styles.facts}>
        <View style={styles.words}>
          {/* No numberOfLines: at a large text size «08:00» grows, never «08:…». */}
          <Text testID="class-row-time" tone={tone} variant="hora-lista">
            {time}
          </Text>
          <Text tone={tone} variant="compacto-600">
            {title}
          </Text>
          {detail === undefined ? null : (
            <Text
              numberOfLines={detailLines}
              style={end !== undefined && !stacked && styles.underEnd}
              tone={tone}
              variant="secundario"
            >
              {detail}
            </Text>
          )}
          {noteUnderPlaces ? null : noteLine}
        </View>
        {end === undefined && places === undefined ? null : (
          <View
            onLayout={({ nativeEvent }) => setStacked(nativeEvent.layout.x === 0)}
            style={[styles.places, stacked && styles.placesStacked]}
            testID={end === undefined ? "class-row-places" : "class-row-end"}
          >
            {end ?? (
              <>
                <Text tone={tone} variant="compacto-600">
                  {places}
                </Text>
                {noteLine}
              </>
            )}
          </View>
        )}
      </View>
      {/* The chosen row needs no way in: its panel already shows it (H01T). */}
      {onPress === undefined || selected ? null : <Chevron flush={!tile} size={16} tone="muted" />}
    </>
  );
  const label =
    accessibilityLabel ?? [time, title, detail, places, note].filter(Boolean).join(", ");
  const rowStyle = [
    styles.row,
    standalone && styles.standalone,
    tile && styles.tile,
    selected && styles.selected,
  ];
  if (onPress === undefined) {
    return (
      <View accessibilityLabel={label} accessible style={rowStyle} testID={testID}>
        {content}
      </View>
    );
  }
  return (
    <Pressable
      accessibilityLabel={label}
      accessibilityRole="button"
      accessibilityState={selected ? { selected } : undefined}
      onPress={onPress}
      style={({ pressed }) => [...rowStyle, pressed && styles.pressed]}
      testID={testID}
    >
      {content}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // R05: the hour and the class keep their whole width; the places wrap under them.
  facts: {
    alignItems: "center",
    columnGap: spacing.smLg,
    flex: 1,
    flexDirection: "row",
    flexWrap: "wrap",
    minWidth: 0,
    rowGap: spacing.xxs,
  },
  hero: { ...surfaces.emphasis, gap: spacing.smd, overflow: "hidden", padding: spacing.xlSm },
  // The hero is already rosa profundo, so the chosen one takes a rosa 300 ring.
  heroChosen: {
    outlineColor: colors.border,
    outlineOffset: 2,
    outlineStyle: "solid",
    outlineWidth: 3,
  },
  // Rule 32: the chosen row is filled rosa profundo.
  selected: {
    backgroundColor: colors.primary,
    borderRadius: radii.chosenRow,
    paddingHorizontal: spacing.lg,
  },
  heroDetail: { alignItems: "center", flexDirection: "row", gap: spacing.smd },
  // Tester Android A1: a shrink-only line is measured one line tall on Android
  // and the hidden overflow clipped «reservas»; filling the row it wraps.
  heroDetailText: { flex: 1, minWidth: 0 },
  // E-I05: the words stop before the drawing.
  heroText: { maxWidth: 220 },
  heroWords: { gap: spacing.smd },
  heroSmall: { paddingBottom: spacing.lgXl, paddingTop: spacing.mdLg },
  heroAction: {
    alignItems: "flex-end",
    paddingBottom: spacing.lg,
    paddingHorizontal: spacing.xlSm,
  },
  heroWithAction: { ...surfaces.emphasis },
  heroEyebrow: { flexShrink: 1 },
  heroFoot: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
    marginTop: spacing.smLg,
  },
  heroPlaces: { alignItems: "center", flexDirection: "row", flexShrink: 1, gap: spacing.smd },
  heroPlacesText: { flexShrink: 1 },
  // R05: where «Próxima» and the places do not fit together, the places go under it.
  heroTop: {
    columnGap: spacing.sm,
    flexDirection: "row",
    flexWrap: "wrap",
    justifyContent: "space-between",
    rowGap: spacing.xs,
  },
  list: { ...surfaces.card, overflow: "hidden" },
  places: { alignItems: "flex-end", flexShrink: 1 },
  placesStacked: { alignItems: "flex-start" },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 58,
    paddingVertical: spacing.smLg,
  },
  standalone: { ...surfaces.card },
  tile: { ...surfaces.outlined, paddingHorizontal: spacing.md },
  // «Emma Vargas · 1 en espera» may run under «Llena», which then keeps its place.
  underEnd: { marginRight: -56 },
  words: { flexGrow: 1, flexShrink: 1, gap: spacing.xxs },
});
