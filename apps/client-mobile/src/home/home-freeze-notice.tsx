import { addCivilDays } from "@pilates/mobile-core";

import type { ApprovedFreeze } from "../booking/frozen-day";
import { pauseDays } from "../subscription/freeze-window";
import { HomeNotice } from "./home-notice";

/** How far ahead Inicio starts announcing an approved Freeze. */
const announceDays = 7;

/** An approved Freeze running today or starting within a week. */
export function freezeToAnnounce(
  freeze: ApprovedFreeze | null,
  today: string,
): ApprovedFreeze | null {
  if (freeze === null || freeze.endsOn < today) return null;
  return freeze.startsOn <= addCivilDays(today, announceDays) ? freeze : null;
}

/**
 * C1 C (owner 2026-11-19): «Plan en pausa» on Inicio with its days. Round 2
 * (C02g): the days are the whole message, without «No puedes reservar…»;
 * once it started, only until when (owner, 2026-12-22).
 */
export function HomeFreezeNotice({
  freeze,
  onOpen,
}: {
  freeze: ApprovedFreeze;
  onOpen: () => void;
}) {
  return (
    <HomeNotice
      eyebrow="Plan en pausa"
      lines={[]}
      link={{ label: "Ver mi pausa", onPress: onOpen, testID: "home-freeze-open" }}
      onPress={onOpen}
      testID="home-freeze-notice"
      title={pauseDays(freeze)}
    />
  );
}
