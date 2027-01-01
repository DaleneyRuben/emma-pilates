import type {
  AdministratorRosterBookingDto,
  AdministratorRosterWaitlistEntryDto,
} from "@pilates/api-contracts";
import {
  chipStyles,
  classFigureWhite,
  ClientFace,
  colors,
  EmphasisCard,
  Glyph,
  radii,
  spacing,
  StatePill,
  Text,
} from "@pilates/mobile-core";
import type { ReactNode } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { CardFigure } from "../ui/card-figure";
import { RowCard } from "../ui/card-pieces";
import { fullLabel } from "../ui/capacity-text";
import { personRowLine } from "../ui/person-row";

/** «9.ª clase», or «Primera clase» for her first (E-H12). */
export const classLine = (classNumber: number) =>
  classNumber <= 1 ? "Primera clase" : `${classNumber}.ª clase`;

/** OQ-17 (a): «1.ª en la lista», as «9.ª clase». */
export const waitlistLine = (position: number) => `${position}.ª en la lista`;

/**
 * The class's Rosa Emma hero (E-H12, H12T): when, the class (beside Horario on
 * a tablet, where the header does not name it), the Trainer and length, the
 * booked share «3/8» over «reservas» and its bar; «Llena» and «· 2 en
 * espera» on a full class (H12d).
 */
export function ClassRosterHero({
  booked,
  capacity,
  detail,
  eyebrow,
  figureOf,
  full,
  title,
  waitlistCount,
}: {
  booked: number;
  capacity: number;
  detail: string;
  eyebrow: string;
  /** The class whose drawing stands beside the count (E-H12, E-H12T); the boards of E-H13 draw none. */
  figureOf?: string;
  full: boolean;
  title?: string;
  waitlistCount: number;
}) {
  const share = Math.min(1, booked / Math.max(capacity, 1));
  return (
    <EmphasisCard eyebrow={eyebrow} note={detail} testID="class-roster-hero" title={title}>
      {full ? (
        <StatePill testID="class-roster-full" tone="onRose">
          {fullLabel}
        </StatePill>
      ) : null}
      <View style={styles.share}>
        <View style={styles.count}>
          <Text tone="onRose" variant="cifra-grande">{`${booked}/${capacity}`}</Text>
          <Text style={styles.of} tone="onRose" variant="valor">
            {waitlistCount > 0 ? `reservas · ${waitlistCount} en espera` : "reservas"}
          </Text>
        </View>
        {figureOf === undefined ? null : (
          <CardFigure source={classFigureWhite(figureOf)} testID="class-roster-figure" />
        )}
      </View>
      <View style={styles.track} testID="capacity-track">
        <View style={[styles.bar, { width: `${share * 100}%` }]} />
      </View>
    </EmphasisCard>
  );
}

/** E-H13, E-H13T: the day and the count on one line, then the class (a tablet) and who gives it. */
export function ClassSummaryHero({
  count,
  detail,
  eyebrow,
  title,
}: {
  count: string;
  detail: string;
  eyebrow: string;
  title?: string;
}) {
  return (
    <EmphasisCard
      lead={
        <View style={styles.summary}>
          <Text style={styles.summaryDay} tone="onRose" variant="etiqueta">
            {eyebrow}
          </Text>
          <Text tone="onRose" variant="etiqueta">
            {count}
          </Text>
        </View>
      }
      note={detail}
      testID="class-roster-hero"
      title={title}
    />
  );
}

/**
 * «Reservadas» (E-H12/H13): each Client with her class number. The Assistant
 * marks «Llegó» (the one button allowed in a row, §4) and opens her file from
 * her name; the Administrator and the Coordinator read «Llegó» / «Sin llegar».
 */
export function BookedRows({
  bookings,
  fetcher,
  marking,
  onArrival,
  onOpen,
}: {
  bookings: readonly AdministratorRosterBookingDto[];
  fetcher: typeof globalThis.fetch;
  /** Only the Assistant marks arrivals; without it the tags are read-only. */
  marking: boolean;
  onArrival: (booking: AdministratorRosterBookingDto) => void;
  onOpen?: (booking: AdministratorRosterBookingDto) => void;
}) {
  if (bookings.length === 0) {
    return (
      <RowCard label="Reservadas">
        <View style={styles.emptyRow}>
          <Text variant="cuerpo">Sin reservas</Text>
        </View>
      </RowCard>
    );
  }
  return (
    <RowCard inset={personRowLine} label="Reservadas">
      {bookings.map((booking) => {
        const arrived = (booking.arrivedAt ?? null) !== null;
        return (
          <View
            key={booking.bookingId}
            style={styles.row}
            testID={`class-roster-booking-${booking.bookingId}`}
          >
            <Person
              detail={classLine(booking.classNumber)}
              face={
                <ClientFace
                  fetcher={fetcher}
                  name={booking.clientName}
                  photo={booking.clientPhoto}
                  size={40}
                />
              }
              name={booking.clientName}
              onPress={onOpen === undefined ? undefined : () => onOpen(booking)}
            />
            {marking ? (
              <ArrivalToggle
                arrived={arrived}
                name={booking.clientName}
                onPress={() => onArrival(booking)}
              />
            ) : arrived ? (
              <StatePill style={styles.arrived} tone="soft">
                Llegó
              </StatePill>
            ) : (
              <Text variant="secundario">Sin llegar</Text>
            )}
          </View>
        );
      })}
    </RowCard>
  );
}

/** «Lista de espera» (E-H12d/H13): her place; nothing while empty (tester OBS6). */
export function WaitlistRows({
  counted = false,
  entries,
  fetcher,
}: {
  /** The Administrator's label says how many wait (E-H13). */
  counted?: boolean;
  entries: readonly AdministratorRosterWaitlistEntryDto[];
  fetcher: typeof globalThis.fetch;
}) {
  if (entries.length === 0) return null;
  return (
    <RowCard
      inset={personRowLine}
      label={counted ? `Lista de espera · ${entries.length}` : "Lista de espera"}
    >
      {[...entries]
        .sort((a, b) => a.position - b.position)
        .map((entry) => (
          <View
            key={entry.waitlistEntryId}
            style={styles.row}
            testID={`class-roster-waitlist-${entry.waitlistEntryId}`}
          >
            <Person
              detail={waitlistLine(entry.position)}
              face={
                <ClientFace
                  fetcher={fetcher}
                  name={entry.clientName}
                  photo={entry.clientPhoto}
                  size={40}
                />
              }
              name={entry.clientName}
            />
          </View>
        ))}
    </RowCard>
  );
}

function Person({
  detail,
  face,
  name,
  onPress,
}: {
  detail: string;
  face: ReactNode;
  name: string;
  onPress?: () => void;
}) {
  const body = (
    <>
      {face}
      <View style={styles.body}>
        {/* R11: a name that opens her file is in the links' rose. */}
        <Text numberOfLines={1} tone={onPress === undefined ? "ink" : "link"} variant="titulo-fila">
          {name}
        </Text>
        <Text numberOfLines={1} variant="secundario">
          {detail}
        </Text>
      </View>
    </>
  );
  if (onPress === undefined) return <View style={styles.person}>{body}</View>;
  return (
    <Pressable
      accessibilityLabel={`Ver clienta ${name}`}
      accessibilityRole="button"
      onPress={onPress}
      style={({ pressed }) => [styles.person, pressed && styles.pressed]}
    >
      {body}
    </Pressable>
  );
}

/** H12/H12a: the outline «Llegó», filled with a check once she arrived; a tap takes it back. */
function ArrivalToggle({
  arrived,
  name,
  onPress,
}: {
  arrived: boolean;
  name: string;
  onPress: () => void;
}) {
  return (
    <Pressable
      accessibilityLabel={`${name}: Llegó`}
      accessibilityRole="button"
      accessibilityState={{ selected: arrived }}
      onPress={onPress}
      style={[chipStyles.box, arrived && chipStyles.boxSelected, styles.toggle]}
    >
      {arrived ? <Glyph color={colors.white} name="check" size={16} strokeWidth={1.8} /> : null}
      <Text tone={arrived ? "onDark" : "ink"} variant="boton-chico">
        Llegó
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  // R05: level with the name beside it.
  arrived: { alignSelf: "center" },
  summary: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.sm,
    justifyContent: "space-between",
  },
  summaryDay: { flex: 1, minWidth: 0 },
  bar: { backgroundColor: colors.onEmphasis, height: "100%" },
  body: { flex: 1, gap: spacing.xxs },
  count: {
    alignItems: "baseline",
    flexDirection: "row",
    flexShrink: 1,
    flexWrap: "wrap",
    gap: spacing.smLg,
  },
  emptyRow: { paddingVertical: spacing.mdLg },
  of: { flexShrink: 1 },
  person: { alignItems: "center", flex: 1, flexDirection: "row", gap: spacing.smLg },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.smLg,
    minHeight: 56,
    paddingVertical: spacing.smd,
  },
  share: { alignItems: "flex-end", flexDirection: "row", gap: spacing.sm },
  toggle: {
    alignItems: "center",
    borderRadius: radii.pill,
    borderWidth: 1,
    flexDirection: "row",
    gap: spacing.xs,
    justifyContent: "center",
    minHeight: 44,
    minWidth: 84,
    paddingHorizontal: spacing.md,
  },
  track: {
    backgroundColor: colors.secondaryTint,
    borderRadius: spacing.xs,
    height: spacing.sm,
    marginTop: spacing.sm,
    overflow: "hidden",
  },
});
