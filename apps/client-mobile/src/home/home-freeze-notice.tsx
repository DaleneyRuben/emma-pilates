import { addCivilDays } from "@pilates/mobile-core";

import type { ApprovedFreeze } from "../booking/frozen-day";
import { freezeRange } from "../subscription/freeze-window";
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
 * C1 C (owner 2026-11-19): «Plan congelado» on Inicio with its days. Round 2
 * (C02g): the range is the whole message, without «No puedes reservar…».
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
      eyebrow="Plan congelado"
      lines={[]}
      link={{ label: "Ver mi congelamiento", onPress: onOpen, testID: "home-freeze-open" }}
      onPress={onOpen}
      testID="home-freeze-notice"
      title={freezeRange(freeze.startsOn, freeze.endsOn)}
    />
  );
}
