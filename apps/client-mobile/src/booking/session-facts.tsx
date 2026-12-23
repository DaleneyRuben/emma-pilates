import { colors, spacing, surfaces, Text } from "@pilates/mobile-core";
import { formatDateTime, staffRoleLabel, type StaffGenderCode } from "@pilates/api-contracts";
import { Fragment, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { cancelUntilLead, lateCancelCost, planReturnEnd } from "./cancellation-deadline";
import { placesWords } from "./session-row";
import { useHasPassed } from "./use-has-passed";

type Detail = {
  availableSeats: number;
  branch: { name: string };
  capacity: number;
  startsAt: string;
  trainerName: string;
  /** FIX-081: «Instructora» or «Instructor»; feminine from an older API. */
  trainerGender?: StaffGenderCode;
};

/** The places a Client sees (owner decisions 3 and 6, C04): «5 lugares», «1 lugar» or «Llena». */
function placesLabel(availableSeats: number, _capacity: number, full: boolean) {
  return placesWords(full ? 0 : availableSeats);
}

type Fact = {
  key: string;
  label: string;
  value?: ReactNode;
  /** Follow-up 334 (C04z): the value stays on one line; the label wraps instead. */
  oneLine?: boolean;
  /** Idea 18: the row is one sentence, in the values' weight. */
  strong?: boolean;
};

function FactRow({ fact }: { fact: Fact }) {
  return (
    <View style={styles.row} testID={`session-fact-${fact.key}`}>
      <Text style={styles.label} variant={fact.strong === true ? "compacto-600" : "compacto"}>
        {fact.label}
      </Text>
      {typeof fact.value === "string" ? (
        <Text
          numberOfLines={fact.oneLine === true ? 1 : undefined}
          style={fact.oneLine === true ? styles.oneLineValue : styles.value}
          variant="compacto-600"
        >
          {fact.value}
        </Text>
      ) : (
        fact.value
      )}
    </View>
  );
}

/** Her name alone (redesign batch 3, audit row 11): no face beside it. */
function Trainer({ name }: { name: string }) {
  return (
    <Text style={styles.value} testID="session-trainer-name" variant="compacto-600">
      {name}
    </Text>
  );
}

/**
 * C4 A's facts between lines (C04): the Trainer, the Branch, the free places, and until
 * when a cancellation returns the class to the plan (M12). A full class has no such row
 * and no waitlist promise either (round 2, C04b–C04h). Past that limit the row says what a
 * cancel costs (idea 18), also in a full class she booked; once the class starts, or
 * with the limit unknown, it is left out.
 */
export function SessionFacts({
  aboveCard = false,
  booked = false,
  canBook = false,
  cancellationWindowMinutes,
  detail,
  full,
  guest = false,
  hideBranch = false,
  paidPlan,
}: {
  /** C04z3 (344u): right over a closed card, whose border is their closing line. */
  aboveCard?: boolean;
  /** This class is one of her bookings. */
  booked?: boolean;
  /** Her plan or Guest Pass has a class for it: without one there is none to lose. */
  canBook?: boolean;
  cancellationWindowMinutes: number | undefined;
  detail: Detail;
  full: boolean;
  /** The class is, or would be, the one of her Guest Pass. */
  guest?: boolean;
  /** 03Tr/04Tz: beside Reservar's list the band's pill already names the Branch. */
  hideBranch?: boolean;
  /**
   * AFT-016: a guest or a client without a Plan has no plan to return a class
   * to. Unknown (her plan is not read yet, or failed): no deadline row.
   */
  paidPlan: boolean | undefined;
}) {
  const deadline =
    cancellationWindowMinutes === undefined
      ? undefined
      : planReturnEnd(detail.startsAt, cancellationWindowMinutes);
  const late = useHasPassed(deadline?.getTime());
  const started = useHasPassed(new Date(detail.startsAt).getTime());
  const cancelRow = (): Fact | null => {
    if (deadline === undefined || paidPlan === undefined || started) return null;
    if (late) {
      return booked || (canBook && !full)
        ? { key: "cancel", label: lateCancelCost(guest), strong: true }
        : null;
    }
    // OQ-1 (a): the M12 wording everywhere, never «gratis».
    return full
      ? null
      : {
          key: "cancel",
          label: cancelUntilLead(paidPlan),
          oneLine: true,
          value: formatDateTime(deadline),
        };
  };
  const lastRow = cancelRow();
  const facts: Fact[] = [
    {
      key: "trainer",
      label: staffRoleLabel("trainer", detail.trainerGender),
      value: <Trainer name={detail.trainerName} />,
    },
    ...(hideBranch ? [] : [{ key: "branch", label: "Sucursal", value: detail.branch.name }]),
    {
      key: "places",
      label: "Lugares",
      value: placesLabel(detail.availableSeats, detail.capacity, full),
    },
    ...(lastRow === null ? [] : [lastRow]),
  ];
  return (
    <View style={[styles.table, aboveCard && styles.aboveCard]} testID="session-facts">
      {facts.map((fact, index) => (
        <Fragment key={fact.key}>
          {index === 0 ? null : <View style={styles.hairline} testID="session-fact-divider" />}
          <FactRow fact={fact} />
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  aboveCard: { borderBottomWidth: 0 },
  hairline: { backgroundColor: colors.hairline, height: 1 },
  // Audit 8: the label yields room so a long value («jue 3 dic · 06:30») wraps, never cut.
  label: { flexShrink: 1, minWidth: 96 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    // C04 (1.7.0): flush with the lines, 11 above and below.
    paddingHorizontal: 0,
    paddingVertical: 11,
  },
  table: { ...surfaces.card, overflow: "hidden" },
  oneLineValue: { flexShrink: 0, textAlign: "right" },
  value: { flex: 1, textAlign: "right" },
});
