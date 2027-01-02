import {
  type EquipmentDto,
  type SessionEquipmentIssueInputDto,
  type SessionEquipmentTypeDto,
} from "@pilates/api-contracts";
import {
  FormField,
  LoadingState,
  NoticeRow,
  PrimaryButton,
  QueryFailure,
  Screen,
  spacing,
  illustrations,
  StateScreen,
  surfaces,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { useFaultSource } from "../faults/report-fault-source";
import type { ReportFaultParams } from "../navigation/staff-route-params";
import { bodyScroll, CardLabel } from "../ui/card-pieces";
import { BackBar } from "../ui/back-bar";
import { FilterChips } from "../ui/filter-chips";
import { ClippedFormScrollView } from "../ui/foot-column";
import { useIsTablet } from "../ui/use-is-tablet";
import {
  DamageCounter,
  OutOfServiceSwitch,
  ofUnit,
  UnitTiles,
  usableUnits,
} from "./report-fault-pieces";

type SessionType = SessionEquipmentTypeDto;

// A type the Branch has: units, or a stock (even if all of it is damaged).
const held = (type: SessionType) => type.units.length > 0 || type.quantity > 0;

// S26 (BKO-004): a Trainer tells the studio a machine of her Session's Branch
// is broken; the Administrator resolves it on the admin web (AW37). Boards
// I10–I13: the band stays fixed, each step is a block of options or a field
// under its label, and «Enviar reporte» ends the form (rule 27).
export function ReportFaultScreen({ route }: { route: { params: ReportFaultParams } }) {
  const navigation = useNavigation<{ goBack: () => void }>();
  const tablet = useIsTablet();
  // E-I17/E-I10e: from Perfil the report is on a Branch, with no class line.
  const source = useFaultSource(route.params);
  const [typeId, setTypeId] = useState<string | null>(null);
  const [chosen, setChosen] = useState<EquipmentDto | null>(null);
  const [count, setCount] = useState(1);
  const [description, setDescription] = useState("");
  const [outOfService, setOutOfService] = useState(false);
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState<"failed" | "conflict" | null>(null);
  const [sent, setSent] = useState<string | null>(null);
  // Tester BUG2: while she writes, «Enviar reporte» scrolls above the keyboard.
  const [describing, setDescribing] = useState(false);
  // The keyboard's avoidance measures from the form's top, under the band.
  const [bandBottom, setBandBottom] = useState(0);

  const { back, branchName } = source;
  const header = (
    <BackBar
      tabletWidth={560}
      back={back}
      onBack={() => navigation.goBack()}
      subtitle={branchName === undefined ? undefined : `Equipos de la sucursal ${branchName}`}
      title="Reportar una falla"
    />
  );
  // E-I10T: on a tablet the title and the body share the centred 560 pt column (rule R01).
  const column = tablet && styles.tablet;

  if (sent !== null)
    return (
      <Screen style={styles.screen} testID="report-fault-done">
        <BackBar tabletWidth={560} back={back} onBack={() => navigation.goBack()} />
        <View style={[styles.grow, column]}>
          <View style={styles.balance} />
          <StateScreen
            discSize={56}
            icon="check"
            layout="result"
            testID="report-fault-sent"
            note={`Administración ya puede ver ${sent}.`}
            primaryAction={{ label: "Listo", onPress: () => navigation.goBack() }}
            title="Gracias por avisar"
          />
          <View style={styles.balance} />
        </View>
      </Screen>
    );
  if (source.isPending)
    return (
      <Screen style={styles.screen}>
        {/* Tester nit: the band shows at once while the equipment loads. */}
        {header}
        <View style={[styles.grow, styles.centered]}>
          <LoadingState label="Cargando equipos" />
        </View>
      </Screen>
    );
  if (source.isError || source.types === undefined)
    return (
      <Screen style={styles.screen}>
        {header}
        <View style={[styles.grow, column]}>
          <QueryFailure
            label="No pudimos cargar los equipos."
            onRetry={() => void source.refetch()}
          />
        </View>
      </Screen>
    );

  const types = source.types.filter(held);
  const shown =
    types.find((type) => type.id === typeId) ??
    types.find((type) => type.id === source.typeId) ??
    types[0];
  if (shown === undefined)
    return (
      <Screen style={styles.screen}>
        {header}
        <View style={[styles.emptyGap, column]}>
          {/* Redesign E-I10b (E32 follows the board): between lines, with the side drawing. */}
          <StateScreen
            illustration={illustrations.empty}
            layout="card"
            note="Avísale a coordinación para que los cargue."
            title="Sin equipos registrados"
          />
        </View>
      </Screen>
    );

  const byQuantity = shown.tracking === "quantity";
  const damaged = Math.max(1, Math.min(count, shown.usable));
  // FIX-076: a type with a single unit comes with it chosen.
  const only = shown.units.length === 1 ? shown.units[0] : undefined;
  // A unit a refetch dropped is no longer chosen.
  const piece = shown.units.find((each) => each.id === chosen?.id) ?? only ?? null;
  // Redesign E-I10a/b: «Enviar reporte» waits, with no line saying why.
  const ready = description.trim() !== "" && (byQuantity ? shown.usable > 0 : piece !== null);
  const choose = (id: string) => {
    setTypeId(id);
    setChosen(null);
    setCount(1);
    setOutOfService(false);
    setProblem(null);
  };
  const send = async () => {
    const input: SessionEquipmentIssueInputDto | null = byQuantity
      ? { typeId: shown.id, quantity: damaged, description: description.trim() }
      : piece === null
        ? null
        : { equipmentId: piece.id, description: description.trim(), outOfService };
    if (input === null) return;
    setBusy(true);
    setProblem(null);
    try {
      if ((await source.report(input)) === "conflict") {
        setProblem("conflict");
        await source.refetch();
        return;
      }
      setSent(
        byQuantity || piece === null
          ? `el daño de ${shown.name}\u00a0(${damaged})`
          : `la falla ${ofUnit(piece)}`,
      );
    } catch {
      setProblem("failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Screen style={styles.screen}>
      <View
        onLayout={(event) => {
          const { height, y } = event.nativeEvent.layout;
          setBandBottom(y + height);
        }}
      >
        {header}
      </View>
      <ClippedFormScrollView
        contentContainerStyle={[bodyScroll.content, column]}
        keyboardDismissMode="on-drag"
        keyboardVerticalOffset={bandBottom}
        revealEndWithKeyboard={describing}
        testID="report-fault"
      >
        <View style={styles.card}>
          <CardLabel>¿Qué equipo?</CardLabel>
          <FilterChips
            onSelect={choose}
            options={types.map((type) => ({ id: type.id, label: type.name }))}
            selected={shown.id}
            testID="report-fault-types"
            wrap
          />
        </View>
        {byQuantity ? (
          <DamageCounter
            count={damaged}
            onChange={setCount}
            titled={problem !== "conflict"}
            usable={shown.usable}
          />
        ) : (
          <UnitTiles
            chosenId={piece?.id ?? null}
            label={shown.name}
            onChoose={setChosen}
            units={shown.units}
          />
        )}
        <View style={styles.card}>
          <FormField
            label="¿Qué pasó?"
            maxLength={500}
            multiline
            onBlur={() => setDescribing(false)}
            onChangeText={setDescription}
            onFocus={() => setDescribing(true)}
            style={styles.textArea}
            testID="report-fault-description"
            value={description}
          />
        </View>
        {byQuantity ? null : <OutOfServiceSwitch onChange={setOutOfService} value={outOfService} />}
        {/* Audit E33 (E-I10, rule 27): «Enviar reporte» and its line end the
              content, as the reception's fault does; no white band over the form. */}
        <View style={bodyScroll.end} testID="report-fault-actions">
          {problem === "failed" ? (
            <NoticeRow bordered danger message="No pudimos enviar el reporte." />
          ) : null}
          {problem === "conflict" ? (
            <NoticeRow
              bordered
              danger
              // Somebody else reported the last one meanwhile.
              message={
                shown.usable === 0
                  ? "Todos ya están reportados."
                  : `Solo hay ${usableUnits(shown.usable)}.`
              }
            />
          ) : null}
          <PrimaryButton
            busy={busy}
            disabled={!ready}
            label="Enviar reporte"
            onPress={() => void send()}
            testID="report-fault-send"
          />
        </View>
      </ClippedFormScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Board I13: the thanks card sits in the middle of the space under the band.
  balance: { flex: 1 },
  card: { ...surfaces.controls, gap: spacing.smLg },
  centered: { alignItems: "center", justifyContent: "center" },
  emptyGap: { paddingTop: spacing.md },
  grow: { flex: 1 },
  screen: { paddingHorizontal: spacing.lg },
  tablet: { alignSelf: "center", maxWidth: 560, paddingHorizontal: 0, width: "100%" },
  textArea: { minHeight: 112, textAlignVertical: "top" },
});
