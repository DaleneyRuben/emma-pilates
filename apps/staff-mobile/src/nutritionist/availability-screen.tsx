import {
  type AvailabilityBlockDto,
  getListAvailabilityBlocksQueryKey,
  useListAvailabilityBlocks,
  formatListDate,
} from "@pilates/api-contracts";
import {
  Chevron,
  colors,
  FootScrollView,
  illustrations,
  ListDetail,
  LoadingState,
  OutlinedButton,
  PrimaryButton,
  QueryFailure,
  Screen,
  spacing,
  StateScreen,
  Text,
  usePullToRefresh,
  useRefetchOnFocus,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useState } from "react";
import { Pressable, StyleSheet, View } from "react-native";

import { AvailabilityBlockFormScreen } from "./availability-block-form-screen";
import { useIsTablet } from "../ui/use-is-tablet";
import { bodyScroll, RowCard, SoftNote } from "../ui/card-pieces";
import { useStaffFetcher } from "../staff-fetcher";
import { RootHeader } from "../ui/root-header";
import {
  addCivilDays,
  boliviaToday,
  countLabel,
  displayTime,
  weekdayName,
  weekdayTag,
} from "./nutritionist-format";

type AvailabilityNavigation = {
  goBack: () => void;
  navigate: (screen: "AvailabilityBlockForm", params?: { block: AvailabilityBlockDto }) => void;
};

const blockRange = (block: AvailabilityBlockDto): string =>
  `${weekdayName(block.weekday)}, ${displayTime(block.startsAtLocal)} – ${displayTime(block.endsAtLocal)}`;

const bookedLabel = (count: number): string => {
  if (count === 0) return "sin reservas";
  return count === 1 ? "1 con reserva" : `${count} con reserva`;
};

// A block only carries a date line when it starts later or has an end.
const dateLine = (block: AvailabilityBlockDto, today: string): string | null => {
  const from = block.effectiveFrom > today ? formatListDate(block.effectiveFrom) : null;
  // effectiveUntil is exclusive, so the last day is the one before it.
  const until =
    block.effectiveUntil === null ? null : formatListDate(addCivilDays(block.effectiveUntil, -1));
  if (from !== null && until !== null) return `Desde el ${from} · hasta el ${until}`;
  if (from !== null) return `Desde el ${from}`;
  if (until !== null) return `Hasta el ${until}`;
  return null;
};

export function AvailabilityScreen() {
  const navigation = useNavigation<AvailabilityNavigation>();
  const fetcher = useStaffFetcher();
  const blocks = useListAvailabilityBlocks({
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const queryKeys = [getListAvailabilityBlocksQueryKey()];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const tablet = useIsTablet();
  // Redesign N05T, N07T (decision 7): on a tablet the chosen block's form, or a new one, stands beside the list.
  const [chosen, setChosen] = useState<string | null>(null);
  // Bumped after a save or a fresh «Nuevo horario», so the form starts over.
  const [round, setRound] = useState(0);
  const startNew = () => {
    setChosen("new");
    setRound((current) => current + 1);
  };

  // Boards N05–N06: the band holds the title alone; the note rides a soft
  // aside on the body, and «Nuevo horario» ends the list (rule 27).
  const header = <RootHeader title="Mi disponibilidad" />;
  const note = (
    <SoftNote icon="clock" message="Las clientas eligen turnos de 45 min dentro de estos rangos." />
  );

  if (blocks.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <View style={styles.state}>{note}</View>
        <LoadingState label="Cargando horarios" />
      </Screen>
    );
  }

  if (blocks.isError || blocks.data.status !== 200) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure
          label="No pudimos cargar tus horarios."
          onRetry={() => void blocks.refetch()}
        />
      </Screen>
    );
  }

  const today = boliviaToday();
  const sorted = [...blocks.data.data].sort(
    (left, right) =>
      left.weekday - right.weekday ||
      left.startsAtLocal.localeCompare(right.startsAtLocal) ||
      left.effectiveFrom.localeCompare(right.effectiveFrom),
  );
  const severalBranches = new Set(sorted.map((block) => block.branchId)).size > 1;

  const formPanel = (block: AvailabilityBlockDto | undefined, id: string) => (
    <View style={styles.fill} testID="availability-form-panel">
      <AvailabilityBlockFormScreen
        embedded
        key={`${id}-${round}`}
        onDone={() => setRound((current) => current + 1)}
        route={{ params: block === undefined ? {} : { block } }}
      />
    </View>
  );

  if (sorted.length === 0 && tablet) {
    // N07T with nothing published yet: the empty card beside the new form.
    return (
      <Screen style={styles.screen}>
        <ListDetail
          detail={formPanel(undefined, "new")}
          list={
            <>
              {header}
              <StateScreen
                illustration={illustrations.side}
                layout="card"
                note="Publica un rango y las clientas podrán reservar su evaluación."
                title="Aún no publicaste horarios"
              />
            </>
          }
          testID="availability-split"
        />
      </Screen>
    );
  }

  if (sorted.length === 0) {
    return (
      <Screen style={styles.screen}>
        {header}
        <View style={styles.balance} />
        <StateScreen
          illustration={illustrations.side}
          layout="card"
          note="Publica un rango y las clientas podrán reservar su evaluación."
          primaryAction={{
            label: "Nuevo horario",
            onPress: () => navigation.navigate("AvailabilityBlockForm"),
            testID: "availability-new-block",
          }}
          title="Aún no publicaste horarios"
        />
        <View style={styles.balance} />
      </Screen>
    );
  }

  const chosenId = !tablet
    ? null
    : chosen === "new"
      ? "new"
      : ((sorted.find((block) => block.id === chosen) ?? sorted[0])?.id ?? "new");
  const chosenBlock = sorted.find((block) => block.id === chosenId);
  const openBlock = (block: AvailabilityBlockDto) =>
    tablet ? setChosen(block.id) : navigation.navigate("AvailabilityBlockForm", { block });
  const list = (
    <FootScrollView
      contentContainerStyle={bodyScroll.content}
      refreshControl={refreshControl}
      style={bodyScroll.scroll}
      testID="availability-list"
    >
      {note}
      <RowCard label={`Horarios semanales · ${countLabel(sorted.length, "horario", "horarios")}`}>
        {sorted.map((block) => {
          const dates = dateLine(block, today);
          const selected = block.id === chosenId;
          return (
            <Pressable
              accessibilityLabel={`Editar horario ${blockRange(block)}`}
              accessibilityRole="button"
              accessibilityState={tablet ? { selected } : undefined}
              key={block.id}
              onPress={() => openBlock(block)}
              style={({ pressed }) => [
                styles.row,
                selected && styles.selected,
                pressed && styles.pressed,
              ]}
            >
              {/* N05T (rule 32, audit E10): the chosen row is filled rosa profundo, no chevron. */}
              <View style={styles.tag}>
                <Text tone={selected ? "onDark" : undefined} variant="titulo-fila">
                  {weekdayTag(block.weekday)}
                </Text>
              </View>
              <View style={styles.body}>
                <Text tone={selected ? "onDark" : undefined} variant="titulo-fila">
                  {`${displayTime(block.startsAtLocal)} – ${displayTime(block.endsAtLocal)}`}
                </Text>
                <Text tone={selected ? "onDark" : undefined} variant="secundario">
                  {[
                    `${block.slotsPerWeek} turnos · ${bookedLabel(block.upcomingBookedCount)}`,
                    ...(severalBranches ? [`Sucursal ${block.branchName}`] : []),
                  ].join(" · ")}
                </Text>
                {dates === null ? null : (
                  <Text tone={selected ? "onDark" : undefined} variant="secundario">
                    {dates}
                  </Text>
                )}
              </View>
              {selected ? null : <Chevron size={16} strokeWidth={1.5} tone="muted" />}
            </Pressable>
          );
        })}
      </RowCard>
      {tablet ? (
        // N05T: beside the form, «Nuevo horario» turns to the outline; «Guardar» is the solid one.
        <OutlinedButton label="Nuevo horario" onPress={startNew} testID="availability-new-block" />
      ) : (
        // Redesign E-N05 (rule 27): «Nuevo horario» ends the list.
        <PrimaryButton
          label="Nuevo horario"
          onPress={() => navigation.navigate("AvailabilityBlockForm")}
          testID="availability-new-block"
        />
      )}
    </FootScrollView>
  );

  if (tablet) {
    return (
      // Audit SF-09 (N05T, N07T): the shared 377 pt list with its hairline,
      // the page's header heading the list column.
      <Screen style={styles.screen}>
        <ListDetail
          detail={formPanel(chosenBlock, chosenId ?? "new")}
          list={
            <>
              {header}
              {list}
            </>
          }
          testID="availability-split"
        />
      </Screen>
    );
  }

  return (
    <Screen style={styles.screen}>
      {header}
      {list}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // Board N06: the empty card sits in the middle of the space under the band.
  balance: { flex: 1 },
  body: { flex: 1, gap: spacing.xxs },
  fill: { flex: 1 },
  pressed: { opacity: 0.7 },
  row: {
    alignItems: "center",
    flexDirection: "row",
    gap: spacing.md,
    minHeight: 64,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.md,
  },
  screen: { paddingHorizontal: spacing.lg },
  selected: { backgroundColor: colors.primary },
  state: { paddingTop: spacing.md },
  // FIX-089: the weekday is a word in weight, with no tinted disc behind it.
  tag: { justifyContent: "center", width: 40 },
});
