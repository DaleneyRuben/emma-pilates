import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { Chevron } from "./chevron";
import { Text } from "./text";
import { colors, spacing } from "./tokens";

const weekdays = ["dom", "lun", "mar", "mié", "jue", "vie", "sáb"];
const months = [
  "enero",
  "febrero",
  "marzo",
  "abril",
  "mayo",
  "junio",
  "julio",
  "agosto",
  "septiembre",
  "octubre",
  "noviembre",
  "diciembre",
];
const header = ["L", "M", "M", "J", "V", "S", "D"];

const pad = (value: number) => String(value).padStart(2, "0");

function shiftMonth(month: string, by: number): string {
  const [year, index] = month.split("-").map(Number);
  const date = new Date(Date.UTC(year, index - 1 + by, 1));
  return `${date.getUTCFullYear()}-${pad(date.getUTCMonth() + 1)}`;
}

function monthDays(month: string): { blanks: number; days: string[] } {
  const [year, index] = month.split("-").map(Number);
  const first = new Date(Date.UTC(year, index - 1, 1));
  const count = new Date(Date.UTC(year, index, 0)).getUTCDate();
  const days = Array.from({ length: count }, (_, day) => `${month}-${pad(day + 1)}`);
  return { blanks: (first.getUTCDay() + 6) % 7, days };
}

function dayLabel(day: string): string {
  const date = new Date(`${day}T12:00:00.000Z`);
  return `${weekdays[date.getUTCDay()]} ${date.getUTCDate()} de ${months[date.getUTCMonth()]}`;
}

type Place = "single" | "start" | "end" | "inside" | null;

function placeIn(day: string, start: string | null, end: string | null): Place {
  if (start === null) return null;
  if (end === null || start === end) return day === start ? "single" : null;
  if (day === start) return "start";
  if (day === end) return "end";
  return day > start && day < end ? "inside" : null;
}

/**
 * DES-015 (follow-up 259): a month calendar, Monday first, with ‹ › between
 * `firstMonth` and `lastMonth` ("YYYY-MM"). It draws the range from
 * `rangeStart` to `rangeEnd` and strikes the days `isOff` names, never
 * dimmed; they stay tappable so the screen can say why. Days are civil dates
 * ("YYYY-MM-DD"). The month is `titulo-seccion`, the weekday initials
 * `pastilla` and the days `cuerpo`, a chosen one `titulo-fila`. Small text: put the
 * calendar on a white card, never straight on the 100 screen.
 */
export function Calendar({
  firstMonth,
  initialMonth = firstMonth,
  isOff,
  lastMonth,
  onPressDay,
  rangeEnd,
  rangeStart,
  today,
}: {
  firstMonth: string;
  /** The month it opens on, when that is not the first one allowed. */
  initialMonth?: string;
  isOff: (day: string) => boolean;
  lastMonth: string;
  onPressDay: (day: string) => void;
  rangeEnd: string | null;
  rangeStart: string | null;
  today: string;
}) {
  const [month, setMonth] = useState(initialMonth);
  const { blanks, days } = monthDays(month);
  // Each week is its own row of 7 cells sharing the width equally, so no
  // rounding can push a day to the next line (test session, iPhone 17).
  const cells: (string | null)[] = [...Array.from({ length: blanks }, () => null), ...days];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks = Array.from({ length: cells.length / 7 }, (_, week) =>
    cells.slice(week * 7, week * 7 + 7),
  );
  const [year, index] = month.split("-").map(Number);
  const title = `${months[index - 1].charAt(0).toUpperCase()}${months[index - 1].slice(1)} ${year}`;
  const canGoBack = month > firstMonth;
  const canGoForward = month < lastMonth;

  return (
    <View style={styles.calendar} testID="calendar">
      <View style={styles.monthBar}>
        <Pressable
          accessibilityLabel="Mes anterior"
          accessibilityRole="button"
          accessibilityState={{ disabled: !canGoBack }}
          disabled={!canGoBack}
          hitSlop={4}
          onPress={() => setMonth(shiftMonth(month, -1))}
          style={[styles.arrow, !canGoBack && styles.arrowOff]}
        >
          <View style={styles.flip}>
            <Chevron size={20} testID="calendar-previous" tone="link" />
          </View>
        </Pressable>
        <Text accessibilityRole="header" variant="titulo-seccion">
          {title}
        </Text>
        <Pressable
          accessibilityLabel="Mes siguiente"
          accessibilityRole="button"
          accessibilityState={{ disabled: !canGoForward }}
          disabled={!canGoForward}
          hitSlop={4}
          onPress={() => setMonth(shiftMonth(month, 1))}
          style={[styles.arrow, !canGoForward && styles.arrowOff]}
        >
          <Chevron size={20} testID="calendar-next" tone="link" />
        </Pressable>
      </View>
      {/* The day buttons name their weekday; the letters are only visual. */}
      <View
        accessibilityElementsHidden
        importantForAccessibility="no-hide-descendants"
        style={styles.week}
      >
        {header.map((letter, column) => (
          <Text key={column} style={styles.weekday} variant="pastilla">
            {letter}
          </Text>
        ))}
      </View>
      <View style={styles.grid} testID="calendar-grid">
        {weeks.map((week, weekIndex) => (
          <View key={`week-${weekIndex}`} style={styles.weekRow} testID="calendar-week">
            {week.map((day, column) => {
              if (day === null) {
                return (
                  <View
                    key={`blank-${weekIndex}-${column}`}
                    style={styles.cell}
                    testID={weekIndex === 0 ? "calendar-blank" : "calendar-blank-end"}
                  />
                );
              }
              const off = isOff(day);
              const place = placeIn(day, rangeStart, rangeEnd);
              const filled = place === "single" || place === "start" || place === "end";
              const label = `${dayLabel(day)}${day === today ? ", hoy" : ""}${off ? ", no disponible" : ""}`;
              return (
                <Pressable
                  accessibilityLabel={label}
                  accessibilityRole="button"
                  accessibilityState={{ selected: place !== null }}
                  key={day}
                  onPress={() => onPressDay(day)}
                  style={styles.cell}
                  testID={`calendar-day-${day}`}
                >
                  {place === "inside" ? (
                    <View style={[styles.band, styles.bandInside]} testID="calendar-band" />
                  ) : null}
                  {place === "start" || place === "end" ? (
                    <View
                      style={[styles.band, place === "start" ? styles.bandStart : styles.bandEnd]}
                      testID="calendar-band-half"
                    />
                  ) : null}
                  {/* Item 12 (owner, Android tablet): today picked kept its ring and lost its
                      white digit. Selected wins: the ring is reset to 0 and the circle is a
                      fresh view whenever its state changes. */}
                  <View
                    key={filled ? "filled" : day === today ? "today" : "plain"}
                    style={[
                      styles.dot,
                      day === today && !filled && styles.today,
                      filled && styles.filled,
                    ]}
                    testID="calendar-dot"
                  >
                    <Text
                      strike={off}
                      tone={filled ? "onDark" : "ink"}
                      variant={filled ? "titulo-fila" : "cuerpo"}
                    >
                      {String(Number(day.slice(8)))}
                    </Text>
                  </View>
                </Pressable>
              );
            })}
          </View>
        ))}
      </View>
    </View>
  );
}

// The circles stand 1 pt past their 42 pt week, over and under.
const cellHeight = 42;
const dotSize = 44;

const styles = StyleSheet.create({
  // Bare on the card, as every calendar board draws it.
  arrow: {
    alignItems: "center",
    height: 44,
    justifyContent: "center",
    // Said here too: Android keeps a style that no style resets (AFT-043).
    opacity: 1,
    width: 44,
  },
  // As every button that cannot be pressed.
  arrowOff: { opacity: 0.4 },
  // C12i, 12Ti: Marfil between two thin lines, from the middle of the first
  // circle to the middle of the last; the circles stand 1 pt past it.
  band: {
    backgroundColor: colors.surfaceSubtle,
    bottom: 0,
    position: "absolute",
    top: 0,
  },
  bandEnd: { left: 0, right: "50%" },
  bandInside: {
    borderBottomWidth: 1,
    borderColor: colors.hairline,
    borderTopWidth: 1,
    left: 0,
    right: 0,
  },
  bandStart: { left: "50%", right: 0 },
  calendar: { alignSelf: "stretch" },
  cell: {
    alignItems: "center",
    height: cellHeight,
    justifyContent: "center",
    flex: 1,
  },
  // Half the side, not radii.pill: Android drew the filled end square.
  dot: {
    alignItems: "center",
    borderRadius: dotSize / 2,
    height: dotSize,
    overflow: "hidden",
    justifyContent: "center",
    width: dotSize,
  },
  filled: { backgroundColor: colors.primary, borderColor: "transparent", borderWidth: 0 },
  flip: { transform: [{ rotate: "180deg" }] },
  grid: { alignSelf: "stretch" },
  monthBar: { alignItems: "center", flexDirection: "row", justifyContent: "space-between" },
  today: { borderColor: colors.text, borderWidth: 1.5 },
  week: { alignSelf: "stretch", flexDirection: "row", marginBottom: spacing.xs },
  weekRow: { alignSelf: "stretch", flexDirection: "row" },
  weekday: { flex: 1, textAlign: "center" },
});
