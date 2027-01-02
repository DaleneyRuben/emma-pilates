import {
  endHealthPause,
  type HealthPauseDto,
  type HealthPausePreviewDto,
  previewHealthPauseChange,
} from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  BrandToast,
  bookingClosure,
  ConfirmationSheet,
  LoadingState,
  OutlinedButton,
  PrimaryButton,
  QueryFailure,
  spacing,
  Text,
  useMobileIdentity,
  useStudioRules,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { firstNameOf } from "../coordinator/contact-list-copy";
import type { HealthPauseDetailParams, PausedClient } from "../navigation/staff-route-params";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { bodyScroll, RowCard } from "../ui/card-pieces";
import { FootColumnScrollView } from "../ui/foot-column";
import { ValueRow } from "../ui/value-row";
import { ErasePauseNote } from "./erase-pause-note";
import { noteReaders } from "./health-pause-form";
import {
  canEndPause,
  effectRows,
  endSheetCopy,
  pauseFacts,
  planEndRows,
  pauseHeroLines,
  pauseRefusal,
} from "./health-pause-copy";
import {
  EffectLine,
  EffectList,
  pauseActions,
  PauseError,
  PauseHero,
  PauseStep,
  useBesideList,
} from "./pause-parts";
import {
  pausedClientOf,
  type PauseNavigation,
  useClientHealthPauses,
  useLeavePause,
} from "./use-health-pause";
import { isSplit, wholePauses } from "./whole-pause";

const endFailure = "No pudimos terminar la pausa.";

/** «Terminar pausa» or «Quitar pausa»: what it does first, then the question (E-C23). */
function EndPause({ client, pause }: { client: PausedClient; pause: HealthPauseDto }) {
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const leave = useLeavePause(client);
  const today = boliviaCivilDate(new Date());
  const firstName = firstNameOf(client.clientName);
  const copy = endSheetCopy(pause, firstName, today);
  // Ended before the studio opens booking, she still cannot book.
  const closed = bookingClosure(useStudioRules(fetcher)) !== null;
  const removing = copy.action === "Quitar pausa";
  const [preview, setPreview] = useState<HealthPausePreviewDto | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const attempt = async (send: () => Promise<{ data: unknown; status: number }>) => {
    setBusy(true);
    setError(null);
    try {
      const response = await send();
      if (response.status === 200) return true;
      const refusal = pauseRefusal(response.data, false);
      // What the sheet said no longer holds; asking again reads it afresh.
      if (refusal !== null) setPreview(null);
      setError(refusal?.text ?? endFailure);
      // Someone else may have changed it meanwhile.
      void queryClient.invalidateQueries();
    } catch {
      setError(endFailure);
    } finally {
      setBusy(false);
    }
    return false;
  };
  const ask = () =>
    attempt(async () => {
      const response = await previewHealthPauseChange(pause.id, { end: true }, undefined, fetcher);
      if (response.status === 200) setPreview(response.data);
      return response;
    });
  const end = async () => {
    const ended = await attempt(() =>
      endHealthPause(pause.id, { version: pause.version }, undefined, fetcher),
    );
    if (!ended) return;
    setPreview(null);
    leave(preview?.notifiesClient === true);
  };

  return (
    <>
      {preview === null ? <PauseError>{error}</PauseError> : null}
      <OutlinedButton
        busy={busy && preview === null}
        label={copy.action}
        onPress={() => void ask()}
        tone={removing ? "error" : "primary"}
      />
      {preview === null ? null : (
        <ConfirmationSheet
          busy={busy}
          confirmLabel={`Sí, ${copy.action.toLowerCase()}`}
          onConfirm={() => void end()}
          onDismiss={() => {
            setPreview(null);
            setError(null);
          }}
          testID="health-pause-end"
          title={copy.title}
          tone={removing ? "destructive" : "primary"}
          visible
        >
          {closed && !removing ? null : <Text variant="cuerpo">{copy.line}</Text>}
          <EffectList rows={effectRows(preview, firstName, today)} />
          <PauseError>{error}</PauseError>
        </ConfirmationSheet>
      )}
    </>
  );
}

/**
 * E-C21 «Pausa por salud»: one pause, from her file or from Pausas. Once it
 * ended it is only read, and administration can erase its note (NP-boton);
 * until then it is changed, ended or removed here.
 */
export function HealthPauseDetailScreen({
  onErased,
  route,
}: {
  /** Beside the list: its own notice gives way to «Nota borrada». */
  onErased?: () => void;
  route: { params: HealthPauseDetailParams };
}) {
  const client = pausedClientOf(route.params);
  const { pauseId } = route.params;
  const navigation = useNavigation<PauseNavigation>();
  const besideList = useBesideList();
  const closure = bookingClosure(useStudioRules(useStaffFetcher()));
  const { list, query } = useClientHealthPauses(client.clientId);
  // Any row of a pause two plans share opens all of it (R20).
  const pause = wholePauses(list?.pauses ?? []).find(({ ids }) => ids.includes(pauseId));
  // The role seen: administration viewing the app as coordination only reads it.
  const administrator = useMobileIdentity().session?.role === "administrator";
  const [notice, setNotice] = useState(false);
  return (
    <PauseStep
      overlay={notice ? <BrandToast onClose={() => setNotice(false)} title="Nota borrada" /> : null}
    >
      <BackBar
        back={
          !besideList && navigation.getState().routes.some(({ name }) => name === "Freezes")
            ? "Pausas"
            : client.clientName
        }
        onBack={() => navigation.goBack()}
        title="Pausa por salud"
      />
      {query.isPending ? (
        <LoadingState label="Cargando pausa" />
      ) : pause === undefined ? (
        <QueryFailure label="No pudimos cargar la pausa." onRetry={() => void query.refetch()} />
      ) : (
        <FootColumnScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
          <PauseHero
            lines={pauseHeroLines(pause.startsOn, pause.endsOn, closure)}
            name={client.clientName}
            photo={client.clientPhoto}
            testID="health-pause-hero"
          />
          <RowCard testID="health-pause-facts">
            {isSplit(pause)
              ? planEndRows(pause).map((row) => <EffectLine key={row.title} row={row} />)
              : null}
            {pauseFacts(pause).map(([label, value]) => (
              <ValueRow compact key={label} label={label} value={value} />
            ))}
          </RowCard>
          {pause.note === null ? null : (
            <>
              <RowCard label="Nota">
                <View style={styles.note}>
                  <Text variant="cuerpo">{pause.note}</Text>
                  <Text variant="secundario">{noteReaders}</Text>
                </View>
              </RowCard>
              {administrator && !canEndPause(pause) ? (
                <ErasePauseNote
                  onErased={() => {
                    onErased?.();
                    setNotice(true);
                  }}
                  clientId={client.clientId}
                  pauseId={pause.id}
                />
              ) : null}
            </>
          )}
          {canEndPause(pause) ? (
            <View style={pauseActions.block}>
              {isSplit(pause) ? null : (
                <PrimaryButton
                  label="Cambiar pausa"
                  onPress={() =>
                    navigation.navigate("ChangeHealthPause", { ...client, pauseId: pause.id })
                  }
                />
              )}
              <EndPause client={client} pause={pause} />
            </View>
          ) : null}
        </FootColumnScrollView>
      )}
    </PauseStep>
  );
}

const styles = StyleSheet.create({
  note: { gap: spacing.xs, paddingVertical: spacing.md },
});
