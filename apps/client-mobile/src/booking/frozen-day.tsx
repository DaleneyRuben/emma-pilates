import { formatTitleDate, useGetCurrentClientSubscription } from "@pilates/api-contracts";
import {
  addCivilDays,
  colors,
  Glyph,
  NoticeRow,
  PrimaryButton,
  spacing,
  surfaces,
  Text,
} from "@pilates/mobile-core";
import { Pressable, StyleSheet, View } from "react-native";

import { dayMonth, freezeRange } from "../subscription/freeze-window";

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

/** «del vie 20 al dom 22 nov», for inside a sentence. */
function rangeInSentence(freeze: ApprovedFreeze): string {
  const range = freezeRange(freeze.startsOn, freeze.endsOn);
  return `${range.charAt(0).toLowerCase()}${range.slice(1)}`;
}

/** C03j: the line under the day strip that names the frozen days, on the kit's aviso strip. */
export function FrozenLegend({ freeze }: { freeze: ApprovedFreeze }) {
  return (
    <NoticeRow
      icon="lock"
      message={`Plan congelado ${rangeInSentence(freeze)}`}
      testID="browse-frozen-legend"
    />
  );
}

/**
 * C1 B (owner 2026-11-19): a frozen day on Reservar explains the Freeze and
 * offers the first day she can book, instead of greyed-out classes. C03g
 * draws it as the screen's 600 hero (snowflake disc, white link) with the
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
  // Round 2 (C03g, C03p): «Del vie 27 al dom 29 nov. Tu plan vence el sáb 27 feb.»
  const moved =
    freeze.planEndsOn === null ? "" : ` Tu plan vence el ${dayMonth(freeze.planEndsOn)}.`;
  return (
    <>
      <View style={styles.card} testID="browse-frozen-day">
        <View style={styles.disc} testID="browse-frozen-disc">
          <Glyph color={colors.primary} name="snowflake" size={22} strokeWidth={1.7} />
        </View>
        <Text
          accessibilityRole="header"
          style={styles.title}
          tone="onDark"
          variant="titulo-seccion"
        >
          {`${weekdayAndDay(day)}: plan congelado`}
        </Text>
        <Text
          tone="onDark"
          variant="cuerpo"
        >{`${freezeRange(freeze.startsOn, freeze.endsOn)}.${moved}`}</Text>
        <Pressable
          accessibilityLabel="Ver mi congelamiento"
          accessibilityRole="button"
          onPress={onOpenFreeze}
          style={styles.link}
        >
          <Text tone="onDark" variant="enlace">
            Ver mi congelamiento
          </Text>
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
    paddingBottom: spacing.smLg,
    paddingHorizontal: spacing.xlSm,
    paddingTop: spacing.xlSm,
  },
  disc: {
    alignItems: "center",
    backgroundColor: colors.card,
    borderRadius: 22,
    height: 44,
    justifyContent: "center",
    width: 44,
  },
  link: { alignSelf: "flex-start", justifyContent: "center", minHeight: 44 },
  title: { marginTop: spacing.xs },
});
