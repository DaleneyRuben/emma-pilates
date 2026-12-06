import { useListDecidedFreezes, useListRequestedFreezes } from "@pilates/api-contracts";
import {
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
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { StyleSheet } from "react-native";

import { bodyScroll, RowCard, SoftNote } from "../ui/card-pieces";
import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { freezeDecidedDetail } from "./freeze-format";
import { FreezeRow } from "./freeze-row";
import { ReviewFreezeScreen } from "./review-freeze-screen";
import { useIsTablet } from "../ui/use-is-tablet";

type FreezesNavigation = {
  goBack: () => void;
  navigate: (screen: "ReviewFreeze", params: { freezeId: string }) => void;
};

/**
 * CON Congelamientos, opened from Pagos (owner, 2026-11-02): the requests
 * still to decide, then the decided ones (walkthrough finding 52). The title
 * sits in the bar as on its Accesos siblings, Facturas and Cancelar una clase.
 */
export function FreezesScreen() {
  const navigation = useNavigation<FreezesNavigation>();
  const fetcher = useStaffFetcher();
  const requested = useListRequestedFreezes({ fetcher, query: { refetchOnMount: "always" } });
  const decided = useListDecidedFreezes({ fetcher, query: { refetchOnMount: "always" } });
  const header = <BackBar onBack={() => navigation.goBack()} title="Congelamientos" />;
  // Audit E1 (decision 7, D07T): on a tablet the chosen request stands beside the list.
  const tablet = useIsTablet();
  const toDecide = requested.data?.status === 200 ? requested.data.data : [];
  const done = decided.data?.status === 200 ? decided.data.data : [];
  const panel = useListDetail([...toDecide, ...done].map((freeze) => freeze.id));
  const split = tablet && panel.chosenId !== null;
  const open = (freezeId: string) =>
    split ? panel.choose(freezeId) : navigation.navigate("ReviewFreeze", { freezeId });

  if (requested.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando congelamientos" />
      </Screen>
    );
  }
  if (requested.isError || requested.data.status !== 200) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure
          label="No pudimos cargar los congelamientos."
          onRetry={() => void requested.refetch()}
        />
      </Screen>
    );
  }

  const freezes = toDecide;
  // An older API has no decided list: the section is simply left out.
  const decidedFreezes = done;
  const list = (
    <FootScrollView contentContainerStyle={bodyScroll.content} style={bodyScroll.scroll}>
      {/* E-D07: the note opens the list as a soft aside, not on the band. */}
      <SoftNote
        icon="snowflake"
        message="Pausan el plan de la clienta. Los días congelados se suman a su vencimiento."
      />
      {freezes.length === 0 ? (
        <StateScreen
          figureSize={104}
          icon="hourglass"
          illustration={illustrations.side}
          layout="inList"
          note="Te avisamos cuando una clienta pida pausar su plan."
          title="No hay solicitudes por revisar"
        />
      ) : (
        <RowCard label={`Por revisar · ${freezes.length}`}>
          {freezes.map((freeze) => (
            <FreezeRow
              accessibilityLabel={`Revisar congelamiento de ${freeze.clientName}`}
              freeze={freeze}
              key={freeze.id}
              note={freeze.reason}
              onPress={() => open(freeze.id)}
              selected={split && freeze.id === panel.chosenId}
            />
          ))}
        </RowCard>
      )}
      {decidedFreezes.length === 0 ? null : (
        <RowCard label="Decididas">
          {decidedFreezes.map((freeze) => (
            <FreezeRow
              accessibilityLabel={`Ver congelamiento de ${freeze.clientName}`}
              freeze={freeze}
              key={freeze.id}
              note={freezeDecidedDetail(freeze)}
              onPress={() => open(freeze.id)}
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
            <DetailPanel onClose={panel.close}>
              <ReviewFreezeScreen
                key={panel.chosenId}
                route={{ params: { freezeId: panel.chosenId } }}
              />
            </DetailPanel>
          }
          list={
            <>
              {header}
              {list}
            </>
          }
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
  screen: { paddingHorizontal: spacing.lg },
});
