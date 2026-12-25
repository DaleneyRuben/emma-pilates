import { Children, Fragment, isValidElement, useState, type ReactNode } from "react";
import { Image, Pressable, StyleSheet, View } from "react-native";

import { Chevron } from "../ui/chevron";
import { Glyph, type GlyphName } from "../ui/glyph";
import { Text } from "../ui/text";
import { ClassThumb } from "../ui/redesign-pieces";
import { attendeesLabel, HeroAttendees } from "./hero-attendees";
import { colors, figureOnRose, radii, spacing, surfaces } from "../ui/tokens";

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
  smallFigure = false,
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
  /** The drawing at 64, beside two short facts (E-D12a). */
  smallFigure?: boolean;
  testID?: string;
  title: string;
}) {
  const content = (
    <>
      {figure === undefined ? null : (
        <Image
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
          resizeMode="contain"
          source={figure}
          style={[styles.heroFigure, smallFigure && styles.heroFigureSmall]}
          testID={`${testID}-figure`}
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
              <Text tone="onRose" variant="etiqueta">
                {places}
              </Text>
              {placesChevron ? (
                <Chevron size={18} strokeWidth={1.7} testID="hero-places-chevron" tone="onRose" />
              ) : null}
            </View>
          ) : (
            <Text tone="onRose" variant="pastilla">
              {places}
            </Text>
          )}
        </View>
      )}
      <Text
        style={figure !== undefined && styles.heroText}
        tone="onRose"
        variant={figure === undefined ? "titulo-bloque" : "hora-tarjeta"}
      >
        {title}
      </Text>
      {detail === undefined ? null : (
        <View style={[styles.heroDetail, figure !== undefined && styles.heroText]}>
          {detailIcon === undefined ? null : (
            <Glyph color={colors.onEmphasis} name={detailIcon} size={16} strokeWidth={1.7} />
          )}
          <Text
            style={styles.heroDetailText}
            tone="onRose"
            variant={detailIcon === undefined && figure === undefined ? "cuerpo" : "compacto"}
          >
            {detail}
          </Text>
        </View>
      )}
      <HeroAttendees initials={attendees} />
      {places === undefined || !placesAtFoot ? null : (
        <View style={styles.heroFoot} testID="next-class-hero-foot">
          <Text style={styles.heroEyebrow} tone="onRose" variant="etiqueta">
            {places}
          </Text>
          {onPress === undefined ? null : (
            <Chevron size={18} strokeWidth={1.7} testID="hero-places-chevron" tone="onRose" />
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
        style={[styles.hero, smallFigure && styles.heroSmall]}
        testID={testID}
      >
        {content}
      </View>
    ) : (
      <Pressable
        accessibilityLabel={label}
        accessibilityRole="button"
        accessibilityState={selected ? { selected } : undefined}
        onPress={onPress}
        style={({ pressed }) => [
          styles.hero,
          smallFigure && styles.heroSmall,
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

/** Rows of classes on one white card with 100 dividers. */
export function ClassList({
  children,
  testID = "class-list",
}: {
  children: ReactNode;
  testID?: string;
}) {
  const rows = Children.toArray(children).filter(isValidElement);
  return (
    <View style={styles.list} testID={testID}>
      {rows.map((row, index) => (
        <Fragment key={row.key ?? index}>
          {index === 0 ? null : <View style={styles.divider} testID="class-list-divider" />}
          {row}
        </Fragment>
      ))}
    </View>
  );
}

/**
 * Any other class (kit `row` with its type; audit E30, E11): the class's
 * thumbnail, the hour in `titulo-lista`, the class and one quiet line, the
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
      <View style={styles.body}>
        {/* No numberOfLines: at a large text size «08:00» grows, never «08:…». */}
        <Text testID="class-row-time" tone={tone} variant="hora-lista">
          {time}
        </Text>
        <Text tone={tone} variant="compacto-600">
          {title}
        </Text>
        {detail === undefined ? null : (
          <Text numberOfLines={detailLines} tone={tone} variant="secundario">
            {detail}
          </Text>
        )}
        {noteUnderPlaces ? null : noteLine}
      </View>
      {end ??
        (places === undefined ? null : (
          <View style={styles.places} testID="class-row-places">
            <Text tone={tone} variant="compacto-600">
              {places}
            </Text>
            {noteLine}
          </View>
        ))}
      {/* The chosen row needs no way in: its panel already shows it (H01T). */}
      {onPress === undefined || selected ? null : (
        <Chevron flush={!tile} size={16} strokeWidth={1.5} tone="muted" />
      )}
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

/** Cancelled classes, folded at the end: «N canceladas por mínimo · Ver». */
export function CancelledFold({
  children,
  count,
  reason = "por mínimo",
  testID = "cancelled-fold",
}: {
  children: ReactNode;
  count: number;
  reason?: string;
  testID?: string;
}) {
  const [open, setOpen] = useState(false);
  if (count === 0) return null;
  const summary = [count, count === 1 ? "cancelada" : "canceladas", reason]
    .filter((part) => part !== "")
    .join(" ");
  return (
    <View style={styles.fold} testID={testID}>
      <Pressable
        accessibilityLabel={`${summary}, ${open ? "Ocultar" : "Ver"}`}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        onPress={() => setOpen((current) => !current)}
        style={styles.foldLine}
      >
        <Text variant="secundario">{summary}</Text>
        <Text variant="enlace">{open ? "Ocultar" : "Ver"}</Text>
      </Pressable>
      {open ? children : null}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: spacing.xxs, minWidth: 0 },
  divider: { backgroundColor: colors.hairline, height: 1 },
  fold: { gap: spacing.sm },
  foldLine: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 44,
    paddingHorizontal: spacing.xs,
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
  heroFigure: {
    height: 118 / 1.07,
    ...figureOnRose,
    position: "absolute",
    right: 0,
    top: 40,
    width: 118,
  },
  // E-D12a.
  heroFigureSmall: { height: 64 / 1.07, right: 10, top: 44, width: 64 },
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
  heroPlaces: { alignItems: "center", flexDirection: "row", gap: spacing.smd },
  heroTop: { flexDirection: "row", gap: spacing.sm, justifyContent: "space-between" },
  list: { ...surfaces.card, overflow: "hidden" },
  places: { alignItems: "flex-end" },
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
});
