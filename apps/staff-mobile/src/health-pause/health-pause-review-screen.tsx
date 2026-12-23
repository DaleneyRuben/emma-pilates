import { changeHealthPause, grantHealthPause } from "@pilates/api-contracts";
import {
  boliviaCivilDate,
  bookingClosedUntil,
  PrimaryButton,
  SectionTitle,
  useStudioRules,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useState } from "react";
import { View } from "react-native";

import { firstNameOf } from "../coordinator/contact-list-copy";
import type { HealthPauseReviewParams } from "../navigation/staff-route-params";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { bodyScroll } from "../ui/card-pieces";
import { FootColumnScrollView } from "../ui/foot-column";
import { effectRows, pauseHeroLines, pauseRefusal } from "./health-pause-copy";
import { EffectList, pauseActions, PauseError, PauseHero, PauseStep } from "./pause-parts";
import { type PauseNavigation, useLeavePause } from "./use-health-pause";

/**
 * E-C19 and E-C22a: what the pause does, before it is given or changed. A
 * failure is tried again here with the same key, so it is never given twice;
 * dates that no longer hold send her back to them (E-C19f).
 */
export function HealthPauseReviewScreen({ route }: { route: { params: HealthPauseReviewParams } }) {
  const { clientId, clientName, clientPhoto, draft, pause, preview } = route.params;
  const { endsOn, startsOn } = draft;
  const navigation = useNavigation<PauseNavigation>();
  const queryClient = useQueryClient();
  const fetcher = useStaffFetcher();
  const leave = useLeavePause(route.params);
  const [idempotencyKey] = useState(() => randomUUID());
  const [saving, setSaving] = useState(false);
  const [failure, setFailure] = useState<{ dates: boolean; text: string } | null>(null);
  const changing = pause !== undefined;

  const save = async () => {
    setSaving(true);
    setFailure(null);
    const note = draft.note.trim();
    const dates = { endsOn, startsOn };
    try {
      const response: { data: unknown; status: number } = changing
        ? await changeHealthPause(
            pause.id,
            { ...dates, note: note === "" ? null : note, version: pause.version },
            undefined,
            fetcher,
          )
        : await grantHealthPause(
            clientId,
            { ...dates, ...(note === "" ? {} : { note }) },
            { headers: { "idempotency-key": idempotencyKey } },
            fetcher,
          );
      if (response.status === 200 || response.status === 201) {
        leave(preview.notifiesClient);
        return;
      }
      setFailure(
        pauseRefusal(response.data, changing) ?? {
          dates: false,
          text: "No pudimos guardar la pausa.",
        },
      );
      // Someone else may have changed it: the dates step reads it again.
      void queryClient.invalidateQueries();
    } catch {
      setFailure({ dates: false, text: "No pudimos guardar la pausa." });
    } finally {
      setSaving(false);
    }
  };

  const closedUntil = bookingClosedUntil(useStudioRules(fetcher));

  return (
    <PauseStep>
      <BackBar
        back="Pausa por salud"
        onBack={() => navigation.goBack()}
        title={changing ? "Revisa los cambios" : "Revisa la pausa"}
      />
      <FootColumnScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
        <PauseHero
          lines={pauseHeroLines(startsOn, endsOn, closedUntil)}
          name={clientName}
          photo={clientPhoto}
          testID="health-pause-hero"
        />
        <View>
          <SectionTitle>Qué va a pasar</SectionTitle>
          <EffectList
            rows={effectRows(preview, firstNameOf(clientName), boliviaCivilDate(new Date()))}
          />
        </View>
        <PauseError>{failure?.text ?? null}</PauseError>
        <View style={pauseActions.block}>
          {failure?.dates ? (
            <PrimaryButton label="Cambiar las fechas" onPress={() => navigation.goBack()} />
          ) : (
            <PrimaryButton
              busy={saving}
              label={changing ? "Guardar cambios" : "Dar la pausa"}
              onPress={() => void save()}
            />
          )}
        </View>
      </FootColumnScrollView>
    </PauseStep>
  );
}
