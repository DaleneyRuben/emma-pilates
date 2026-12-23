import { formatTitleDate, useGetCurrentClientSubscription } from "@pilates/api-contracts";
import {
  Chevron,
  addCivilDays,
  NoticeRow,
  PrimaryButton,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { dayMonth, pauseDays } from "../subscription/freeze-window";

export type ApprovedFreeze = {
  startsOn: string;
  endsOn: string;
  /** The Plan's end, already moved by the Freeze. */
  planEndsOn: string | null;
};

/** The current Subscription's approved Freeze that has not ended yet, or null. */
export function useApprovedFreeze(
  fetcher: typeof globalThis.fetch,
  today: string,
): ApprovedFreeze | null {
  const subscription = useGetCurrentClientSubscription({ fetcher });
  const view = subscription.data?.status === 200 ? subscription.data.data : undefined;
  return approvedFreeze(view, today);
}

export function approvedFreeze(
  view:
    | {
        freeze?: { state: string; startsOn: string; endsOn: string } | null;
        subscription?: { endsOn: string } | null;
      }
    | undefined,
  today: string,
): ApprovedFreeze | null {
  const freeze = view?.freeze;
  if (freeze?.state !== "approved" || freeze.endsOn < today) return null;
  return {
    startsOn: freeze.startsOn,
    endsOn: freeze.endsOn,
    planEndsOn: view?.subscription?.endsOn ?? null,
  };
}

export function isFrozen(day: string, freeze: ApprovedFreeze | null): boolean {
  return freeze !== null && day >= freeze.startsOn && day <= freeze.endsOn;
}

/** «Viernes 20»: a day in a sentence or a title, without its month. */
export function weekdayAndDay(civil: string): string {
  return formatTitleDate(civil).split(" de ")[0] ?? civil;
}

/** «del vie 20 al dom 22 nov» or «hasta el dom 22 nov», for inside a sentence. */
function rangeInSentence(freeze: ApprovedFreeze): string {
  const range = pauseDays(freeze);
  return `${range.charAt(0).toLowerCase()}${range.slice(1)}`;
}

/** C03j: the line under the day strip that names the frozen days, on the kit's aviso strip. */
export function FrozenLegend({ freeze }: { freeze: ApprovedFreeze }) {
  return (
    <NoticeRow
      icon="lock"
      message={`Plan en pausa ${rangeInSentence(freeze)}`}
      testID="browse-frozen-legend"
    />
  );
}

/**
 * C1 B (owner 2026-11-19): a frozen day on Reservar explains the Freeze and
 * offers the first day she can book, instead of greyed-out classes. C03g
 * draws it as the screen's 600 hero (white link) with the
 * day she is back as the solid button under it; C03p has no button.
 */
export function FrozenDayCard({
  backOn,
  day,
  freeze,
  onOpenFreeze,
  onShowDay,
}: {
  /** The first day after the Freeze, when it lies inside the booking window. */
  backOn: string | null;
  day: string;
  freeze: ApprovedFreeze;
  onOpenFreeze: () => void;
  onShowDay: (day: string) => void;
}) {
  // 344p (owner 2026-12-19): no icon; the card starts with its title.
  // Round 2 (C03g, C03p): «Del vie 27 al dom 29 nov. Tu plan vence el sáb 27 feb.»
  const moved =
    freeze.planEndsOn === null ? "" : ` Tu plan vence el ${dayMonth(freeze.planEndsOn)}.`;
  return (
    <>
      <View style={styles.card} testID="browse-frozen-day">
        <Text accessibilityRole="header" tone="onRose" variant="titulo-seccion">
          {`${weekdayAndDay(day)}: plan en pausa`}
        </Text>
        <Text tone="onRose" variant="cuerpo">{`${pauseDays(freeze)}.${moved}`}</Text>
        <Pressable
          accessibilityLabel="Ver mi pausa"
          accessibilityRole="button"
          onPress={onOpenFreeze}
          style={styles.link}
        >
          <Text tone="onRose" variant="boton-chico">
            Ver mi pausa
          </Text>
          <Chevron size={16} strokeWidth={1.7} tone="onRose" />
        </Pressable>
      </View>
      {backOn === null ? null : (
        <PrimaryButton
          label={`Ver clases del ${weekdayAndDay(backOn).toLowerCase()}`}
          onPress={() => onShowDay(backOn)}
          testID="browse-frozen-back-on"
        />
      )}
    </>
  );
}

/** The day after the Freeze, when the booking window reaches it. */
export function dayBackFromFreeze(freeze: ApprovedFreeze, dates: readonly string[]): string | null {
  const back = addCivilDays(freeze.endsOn, 1);
  return dates.includes(back) ? back : null;
}

const styles = StyleSheet.create({
  card: {
    ...surfaces.emphasis,
    gap: spacing.sm,
    paddingBottom: spacing.sm,
    paddingHorizontal: spacing.xlSm,
    paddingTop: spacing.xlSm,
  },
  // C03g, C03p, C03w: at the right with its arrow, as on Inicio's card.
  link: {
    alignItems: "center",
    alignSelf: "flex-end",
    flexDirection: "row",
    gap: spacing.xxs,
    marginTop: spacing.xs,
    minHeight: 44,
  },
});
