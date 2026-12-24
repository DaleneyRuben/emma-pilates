import { eraseHealthPauseNote } from "@pilates/api-contracts";
import { ConfirmationSheet, OutlinedButton } from "@pilates/mobile-core";
import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { bodyScroll } from "../ui/card-pieces";
import { PauseError } from "./pause-parts";
import { useMounted } from "./use-health-pause";

/** NP-boton, NP-pregunta: administration erases the note of a pause that is over (audit 4-20). */
export function ErasePauseNote({ onErased, pauseId }: { onErased: () => void; pauseId: string }) {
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
    void queryClient.invalidateQueries();
    if (!mounted.current) return;
    setBusy(false);
    if (status === 200) onErased();
    else setFailed(true);
  };

  return (
    <View style={bodyScroll.end}>
      <OutlinedButton label="Borrar nota" onPress={() => setAsking(true)} tone="error" />
      <ConfirmationSheet
        busy={busy}
        confirmLabel="Borrar nota"
        note="Las fechas de la pausa no cambian."
        onConfirm={() => void erase()}
        onDismiss={() => {
          setAsking(false);
          setFailed(false);
        }}
        testID="erase-pause-note"
        title="¿Borrar esta nota?"
        visible={asking}
      >
        <PauseError>{failed ? "No pudimos borrar la nota." : null}</PauseError>
      </ConfirmationSheet>
    </View>
  );
}
