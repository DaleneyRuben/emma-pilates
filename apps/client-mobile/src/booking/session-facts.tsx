import { colors, spacing, StaffFace, surfaces, Text, useMountedAt } from "@pilates/mobile-core";
import { formatDateTime, staffRoleLabel, type StaffGenderCode } from "@pilates/api-contracts";
import { Fragment, type ReactNode } from "react";
import { StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { placesWords } from "./session-row";

type Detail = {
  availableSeats: number;
  branch: { name: string };
  capacity: number;
  startsAt: string;
  trainerName: string;
  trainerPhoto: { imageAssetId: string } | null;
  /** FIX-081: «Instructora» or «Instructor»; feminine from an older API. */
  trainerGender?: StaffGenderCode;
};

/** The places a Client sees (owner decisions 3 and 6, C04): «5 lugares», «1 lugar» or «Llena». */
function placesLabel(availableSeats: number, _capacity: number, full: boolean) {
  return placesWords(full ? 0 : availableSeats);
}

type Fact = { key: string; label: string; value?: ReactNode };

function FactRow({ fact }: { fact: Fact }) {
  return (
    <View
      style={[styles.row, fact.key === "trainer" && styles.trainerRow]}
      testID={`session-fact-${fact.key}`}
    >
      {/* «Te avisamos si se libera un lugar» says itself across the row. */}
      <Text style={styles.label} variant={fact.value === undefined ? "titulo-fila" : "cuerpo"}>
        {fact.label}
      </Text>
      {typeof fact.value === "string" ? (
        <Text style={styles.value} variant="titulo-fila">
          {fact.value}
        </Text>
      ) : (
        fact.value
      )}
    </View>
  );
}

/** Her 36 px face (FIX-041, follow-up 242), or her initials while she has none. */
function Trainer({ name, photo }: { name: string; photo: Detail["trainerPhoto"] }) {
  const fetcher = useClientFetcher();
  return (
    <View style={styles.trainer}>
      <StaffFace fetcher={fetcher} name={name} photo={photo} size={36} />
      <Text style={styles.value} variant="titulo-fila">
        {name}
      </Text>
    </View>
  );
}

/**
 * C4 A's facts on a white card (C04): the Trainer, the Branch, the free places, and when the
 * free cancellation ends (or, for a full class, that a freed place is
 * announced). A limit already past, or unknown, leaves its row out.
 */
export function SessionFacts({
  cancellationWindowMinutes,
  detail,
  full,
  waitlistOpen = true,
}: {
  cancellationWindowMinutes: number | undefined;
  detail: Detail;
  full: boolean;
  /** E4: once the waitlist closes, a full class promises no notice. */
  waitlistOpen?: boolean;
}) {
  const mountedAt = useMountedAt();
  const deadline =
    cancellationWindowMinutes === undefined
      ? undefined
      : new Date(new Date(detail.startsAt).getTime() - cancellationWindowMinutes * 60_000);
  const lastRow: Fact | null = full
    ? waitlistOpen
      ? { key: "waitlist", label: "Te avisamos si se libera un lugar" }
      : null
    : deadline === undefined || deadline.getTime() <= mountedAt
      ? null
      : { key: "cancel", label: "Cancelas gratis hasta", value: formatDateTime(deadline) };
  const facts: Fact[] = [
    {
      key: "trainer",
      label: staffRoleLabel("trainer", detail.trainerGender),
      value: <Trainer name={detail.trainerName} photo={detail.trainerPhoto} />,
    },
    { key: "branch", label: "Sucursal", value: detail.branch.name },
    {
      key: "places",
      label: "Lugares",
      value: placesLabel(detail.availableSeats, detail.capacity, full),
    },
    ...(lastRow === null ? [] : [lastRow]),
  ];
  return (
    <View style={styles.table} testID="session-facts">
      {facts.map((fact, index) => (
        <Fragment key={fact.key}>
          {index === 0 ? null : <View style={styles.hairline} />}
          <FactRow fact={fact} />
        </Fragment>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  hairline: { backgroundColor: colors.hairline, height: 1 },
  // Audit 8: the label yields room so a long value («jue 3 dic · 06:30») wraps, never cut.
  label: { flexShrink: 1, minWidth: 96 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    justifyContent: "space-between",
    minHeight: 48,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  table: { ...surfaces.card, overflow: "hidden" },
  trainer: { alignItems: "center", flexDirection: "row", flexShrink: 1, gap: spacing.sm },
  trainerRow: { paddingVertical: spacing.smLg },
  value: { flex: 1, textAlign: "right" },
});
