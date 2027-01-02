import {
  createAvailabilityBlock,
  endAvailabilityBlock,
  getListAvailabilityBlocksQueryKey,
  getListNutritionistAgendaQueryKey,
  replaceAvailabilityBlock,
  useGetCurrentStaffMemberProfile,
  type AvailabilityBlockDto,
  type AvailabilityBlockInputDto,
} from "@pilates/api-contracts";
import {
  CardStrip,
  colors,
  FootScrollView,
  Glyph,
  NoticeRow,
  PrimaryButton,
  radii,
  Screen,
  spacing,
  surfaces,
  Text,
  OutlinedButton,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useQueryClient } from "@tanstack/react-query";
import { randomUUID } from "expo-crypto";
import { useRef, useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { bodyScroll, CardLabel } from "../ui/card-pieces";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import {
  DateTile,
  LastDayField,
  Pill,
  missingChoice,
  pillRow,
  problemMessage,
  saveFailureMessage,
} from "./availability-block-form-parts";
import { BlockChangeSheet, type Confirmation } from "./availability-block-sheets";
import { CivilDateSheet } from "./civil-date-sheet";
import {
  addCivilDays,
  boliviaToday,
  civilDateChip,
  displayTime,
  minutesOf,
  slotMinutes,
  countLabel,
  turnosIn,
  weekdayNames,
  weekdayTag,
} from "./nutritionist-format";
import type { TimeField } from "./time-wheel";
import { TimeWheelSheet } from "./time-wheel-sheet";

type FormNavigation = { goBack: () => void };

const effectiveDateChoices = 15;

export function AvailabilityBlockFormScreen({
  embedded = false,
  onDone,
  route,
}: {
  /** Redesign N05T, N07T (decision 7): beside the list on a tablet, with no way back. */
  embedded?: boolean;
  /** Beside the list, what saving or removing does instead of going back; a
   * changed block is another one, whose id it gets. */
  onDone?: (replacementId?: string) => void;
  route: { params?: { block?: AvailabilityBlockDto } };
}) {
  const block = route.params?.block;
  const editing = block !== undefined;
  const navigation = useNavigation<FormNavigation>();
  const fetcher = useStaffFetcher();
  const queryClient = useQueryClient();
  const profile = useGetCurrentStaffMemberProfile({ fetcher });
  const branches = profile.data?.status === 200 ? profile.data.data.branches : [];
  const today = boliviaToday();

  const [weekday, setWeekday] = useState<number | null>(block?.weekday ?? null);
  const [chosenBranchId, setBranchId] = useState<string | null>(block?.branchId ?? null);
  const [startsAtLocal, setStartsAtLocal] = useState<string | null>(block?.startsAtLocal ?? null);
  const [endsAtLocal, setEndsAtLocal] = useState<string | null>(block?.endsAtLocal ?? null);
  const [effectiveFrom, setEffectiveFrom] = useState(today);
  // BG-6: the block's last day; effectiveUntil is exclusive, so it is the day before.
  const [lastDay, setLastDay] = useState<string | null>(
    block?.effectiveUntil == null ? null : addCivilDays(block.effectiveUntil, -1),
  );
  const [pickingLastDay, setPickingLastDay] = useState(false);
  const [picking, setPicking] = useState<TimeField | null>(null);
  // Each opening starts the wheel afresh; closing keeps it mounted so it slides out.
  const [openings, setOpenings] = useState(0);
  const [confirming, setConfirming] = useState<Confirmation | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  // A retried identical request replays; a changed request needs a new key.
  const lastAttempt = useRef<{ body: string; key: string } | null>(null);

  const branchId = chosenBranchId ?? (branches.length === 1 ? (branches[0]?.id ?? null) : null);
  const turnos =
    startsAtLocal !== null && endsAtLocal !== null ? turnosIn(startsAtLocal, endsAtLocal) : 0;
  const input: AvailabilityBlockInputDto | null =
    weekday !== null && branchId !== null && startsAtLocal !== null && endsAtLocal !== null
      ? {
          branchId,
          weekday,
          startsAtLocal,
          endsAtLocal,
          effectiveFrom,
          // Left out when open-ended, so a 1.5.0 retry replays the same request.
          ...(lastDay === null ? {} : { effectiveUntil: addCivilDays(lastDay, 1) }),
        }
      : null;
  const valid =
    input !== null && minutesOf(input.endsAtLocal) - minutesOf(input.startsAtLocal) >= slotMinutes;
  const missing = missingChoice({ branchId, endsAtLocal, startsAtLocal, weekday });
  const booked = block?.upcomingBookedCount ?? 0;
  // A replacement without an end keeps the replaced block's end (BG-6), so an
  // end already set cannot be taken away here.
  const clearable = block?.effectiveUntil == null;

  const idempotencyFor = (body: AvailabilityBlockInputDto) => {
    const serialized = JSON.stringify(body);
    if (lastAttempt.current?.body !== serialized) {
      lastAttempt.current = { body: serialized, key: randomUUID() };
    }
    return { headers: { "idempotency-key": lastAttempt.current.key } };
  };

  const finish = async (replacementId?: string) => {
    await Promise.all([
      queryClient.invalidateQueries({ queryKey: getListAvailabilityBlocksQueryKey() }),
      queryClient.invalidateQueries({ queryKey: getListNutritionistAgendaQueryKey() }),
    ]);
    if (embedded) onDone?.(replacementId);
    else navigation.goBack();
  };

  const run = async (
    request: () => Promise<{ status: number; data: unknown; replacementId?: string }>,
  ) => {
    setSubmitting(true);
    setMessage(null);
    try {
      const response = await request();
      if (response.status >= 200 && response.status < 300) {
        await finish(response.replacementId);
        return;
      }
      setMessage(problemMessage(response.data));
    } catch {
      setMessage(saveFailureMessage);
    } finally {
      setSubmitting(false);
      setConfirming(null);
    }
  };

  const save = () => {
    if (input === null || !valid) return;
    if (block === undefined) {
      void run(() => createAvailabilityBlock(input, idempotencyFor(input), fetcher));
    } else if (booked > 0 && confirming === null) {
      setConfirming("replace");
    } else {
      void run(async () => {
        const response = await replaceAvailabilityBlock(
          block.id,
          input,
          idempotencyFor(input),
          fetcher,
        );
        return response.status === 201
          ? { ...response, replacementId: response.data.replacement.id }
          : response;
      });
    }
  };

  const remove = () => {
    if (block === undefined) return;
    void run(() => endAvailabilityBlock(block.id, { effectiveFrom }, undefined, fetcher));
  };

  const timeField = (field: TimeField, value: string | null) => {
    const label = field === "start" ? "Hora de inicio" : "Hora de fin";
    const shown = value === null ? "Elegir" : displayTime(value);
    return (
      <Pressable
        accessibilityLabel={`${label}: ${shown}`}
        accessibilityRole="button"
        onPress={() => {
          setOpenings((count) => count + 1);
          setPicking(field);
        }}
        style={styles.timeField}
      >
        <Text variant="secundario">{label}</Text>
        {/* Board N07: «Elegir» in `cuerpo`; the chosen time in `cifra`. */}
        <Text variant={value === null ? "cuerpo" : "cifra"}>{shown}</Text>
      </Pressable>
    );
  };

  const Frame = embedded ? View : Screen;
  // Boards N07–N08: the band and the white footer stay fixed; each step is a block
  // of options under its label, and the first day is a closed card.
  return (
    <Frame style={embedded ? styles.panel : styles.screen}>
      {embedded ? (
        // N05T, N07T (audit SF-09): beside the list the form's title stands alone in `titulo-pagina`.
        <Text accessibilityRole="header" style={styles.panelTitle} variant="titulo-pagina">
          {editing ? "Editar horario" : "Nuevo horario"}
        </Text>
      ) : (
        <BackBar
          back="Mi disponibilidad"
          onBack={() => navigation.goBack()}
          title={editing ? "Editar horario" : "Nuevo horario"}
        />
      )}
      <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
        <View style={styles.card} testID="block-weekday">
          <CardLabel>Día</CardLabel>
          <View style={styles.weekdays}>
            {weekdayNames.map((name, index) => (
              <Pill
                accessibilityLabel={name}
                fill
                key={name}
                label={weekdayTag(index + 1)}
                onPress={() => setWeekday(index + 1)}
                selected={weekday === index + 1}
              />
            ))}
          </View>
        </View>
        {branches.length > 1 ? (
          <View style={styles.card}>
            <CardLabel>Sucursal</CardLabel>
            <View style={styles.pills}>
              {branches.map((branch) => (
                <Pill
                  accessibilityLabel={`Sucursal ${branch.name}`}
                  key={branch.id}
                  label={branch.name}
                  onPress={() => setBranchId(branch.id)}
                  selected={branchId === branch.id}
                />
              ))}
            </View>
          </View>
        ) : branches[0] === undefined ? null : (
          <View style={styles.single}>
            <CardLabel>Sucursal</CardLabel>
            <Text variant="titulo-fila">{branches[0].name}</Text>
          </View>
        )}
        <View style={styles.card}>
          <CardLabel title>Horario</CardLabel>
          <View style={styles.times}>
            {timeField("start", startsAtLocal)}
            {timeField("end", endsAtLocal)}
          </View>
        </View>
        <View style={styles.dateCard} testID="block-first-day">
          <CardLabel>{editing ? "Aplicar cambios desde" : "A partir del"}</CardLabel>
          <CardStrip contentContainerStyle={styles.dates}>
            {Array.from({ length: effectiveDateChoices }, (_, offset) => {
              const date = addCivilDays(today, offset);
              return (
                <DateTile
                  accessibilityLabel={`Fecha ${civilDateChip(date, today)}`}
                  date={date}
                  key={date}
                  onPress={() => {
                    setEffectiveFrom(date);
                    // The last day can never come before the first.
                    if (lastDay !== null && lastDay < date) setLastDay(null);
                  }}
                  selected={effectiveFrom === date}
                  today={today}
                />
              );
            })}
          </CardStrip>
          <LastDayField onPress={() => setPickingLastDay(true)} value={lastDay} />
          {turnos > 0 ? (
            <View style={styles.turnos}>
              <Glyph color={colors.text} name="clock" size={22} strokeWidth={1.6} />
              <Text style={styles.turnosText} variant="cuerpo">
                {[
                  `${countLabel(turnos, "turno", "turnos")} de 45 min`,
                  ...(booked > 0
                    ? [countLabel(booked, "ya tiene reserva", "ya tienen reserva")]
                    : []),
                ].join(" · ")}
              </Text>
            </View>
          ) : null}
        </View>
        {message !== null ? (
          <View accessibilityLabel={message} accessibilityRole="alert">
            <NoticeRow bordered danger message={message} />
          </View>
        ) : null}
        {/* Redesign (rule 27): the actions end the form; E-N08 «Quitar horario» in outline Destructivo. */}
        <View style={bodyScroll.end}>
          <PrimaryButton
            busy={submitting}
            disabled={!valid}
            disabledReason={missing}
            label="Guardar"
            onPress={save}
          />
          {editing ? (
            <OutlinedButton
              label="Quitar horario"
              onPress={() => setConfirming("end")}
              tone="error"
            />
          ) : null}
        </View>
      </FootScrollView>
      <TimeWheelSheet
        key={openings}
        onClose={() => setPicking(null)}
        onPick={(time) => {
          if (picking === "start") {
            setStartsAtLocal(time);
            // A start that leaves the end under one turno sends the end back to «Elegir».
            if (endsAtLocal !== null && minutesOf(endsAtLocal) - minutesOf(time) < slotMinutes) {
              setEndsAtLocal(null);
            }
          } else setEndsAtLocal(time);
          setPicking(null);
        }}
        picking={picking}
        start={startsAtLocal}
        value={picking === "start" ? startsAtLocal : endsAtLocal}
      />
      <CivilDateSheet
        clearLabel={clearable ? "Sin fecha de fin" : undefined}
        first={effectiveFrom}
        last={addCivilDays(effectiveFrom, 365)}
        onClear={() => {
          setLastDay(null);
          setPickingLastDay(false);
        }}
        onClose={() => setPickingLastDay(false)}
        onPick={(day) => {
          setLastDay(day);
          setPickingLastDay(false);
        }}
        title="Hasta"
        today={today}
        value={lastDay}
        visible={pickingLastDay}
      />
      <BlockChangeSheet
        booked={booked}
        busy={submitting}
        confirming={confirming}
        effectiveFrom={effectiveFrom}
        onApply={save}
        onClose={() => setConfirming(null)}
        onRemove={remove}
      />
    </Frame>
  );
}

const styles = StyleSheet.create({
  card: { ...surfaces.controls, gap: spacing.smLg },
  // E-N07a: one Branch alone is a fact, between lines.
  single: { ...surfaces.card, gap: spacing.smLg, paddingVertical: spacing.md },
  // Board N07: the day picker is a closed card; its strip fades at the border (344u).
  dateCard: {
    ...surfaces.outlined,
    gap: spacing.smLg,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.mdLg,
  },
  dates: { gap: spacing.smd },
  pills: pillRow,
  panel: { flex: 1, paddingHorizontal: spacing.lg },
  panelTitle: { paddingBottom: spacing.sm, paddingTop: spacing.md },
  screen: { paddingHorizontal: spacing.lg },
  // Board N07: the time boxes, white with a 1.5 pt 400 outline and the time in `cifra`.
  timeField: {
    backgroundColor: colors.card,
    borderColor: colors.borderStrong,
    borderRadius: radii.inset,
    borderWidth: 1.5,
    flex: 1,
    gap: spacing.xs,
    paddingHorizontal: spacing.mdLg,
    paddingVertical: spacing.smLg,
  },
  times: { flexDirection: "row", gap: spacing.smLg },
  turnos: { alignItems: "flex-start", flexDirection: "row", gap: spacing.md },
  turnosText: { flex: 1 },
  // v2 S17: the seven day tiles share the width, 4 pt apart (board N07).
  weekdays: { flexDirection: "row", gap: spacing.xs },
});
