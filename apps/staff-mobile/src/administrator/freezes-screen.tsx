import {
  type FreezeReviewDto,
  useListDecidedFreezes,
  useListRequestedFreezes,
} from "@pilates/api-contracts";
import {
  BrandToast,
  DetailPanel,
  FootScrollView,
  illustrations,
  ListDetail,
  LoadingState,
  QueryFailure,
  Screen,
  spacing,
  StateScreen,
  useListDetail,
  useStickyNotice,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { StyleSheet, View } from "react-native";

import { PauseDetailPanel } from "../health-pause/pause-detail-panel";
import { wholeReviews } from "../health-pause/whole-pause";
import type { HealthPauseDetailParams } from "../navigation/staff-route-params";
import { bodyScroll, RowCard } from "../ui/card-pieces";
import { readFailed } from "../query-reads";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { freezeDecidedDetail } from "./freeze-format";
import { FreezeRow } from "./freeze-row";
import { ReviewFreezeScreen } from "./review-freeze-screen";
import { useIsTablet } from "../ui/use-is-tablet";
import { ReviewColumn } from "../ui/review-column";

type FreezesNavigation = {
  goBack: () => void;
  navigate: {
    (screen: "HealthPauseDetail", params: HealthPauseDetailParams): void;
    (screen: "ReviewFreeze", params: { freezeId: string }): void;
  };
  setParams: (params: { notice: undefined }) => void;
};

/** E-D45: a health pause opens its own detail, not a request's review. */
const healthPauseOf = (freeze: FreezeReviewDto): HealthPauseDetailParams | null =>
  freeze.kind === "health" && freeze.clientId !== undefined
    ? {
        clientId: freeze.clientId,
        clientName: freeze.clientName,
        clientPhoto: freeze.clientPhoto,
        pauseId: freeze.id,
      }
    : null;

/**
 * CON Pausas, opened from Pagos (owner, 2026-11-02): the requests
 * still to decide, then the decided ones (walkthrough finding 52). The title
 * sits in the bar as on its Accesos siblings, Facturas and Cancelar una clase.
 */
export function FreezesScreen({ route }: { route?: { params?: { notice?: string } } }) {
  const navigation = useNavigation<FreezesNavigation>();
  const fetcher = useStaffFetcher();
  const requested = useListRequestedFreezes({ fetcher, query: { refetchOnMount: "always" } });
  const decided = useListDecidedFreezes({ fetcher, query: { refetchOnMount: "always" } });
  const header = <BackBar column onBack={() => navigation.goBack()} title="Pausas" />;
  // Audit E1 (decision 7, D07T): on a tablet the chosen request stands beside the list.
  const tablet = useIsTablet();
  const toDecide = requested.data?.status === 200 ? requested.data.data : [];
  const done = decided.data?.status === 200 ? wholeReviews(decided.data.data) : [];
  const listed = [...toDecide, ...done].map((freeze) => freeze.id);
  const panel = useListDetail(listed);
  // A removed health pause leaves the list for good, so the panel lets it go too.
  const settled =
    requested.data?.status === 200 &&
    decided.data?.status === 200 &&
    !requested.isFetching &&
    !decided.isFetching;
  if (settled && panel.chosenId !== null && !listed.includes(panel.chosenId)) panel.close();
  const split = tablet && panel.chosenId !== null;
  const open = (freeze: FreezeReviewDto) => {
    const health = healthPauseOf(freeze);
    if (split) panel.choose(freeze.id);
    else if (health !== null) navigation.navigate("HealthPauseDetail", health);
    else navigation.navigate("ReviewFreeze", { freezeId: freeze.id });
  };
  const chosenRow = done.find(({ id }) => id === panel.chosenId);
  const chosenHealth = chosenRow === undefined ? null : healthPauseOf(chosenRow);
  // «Le avisamos a Andrea.», carried back by the health pause she ended or changed.
  const forgetNotice = () => navigation.setParams({ notice: undefined });
  const notice = useStickyNotice(route?.params?.notice, forgetNotice);
  const toast = notice === null ? null : <BrandToast onClose={forgetNotice} title={notice} />;

  if (requested.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando pausas" />
      </Screen>
    );
  }
  if (requested.isError || requested.data.status !== 200) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure
          label="No pudimos cargar las pausas."
          onRetry={() => void requested.refetch()}
        />
      </Screen>
    );
  }

  const freezes = toDecide;
  const decidedFreezes = done;
  const list = (
    <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
      {/* Redesign round 2 (E-D07, E-D08): no explanation, the list says itself. */}
      {freezes.length === 0 ? (
        <View style={styles.empty}>
          <StateScreen
            figureSize={104}
            icon="hourglass"
            illustration={illustrations.empty}
            layout="inList"
            title="No hay solicitudes por revisar"
          />
        </View>
      ) : (
        <RowCard label={`Por revisar · ${freezes.length}`}>
          {freezes.map((freeze) => (
            <FreezeRow
              accessibilityLabel={`Revisar la pausa de ${freeze.clientName}`}
              freeze={freeze}
              key={freeze.id}
              note={freeze.reason}
              onPress={() => open(freeze)}
              selected={split && freeze.id === panel.chosenId}
            />
          ))}
        </RowCard>
      )}
      {readFailed(decided) ? (
        <RowCard label="Decididas">
          <QueryFailure
            label="No pudimos cargar las pausas."
            onRetry={() => void decided.refetch()}
            variant="inCard"
          />
        </RowCard>
      ) : decidedFreezes.length === 0 ? null : (
        <RowCard label="Decididas">
          {decidedFreezes.map((freeze) => (
            <FreezeRow
              accessibilityLabel={`Ver la pausa de ${freeze.clientName}`}
              freeze={freeze}
              key={freeze.id}
              note={freezeDecidedDetail(freeze)}
              onPress={() => open(freeze)}
              selected={split && freeze.id === panel.chosenId}
            />
          ))}
        </RowCard>
      )}
    </FootScrollView>
  );

  if (split && panel.chosenId !== null) {
    return (
      <Screen style={styles.screen}>
        <ListDetail
          detail={
            chosenHealth === null ? (
              <DetailPanel onClose={panel.close}>
                <ReviewFreezeScreen
                  key={panel.chosenId}
                  onDecided={forgetNotice}
                  route={{ params: { freezeId: panel.chosenId } }}
                />
              </DetailPanel>
            ) : (
              <PauseDetailPanel
                key={panel.chosenId}
                onClose={panel.close}
                onErased={forgetNotice}
                params={chosenHealth}
              />
            )
          }
          list={
            <>
              {header}
              {list}
            </>
          }
        />
        {toast}
      </Screen>
    );
  }
  return (
    <Screen style={styles.screen}>
      {header}
      <ReviewColumn>{list}</ReviewColumn>
      {toast}
    </Screen>
  );
}

const styles = StyleSheet.create({
  // E-D08: 8 over and under it, where the state's own air is 24.
  empty: { marginVertical: -16 },
  screen: { paddingHorizontal: spacing.lg },
});
