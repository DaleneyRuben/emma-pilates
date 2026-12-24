import { StateScreen } from "@pilates/mobile-core";
import { Fragment, useEffect, useEffectEvent, type ReactElement, type ReactNode } from "react";
import { BackHandler, StyleSheet, View } from "react-native";

import { bodyScroll, RowCard } from "../ui/card-pieces";
import { BackBar } from "../ui/back-bar";
import { FootColumnScrollView } from "../ui/foot-column";
import { useRootScreenLabel } from "../ui/previous-screen-label";
import { CenteredCard } from "./assistant-layout";

/**
 * The layout every sale result shares (E-P06, E-P07, E-P09b, E-D42): the back
 * link to the tab's root, the state, the sale's rows right under it with one line
 * between them (the «¿Te equivocaste?» row closes them), then the actions. `after` floats
 * over it: the sheet and the toast.
 */
export function SaleResultFrame({
  actions,
  after,
  cardEnd,
  note,
  onBack,
  rows,
  title,
}: {
  actions: ReactNode;
  after?: ReactNode;
  /** The card's last row (E-P06 «¿Te equivocaste?»), after one hairline. */
  cardEnd?: ReactElement | null;
  note?: string;
  /** To the tab's root (Clientas, or Hoy when the sale began there). */
  onBack: () => void;
  rows: ReactElement[];
  title: string;
}) {
  // E-P06, E-P07: the back link names where it returns, the tab's root
  // (Clientas, or Hoy when the sale began there), not «Elige un plan» under it.
  const root = useRootScreenLabel() ?? "Clientas";
  // The Android back button leaves for the root too instead of reopening the
  // spent plan list (MOB-074).
  const back = useEffectEvent(onBack);
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      back();
      return true;
    });
    return () => subscription.remove();
  }, []);
  // RowCard draws a hairline between its rows and the mistake row draws its
  // own, so the last row and it travel as one child: one hairline between.
  const last = rows.at(-1);
  const cardRows =
    cardEnd === undefined || cardEnd === null || last === undefined
      ? rows
      : [
          ...rows.slice(0, -1),
          <Fragment key="card-end">
            {last}
            {cardEnd}
          </Fragment>,
        ];
  return (
    <>
      {/* E-P06T, 15A: the back link keeps the edges of the centred result. */}
      <BackBar back={root} onBack={onBack} tabletWidth={520} />
      <CenteredCard maxWidth={520} reachesFoot style={styles.column}>
        <FootColumnScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
          <StateScreen
            discSize={56}
            icon="check"
            layout="result"
            note={note}
            testID="payment-done-result"
            title={title}
          />
          <RowCard joined testID="payment-done-rows">
            {cardRows}
          </RowCard>
          {/* Redesign (rule 27): the actions end the content, no footer panel. */}
          <View style={bodyScroll.end} testID="payment-done-actions">
            {actions}
          </View>
        </FootColumnScrollView>
      </CenteredCard>
      {after}
    </>
  );
}

const styles = StyleSheet.create({ column: { gap: 0 } });
