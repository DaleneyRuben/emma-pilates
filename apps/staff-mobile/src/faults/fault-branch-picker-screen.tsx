import { useGetCurrentStaffMemberProfile, useListBranches } from "@pilates/api-contracts";
import {
  FootScrollView,
  LoadingState,
  QueryFailure,
  Screen,
  SectionTitle,
  spacing,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { StyleSheet, View } from "react-native";

import { useStaffFetcher } from "../staff-fetcher";
import { BackBar } from "../ui/back-bar";
import { bodyScroll } from "../ui/card-pieces";
import { PlainRow, PlainRowGroup } from "../ui/plain-rows";
import { useIsTablet } from "../ui/use-is-tablet";

type PickerNavigation = {
  goBack: () => void;
  replace: (screen: "ReportFault", params: { branchId: string }) => void;
};

/**
 * E-I17, E-I17T: before reporting a fault from Perfil, a Trainer or an
 * Assistant who works in more than one Branch says where the equipment is.
 * The form replaces this step, so its back control and «Listo» return to
 * Perfil (E-I10e, E-I13b).
 */
export function FaultBranchPickerScreen() {
  const navigation = useNavigation<PickerNavigation>();
  const fetcher = useStaffFetcher();
  const tablet = useIsTablet();
  const profile = useGetCurrentStaffMemberProfile({ fetcher });
  // Her Branches carry no address; the studio's list does.
  const directory = useListBranches({ fetcher });
  const header = (
    <BackBar
      tabletWidth={560}
      back="Perfil"
      onBack={() => navigation.goBack()}
      title="Reportar una falla"
    />
  );

  if (profile.isPending)
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando sucursales" />
      </Screen>
    );
  if (profile.isError || profile.data?.status !== 200)
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure
          label="No pudimos cargar tus sucursales."
          onRetry={() => void profile.refetch()}
        />
      </Screen>
    );

  const addresses = directory.data?.status === 200 ? directory.data.data : [];
  const addressOf = (id: string) => addresses.find((branch) => branch.id === id)?.address;

  return (
    <Screen style={styles.screen}>
      {header}
      <FootScrollView
        contentContainerStyle={[bodyScroll.content, tablet && styles.tablet]}
        style={bodyScroll.scroll}
      >
        <View style={styles.block} testID="fault-branch-picker">
          <SectionTitle>¿En qué sucursal está el equipo?</SectionTitle>
          <PlainRowGroup>
            {profile.data.data.branches.map((branch) => (
              <PlainRow
                detail={addressOf(branch.id)}
                key={branch.id}
                label={branch.name}
                onPress={() => navigation.replace("ReportFault", { branchId: branch.id })}
                testID={`fault-branch-${branch.id}`}
              />
            ))}
          </PlainRowGroup>
        </View>
      </FootScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  block: { gap: spacing.smLg },
  screen: { paddingHorizontal: spacing.lg },
  // E-I17T: the list sits in the centred 560 pt column, as the form does.
  tablet: { alignSelf: "center", maxWidth: 560, paddingHorizontal: 0, width: "100%" },
});
