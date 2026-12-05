import { PrimaryButton, StateScreen } from "@pilates/mobile-core";
import { useEffect, useEffectEvent } from "react";
import { BackHandler, StyleSheet, View } from "react-native";

import { bodyScroll, RowCard } from "../ui/card-pieces";
import { BackBar } from "../ui/back-bar";
import { useRootScreenLabel } from "../ui/previous-screen-label";
import { ValueRow } from "../ui/value-row";
import { CenteredCard } from "./assistant-layout";
import { FootColumnScrollView } from "../ui/foot-column";

/**
 * S10 «¡Pago registrado!» and «Comprobante enviado» (E-P06, E-P07): the state
 * card, the sale's rows on their own card, and «Volver a Clientas» in the
 * white footer. The band's back arrow takes the same way out.
 */
export function PaymentDone({
  amount,
  classes,
  endsOn,
  firstName,
  kind,
  onBack,
  scheduled,
  startsOn,
}: {
  amount: string;
  classes: string;
  endsOn?: string;
  firstName: string;
  kind: "cash" | "transfer";
  onBack: () => void;
  /** A renewal starts later instead of at once. */
  scheduled: boolean;
  /** The scheduled Plan's first day, «20 de octubre». */
  startsOn?: string;
}) {
  const cash = kind === "cash";
  // E-P06, E-P07: the back link names where it returns, the tab's root
  // (Clientas, or Hoy when the sale began there), not «Elige un plan» under it.
  const root = useRootScreenLabel() ?? "Clientas";
  // The only way on is «Volver a <root>»: the Android back button takes it
  // too instead of reopening the spent plan list (MOB-074).
  const back = useEffectEvent(onBack);
  useEffect(() => {
    const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
      back();
      return true;
    });
    return () => subscription.remove();
  }, []);
  const note = cash
    ? scheduled
      ? `El plan de ${firstName} queda programado y el efectivo entró en la caja de hoy.`
      : `El plan de ${firstName} ya está activo y el efectivo entró en la caja de hoy.`
    : scheduled && startsOn !== undefined
      ? `Administración lo revisa y programa el plan siguiente de ${firstName}, que empieza el ${startsOn}. No entra en la caja de hoy.`
      : `Administración lo revisa y activa el plan de ${firstName}. No entra en la caja de hoy.`;
  return (
    <>
      {/* E-P06T: the back link spans the screen at the gutter; the result is centred. */}
      <BackBar back={root} onBack={onBack} />
      <CenteredCard maxWidth={520} reachesFoot style={styles.column}>
        <FootColumnScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
          <StateScreen
            discSize={56}
            icon="check"
            layout="result"
            note={note}
            testID="payment-done-result"
            title={cash ? "¡Pago registrado!" : "Comprobante enviado"}
          />
          <RowCard>
            <ValueRow label="Plan" value={classes} />
            {scheduled && startsOn !== undefined ? (
              <ValueRow label="Empieza" value={startsOn} />
            ) : null}
            <ValueRow
              label={cash ? "Cobrado en efectivo" : "Transferencia por QR"}
              value={amount}
            />
            {cash ? (
              endsOn === undefined ? null : (
                <ValueRow label="Vence" value={endsOn} />
              )
            ) : (
              <ValueRow label="Estado" value="En revisión" />
            )}
          </RowCard>
          {/* Redesign (rule 27): the actions end the content, no footer panel. */}
          <View style={bodyScroll.end} testID="payment-done-actions">
            <PrimaryButton
              label={`Volver a ${root}`}
              onPress={onBack}
              testID="cash-back-to-client"
            />
          </View>
        </FootColumnScrollView>
      </CenteredCard>
    </>
  );
}

const styles = StyleSheet.create({ column: { gap: 0 } });
