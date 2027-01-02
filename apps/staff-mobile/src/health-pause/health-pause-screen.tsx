import type { ClientHealthPausesDto } from "@pilates/api-contracts";
import {
  Bone,
  BoneList,
  NoticeRow,
  OutlinedButton,
  QueryFailure,
  spacing,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { StyleSheet, View } from "react-native";

import type { ChangeHealthPauseParams, HealthPauseParams } from "../navigation/staff-route-params";
import { useStaffRole } from "../staff-role";
import { HealthPauseForm } from "./health-pause-form";
import { PauseBackBar, PauseStep } from "./pause-parts";
import { pausedClientOf, type PauseNavigation, useClientHealthPauses } from "./use-health-pause";

/** E-C17e: both dates, the note and the button while her classes load. */
function FormBones() {
  return (
    <View
      accessibilityLabel="Cargando sus clases"
      accessibilityRole="progressbar"
      accessible
      style={styles.bones}
      testID="health-pause-loading"
    >
      <BoneList
        inset={0}
        row={() => (
          <View style={styles.boneRow}>
            <Bone height={12} width="38%" />
            <Bone height={16} width="52%" />
          </View>
        )}
        rows={2}
      />
      <Bone height={14} width="30%" />
      <Bone height={88} radius={14} width="100%" />
      <Bone height={52} radius={18} width="100%" />
    </View>
  );
}

/** E-C17b to E-C17d: why no pause can be given, and who can solve it. */
function Blocked({ list }: { list: ClientHealthPausesDto }) {
  const navigation = useNavigation<PauseNavigation>();
  const administrator = useStaffRole() === "administrator";
  const { blocker, observedPaymentId } = list;
  const message =
    blocker === "health_pause_no_classes_left"
      ? "No le quedan clases en este plan."
      : blocker === "health_pause_no_plan"
        ? "No tiene un plan pagado."
        : `Hay un pago por regularizar. ${administrator ? "Resuélvelo primero." : "Lo resuelve la administradora."}`;
  return (
    <View style={styles.blocked}>
      <NoticeRow icon="info" message={message} testID="health-pause-blocked" />
      {administrator && blocker === "health_pause_payment_observed" && observedPaymentId ? (
        <OutlinedButton
          label="Ver el pago"
          onPress={() =>
            navigation.navigate("PaymentsTab", {
              initial: false,
              params: { paymentId: observedPaymentId },
              screen: "ReviewPayment",
            })
          }
        />
      ) : null}
    </View>
  );
}

/** E-C17b to E-C18e «Pausa por salud»: giving a Client a pause for her health. */
export function HealthPauseScreen({ route }: { route: { params: HealthPauseParams } }) {
  const client = pausedClientOf(route.params);
  const navigation = useNavigation<PauseNavigation>();
  const { list, query } = useClientHealthPauses(client.clientId);
  return (
    <PauseStep>
      <PauseBackBar
        back={client.clientName}
        onBack={() => navigation.goBack()}
        title="Pausa por salud"
      />
      {query.isPending ? (
        <FormBones />
      ) : list === null ? (
        <QueryFailure label="No pudimos cargar sus clases." onRetry={() => void query.refetch()} />
      ) : list.blocker === null ? (
        <HealthPauseForm client={client} draft={route.params.draft} list={list} />
      ) : (
        <Blocked list={list} />
      )}
    </PauseStep>
  );
}

/** E-C22 «Cambiar pausa»: other dates, or another note, for one already given. */
export function ChangeHealthPauseScreen({ route }: { route: { params: ChangeHealthPauseParams } }) {
  const { draft, pauseId } = route.params;
  const client = pausedClientOf(route.params);
  const navigation = useNavigation<PauseNavigation>();
  const { list, query } = useClientHealthPauses(client.clientId);
  const pause = list?.pauses.find(({ id }) => id === pauseId);
  return (
    <PauseStep>
      <PauseBackBar
        back="Pausa por salud"
        onBack={() => navigation.goBack()}
        title="Cambiar pausa"
      />
      {query.isPending ? (
        <FormBones />
      ) : list === null || pause === undefined ? (
        <QueryFailure label="No pudimos cargar sus clases." onRetry={() => void query.refetch()} />
      ) : (
        // Another version starts the form again: its values and its version go together.
        <HealthPauseForm
          client={client}
          draft={draft}
          key={pause.version}
          list={list}
          pause={pause}
        />
      )}
    </PauseStep>
  );
}

const styles = StyleSheet.create({
  blocked: { gap: spacing.mdLg, paddingTop: spacing.md },
  boneRow: { gap: spacing.sm, paddingVertical: spacing.mdLg },
  bones: { gap: spacing.mdLg, paddingTop: spacing.md },
});
