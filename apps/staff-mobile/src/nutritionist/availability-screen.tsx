import {
  type AvailabilityBlockDto,
  getListAvailabilityBlocksQueryKey,
  useListAvailabilityBlocks,
} from "@pilates/api-contracts";
import {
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
  usePullToRefresh,
  useRefetchOnFocus,
  surfaces,
} from "@pilates/mobile-core";
import { useNavigation, useRoute } from "@react-navigation/native";
import { useState } from "react";
import { StyleSheet, View } from "react-native";

import { AvailabilityBlockFormScreen } from "./availability-block-form-screen";
import { AvailabilityBlockRow } from "./availability-block-row";
import { BlocksLoading } from "./blocks-loading";
import { awaitsAnswer, type SentRequest } from "./days-off-copy";
import { DaysOffNotice, daysOffQueryKey, DaysOffSection, useOwnDaysOff } from "./days-off-section";
import { RequestDaysOffScreen } from "./request-days-off-screen";
import { useIsTablet } from "../ui/use-is-tablet";
import { bodyScroll, RowCard } from "../ui/card-pieces";
import { useStaffFetcher } from "../staff-fetcher";
import { RootHeader } from "../ui/root-header";
import { boliviaToday, countLabel } from "./nutritionist-format";

type AvailabilityNavigation = {
  goBack: () => void;
  navigate: (
    screen: "AvailabilityBlockForm" | "RequestDaysOff",
    params?: { block: AvailabilityBlockDto },
  ) => void;
};

/** Set by «Pedir días libres» when it comes back (E-N11b, N11c). */
type AvailabilityParams = { daysOff?: SentRequest } | undefined;

export function AvailabilityScreen() {
  const navigation = useNavigation<AvailabilityNavigation>();
  const route = useRoute<{ key: string; name: string; params: AvailabilityParams }>();
  const fetcher = useStaffFetcher();
  const blocks = useListAvailabilityBlocks({
    fetcher,
    query: { refetchOnMount: "always" },
  });
  const daysOff = useOwnDaysOff();
  const queryKeys = [getListAvailabilityBlocksQueryKey(), daysOffQueryKey];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const tablet = useIsTablet();
  // Redesign N05T, N07T, N11T (decision 7): on a tablet the chosen block's
  // form, a new one, or the days-off request stands beside the list.
  const [chosen, setChosen] = useState<string | null>(null);
  // A changed block comes back as another one, chosen once the old one is gone.
  const [replacement, setReplacement] = useState<string | undefined>(undefined);
  // Bumped after a save or a fresh «Nuevo horario», so the form starts over.
  const [round, setRound] = useState(0);
  // Beside the list a sent request says so here (N11bT); on a phone the route does.
  const [sentHere, setSentHere] = useState<SentRequest | null>(null);
  const sent = awaitsAnswer(tablet ? sentHere : route.params?.daysOff, daysOff.items);
  const startNew = () => {
    setChosen("new");
    setRound((current) => current + 1);
  };
  const requestDaysOff = () => {
    if (!tablet) {
      navigation.navigate("RequestDaysOff");
      return;
    }
    setChosen("daysOff");
    setRound((current) => current + 1);
  };

  // Boards N05–N06: the band holds the title alone, and «Nuevo horario» ends the blocks (rule 27).
  const header = <RootHeader title="Mi disponibilidad" />;

  if (blocks.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando horarios">
          <BlocksLoading />
        </LoadingState>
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

  const listed = (id: string | null | undefined) => sorted.find((block) => block.id === id);
  const chosenId = !tablet
    ? null
    : chosen === "new" || chosen === "daysOff"
      ? chosen
      : ((listed(chosen) ?? listed(replacement) ?? sorted[0])?.id ?? "new");
  const chosenBlock = listed(chosenId);
  const detail = (
    <View style={styles.fill} testID="availability-form-panel">
      {chosenId === "daysOff" ? (
        <RequestDaysOffScreen
          embedded
          key={`days-off-${round}`}
          onDone={(request) => {
            setSentHere(request);
            setChosen(null);
          }}
        />
      ) : (
        <AvailabilityBlockFormScreen
          embedded
          key={`${chosenId ?? "new"}-${round}`}
          onDone={(replacementId) => {
            if (replacementId !== undefined) setChosen(chosenId);
            setReplacement(replacementId);
            setRound((current) => current + 1);
          }}
          route={{ params: chosenBlock === undefined ? {} : { block: chosenBlock } }}
        />
      )}
    </View>
  );
  const daysOffSection = (
    <DaysOffSection failed={daysOff.failed} items={daysOff.items} onRequest={requestDaysOff} />
  );
  const notice = <DaysOffNotice items={daysOff.items} sent={sent} />;

  if (sorted.length === 0) {
    // N06: the drawing and title, «Nuevo horario» and the outline «Pedir días libres».
    // Days off already asked for still list under it.
    const daysOffListed = (daysOff.items ?? []).length > 0;
    const empty = (
      <FootScrollView
        contentContainerStyle={[bodyScroll.content, styles.emptyContent]}
        refreshControl={refreshControl}
        style={bodyScroll.scroll}
      >
        {notice}
        <View style={surfaces.controls} testID="availability-empty">
          <StateScreen
            flush
            illustration={illustrations.empty}
            layout="ground"
            title="Aún no publicaste horarios"
          >
            <View style={styles.emptyActions}>
              {tablet ? null : (
                <PrimaryButton
                  label="Nuevo horario"
                  onPress={() => navigation.navigate("AvailabilityBlockForm")}
                  testID="availability-new-block"
                />
              )}
              {/* STB-043: the days already asked for bring their own link under it. */}
              {daysOffListed ? null : (
                <OutlinedButton
                  label="Pedir días libres"
                  onPress={requestDaysOff}
                  testID="availability-request-days-off"
                />
              )}
            </View>
          </StateScreen>
        </View>
        {daysOffListed ? daysOffSection : null}
      </FootScrollView>
    );
    if (tablet) {
      return (
        <Screen decoration="none" style={styles.screen}>
          <ListDetail
            detail={detail}
            list={
              <>
                {header}
                {empty}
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
        {empty}
      </Screen>
    );
  }

  const openBlock = (block: AvailabilityBlockDto) =>
    tablet ? setChosen(block.id) : navigation.navigate("AvailabilityBlockForm", { block });
  const list = (
    <FootScrollView
      contentContainerStyle={bodyScroll.content}
      refreshControl={refreshControl}
      style={bodyScroll.scroll}
      testID="availability-list"
    >
      {notice}
      <RowCard
        headingRoom={spacing.smLg}
        heading={`Horarios semanales · ${countLabel(sorted.length, "horario", "horarios")}`}
      >
        {sorted.map((block) => (
          <AvailabilityBlockRow
            block={block}
            key={block.id}
            onPress={() => openBlock(block)}
            selected={block.id === chosenId}
            tablet={tablet}
            today={today}
          />
        ))}
      </RowCard>
      {tablet ? (
        // N05T: beside the form, «Nuevo horario» turns to the outline; «Guardar» is the solid one.
        <OutlinedButton label="Nuevo horario" onPress={startNew} testID="availability-new-block" />
      ) : (
        // Redesign E-N05 (rule 27): «Nuevo horario» ends the weekly blocks.
        <PrimaryButton
          label="Nuevo horario"
          onPress={() => navigation.navigate("AvailabilityBlockForm")}
          testID="availability-new-block"
        />
      )}
      {daysOffSection}
    </FootScrollView>
  );

  if (tablet) {
    return (
      // Audit SF-09 (N05T, N07T): the shared 377 pt list with its hairline,
      // the page's header heading the list column.
      <Screen decoration="none" style={styles.screen}>
        <ListDetail
          detail={detail}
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
  emptyActions: { alignSelf: "stretch", gap: spacing.md },
  emptyContent: { flexGrow: 1, justifyContent: "center" },
  fill: { flex: 1 },
  screen: { paddingHorizontal: spacing.lg },
});
