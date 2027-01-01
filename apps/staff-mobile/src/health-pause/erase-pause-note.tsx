import {
  eraseHealthPauseNote,
  getListClientHealthPausesQueryKey,
  type listClientHealthPausesResponse,
} from "@pilates/api-contracts";
import { ConfirmationSheet, OutlinedButton, Text } from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { bodyScroll } from "../ui/card-pieces";
import { PauseError } from "./pause-parts";
import { useMounted } from "./use-health-pause";

/** NP-boton, NP-pregunta: administration erases the note of a pause that is over (audit 4-20). */
export function ErasePauseNote({
  clientId,
  onErased,
  pauseId,
}: {
  clientId: string;
  onErased: () => void;
  pauseId: string;
}) {
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const mounted = useMounted();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const erase = async () => {
    setBusy(true);
    setFailed(false);
    const status = await eraseHealthPauseNote(pauseId, undefined, fetcher).then(
      (response) => response.status as number,
      () => null,
    );
    if (status === 200) {
      if (mounted.current) onErased();
      // Gone from what is kept too, or it would come back while her pauses cannot be read.
      queryClient.setQueryData<listClientHealthPausesResponse>(
        getListClientHealthPausesQueryKey(clientId),
        (kept) =>
          kept?.status === 200
            ? {
                ...kept,
                data: {
                  ...kept.data,
                  pauses: kept.data.pauses.map((pause) =>
                    pause.id === pauseId ? { ...pause, note: null } : pause,
                  ),
                },
              }
            : kept,
      );
    }
    void queryClient.invalidateQueries();
    if (!mounted.current) return;
    setBusy(false);
    if (status !== 200) setFailed(true);
  };

  return (
    <View style={bodyScroll.end}>
      <OutlinedButton label="Borrar nota" onPress={() => setAsking(true)} tone="error" />
      <ConfirmationSheet
        busy={busy}
        confirmLabel="Sí, borrar nota"
        onConfirm={() => void erase()}
        onDismiss={() => {
          setAsking(false);
          setFailed(false);
        }}
        testID="erase-pause-note"
        title="¿Borrar esta nota?"
        visible={asking}
      >
        <Text variant="cuerpo">Las fechas de la pausa no cambian.</Text>
        <PauseError>{failed ? "No pudimos borrar la nota." : null}</PauseError>
      </ConfirmationSheet>
    </View>
  );
}
