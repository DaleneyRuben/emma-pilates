import {
  type DayOffDto,
  getListOwnDaysOffQueryKey,
  useListOwnDaysOff,
} from "@pilates/api-contracts";
import { NoticeRow, SectionTitle, spacing, StatePill, Text } from "@pilates/mobile-core";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { RowCard } from "../ui/card-pieces";
import { dayOffDetail, dayOffRange, dayOffTags, rejectionNotice } from "./days-off-copy";

export const daysOffQueryKey = getListOwnDaysOffQueryKey();

/** Her coming days off (E-N05), refetched with the blocks. */
export function useOwnDaysOff() {
  const fetcher = useStaffFetcher();
  const query = useListOwnDaysOff({ fetcher, query: { refetchOnMount: "always" } });
  const items = query.data?.status === 200 ? query.data.data.items : null;
  return { failed: query.isError || (query.data !== undefined && items === null), items };
}

/**
 * The one notice over the list: «Pedido enviado» right after a request went
 * to administration (E-N11b), else the latest refusal's reason (E-N11d).
 */
export function DaysOffNotice({ items, sent }: { items: DayOffDto[] | null; sent: boolean }) {
  if (sent) {
    return (
      <NoticeRow
        bordered
        icon="clock"
        message="Te avisamos cuando administración responda."
        soft
        testID="days-off-sent"
        title="Pedido enviado"
      />
    );
  }
  const refusal = items === null ? null : rejectionNotice(items);
  return refusal === null ? null : (
    <NoticeRow bordered message={refusal} testID="days-off-refused" />
  );
}

/**
 * «Días libres» with its «Pedir días libres» link (E-N05, owner round 3 item
 * 1). The rows open nothing: no withdraw entry point (OQ-12 a).
 */
export function DaysOffSection({
  failed,
  items,
  onRequest,
}: {
  failed: boolean;
  items: DayOffDto[] | null;
  onRequest: () => void;
}) {
  return (
    <View>
      <SectionTitle
        action={{ label: "Pedir días libres", onPress: onRequest, testID: "days-off-request" }}
      >
        Días libres
      </SectionTitle>
      {failed ? (
        <NoticeRow danger message="No pudimos cargar tus días libres." />
      ) : (
        <RowCard testID="days-off-list">
          {(items ?? []).map((dayOff) => {
            const range = dayOffRange(dayOff.startsOn, dayOff.endsOn);
            const detail = dayOffDetail(dayOff);
            const tag = dayOffTags[dayOff.state];
            return (
              <View
                accessibilityLabel={`${range}, ${detail}, ${tag}`}
                accessible
                key={dayOff.dayOffId}
                style={styles.row}
              >
                <View style={styles.body}>
                  <Text numberOfLines={1} variant="titulo-fila">
                    {range}
                  </Text>
                  <Text numberOfLines={1} variant="secundario">
                    {detail}
                  </Text>
                </View>
                {/* Board N05: «Pendiente» solid, «Aprobado» and «Rechazado» outlined. */}
                <StatePill
                  style={styles.tag}
                  testID={`day-off-tag-${dayOff.dayOffId}`}
                  tone={dayOff.state === "pending" ? "solid" : "outline"}
                >
                  {tag}
                </StatePill>
              </View>
            );
          })}
        </RowCard>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  body: { flex: 1, gap: spacing.xxs, minWidth: 0 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  tag: { alignSelf: "center" },
});
