import {
  getGetCurrentClientReferralsQueryKey,
  useGetCurrentClientReferrals,
} from "@pilates/api-contracts";
import {
  BandScrollView,
  BoneList,
  illustrationAspect,
  illustrations,
  LoadingState,
  QueryFailure,
  Screen,
  ScreenHeader,
  spacing,
  Text,
  usePullToRefresh,
  useRefetchOnFocus,
  useWideScreen,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import type { ReactNode } from "react";
import { Image, StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { useBackLabel } from "../ui/back-label";
import { ReferredList } from "./referral-parts";

/** «Tus invitadas» (follow-up 356): every friend who registered with her code. */
export function InviteesScreen() {
  const navigation = useNavigation();
  const fetcher = useClientFetcher();
  const wide = useWideScreen();
  const referrals = useGetCurrentClientReferrals({ fetcher });
  const queryKeys = [getGetCurrentClientReferralsQueryKey()];
  useRefetchOnFocus(queryKeys);
  const refreshControl = usePullToRefresh(queryKeys);
  const backLabel = useBackLabel();

  let content: ReactNode;
  if (referrals.isPending) {
    content = (
      <LoadingState label="Cargando tus invitadas">
        <BoneList rows={3} />
      </LoadingState>
    );
  } else if (referrals.isError || referrals.data.status !== 200) {
    content = (
      <QueryFailure
        label="No pudimos cargar tus invitaciones."
        onRetry={() => void referrals.refetch()}
      />
    );
  } else if (referrals.data.data.referrals.length === 0) {
    content = (
      <View style={styles.empty} testID="referrals-empty">
        <View
          style={[styles.giftBoxFrame, wide && styles.giftBoxWide]}
          testID="referrals-empty-frame"
        >
          <Image
            accessibilityElementsHidden
            importantForAccessibility="no-hide-descendants"
            source={illustrations.giftBox}
            style={styles.figure}
            testID="referrals-empty-figure"
          />
        </View>
        <Text style={styles.centered} variant="cuerpo">
          Aún no invitaste a nadie.
        </Text>
      </View>
    );
  } else {
    content = <ReferredList referred={referrals.data.data.referrals} />;
  }

  return (
    <Screen>
      <BandScrollView refreshControl={refreshControl}>
        <ScreenHeader backLabel={backLabel} onBack={() => navigation.goBack()} tabletWidth={640} />
        <View style={[styles.page, wide && styles.column]} testID="invitees-column">
          <Text accessibilityRole="header" variant="titulo-pagina">
            Tus invitadas
          </Text>
          {content}
        </View>
      </BandScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  centered: { textAlign: "center" },
  column: { alignSelf: "center", maxWidth: 640, paddingTop: 16 },
  empty: { alignItems: "center", gap: spacing.xl, paddingTop: 56 },
  // A bundled drawing brings its own height, which wins over an aspectRatio.
  figure: { height: "100%", width: "100%" },
  // Both sizes are given: a maxWidth would leave the height of the whole column.
  giftBoxFrame: { height: 283 / illustrationAspect.giftBox, width: 283 },
  giftBoxWide: { height: 377 / illustrationAspect.giftBox, width: 377 },
  page: { gap: 14, width: "100%" },
});
