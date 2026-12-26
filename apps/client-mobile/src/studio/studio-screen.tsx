import { useListBranches } from "@pilates/api-contracts";
import {
  LoadingState,
  QueryFailure,
  Screen,
  ScreenTopBar,
  SectionTitle,
  spacing,
  FootScrollView,
} from "@pilates/mobile-core";

import { useTitleGap } from "../ui/title-gap";
import { useNavigation } from "@react-navigation/native";
import { StyleSheet, View } from "react-native";

import { useClientFetcher } from "../client-fetcher";
import { ProfileRow, ProfileRowCard } from "../profile/profile-rows";
import { BranchCard } from "./branch-card";
import { RuleRow } from "./rule-row";
import { firstClassTips } from "./studio-rules";

type StudioNavigation = { goBack: () => void; navigate: (route: "StudioRules") => void };

/**
 * Follow-up 332: «El estudio» from Perfil › Ayuda. One Branch reads as the
 * studio, with the first-class guide (M2); two or more are a card each (M3).
 * No opening hours: the schedule is in Reservar.
 */
export function StudioScreen() {
  const titleGap = useTitleGap({ tablet: spacing.smd });
  const navigation = useNavigation<StudioNavigation>();
  const fetcher = useClientFetcher();
  const branches = useListBranches({ fetcher });
  const list = branches.data?.status === 200 ? branches.data.data : null;

  const rulesLink = (
    <View style={styles.rulesLink} testID="studio-rules-link">
      <ProfileRowCard>
        <ProfileRow
          detail="Cancelaciones, faltas y tu plan"
          icon="info"
          label="Cómo funciona el estudio"
          onPress={() => navigation.navigate("StudioRules")}
        />
      </ProfileRowCard>
    </View>
  );

  return (
    <Screen style={titleGap}>
      <ScreenTopBar
        backLabel="Perfil"
        fullBleed
        onBack={() => navigation.goBack()}
        title="El estudio"
      />
      {list === null ? (
        branches.isPending ? (
          <LoadingState label="Cargando el estudio" shape="detail" />
        ) : (
          <QueryFailure
            label="No pudimos cargar el estudio."
            onRetry={() => void branches.refetch()}
          />
        )
      ) : (
        <FootScrollView contentContainerStyle={styles.content}>
          {list.length === 1 ? (
            <>
              <BranchCard branch={list[0]} />
              <View>
                <SectionTitle>Tu primera clase</SectionTitle>
                <ProfileRowCard>
                  {Object.values(firstClassTips).map((tip) => (
                    <RuleRow
                      detail={tip.detail}
                      icon={tip.icon}
                      key={tip.title}
                      title={tip.title}
                    />
                  ))}
                </ProfileRowCard>
              </View>
            </>
          ) : (
            <View style={styles.branches}>
              <SectionTitle>Sucursales</SectionTitle>
              {list.map((branch) => (
                <BranchCard branch={branch} compact key={branch.id} />
              ))}
            </View>
          )}
          {rulesLink}
        </FootScrollView>
      )}
    </Screen>
  );
}

const styles = StyleSheet.create({
  branches: { gap: spacing.smLg },
  content: { gap: spacing.smLg, paddingBottom: spacing.xl },
  // 344u: 24 pt under the block above, each with its own lines.
  rulesLink: { marginTop: spacing.mdLg },
});
