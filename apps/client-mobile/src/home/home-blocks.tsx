import { spacing, TabletColumns } from "@pilates/mobile-core";
import type { ReactNode } from "react";

/** 02T: the iPad's two columns share the width 1.15 : 1. */
const iPadRatio = [1.15, 1] as const;

/**
 * Inicio's blocks in the order of its boards: one column on a phone (C02,
 * C02p); on a tablet with a next class, that class and the plan side by side,
 * and on an iPad (`wide`) the upcoming classes beside the shortcuts too.
 */
export function HomeBlocks({
  book,
  lead,
  pair,
  plan,
  planFirst,
  promotions,
  shortcuts,
  upcoming,
}: {
  book: ReactNode;
  lead: ReactNode;
  pair: "narrow" | "wide" | undefined;
  plan: ReactNode;
  /** C02f: the guest card comes before any promotion, and has no shortcuts. */
  planFirst: boolean;
  promotions: ReactNode;
  shortcuts: ReactNode;
  upcoming: ReactNode;
}) {
  if (pair === "narrow") {
    return (
      <>
        <TabletColumns left={lead} right={plan} testID="home-pair" />
        {book}
        {promotions}
        {upcoming}
        {shortcuts}
      </>
    );
  }
  if (pair === "wide") {
    return (
      <>
        <TabletColumns
          gap={spacing.xl}
          left={lead}
          ratio={iPadRatio}
          right={
            <>
              {plan}
              {book}
            </>
          }
          stackGap={spacing.md}
        />
        {promotions}
        {/* 19A: with no list beside them the shortcuts take the whole width. */}
        {upcoming === null ? (
          shortcuts
        ) : (
          <TabletColumns
            gap={spacing.xl}
            left={upcoming}
            ratio={iPadRatio}
            right={shortcuts}
            stackGap={spacing.md}
          />
        )}
      </>
    );
  }
  if (planFirst) {
    return (
      <>
        {lead}
        {plan}
        {promotions}
      </>
    );
  }
  // Redesign C02, C02p: the next class, the one solid button, the promotions
  // strip, then the plan.
  return (
    <>
      {lead}
      {book}
      {promotions}
      {plan}
      {shortcuts}
    </>
  );
}
