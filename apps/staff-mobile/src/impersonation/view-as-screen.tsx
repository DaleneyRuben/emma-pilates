import { useListBranches, useListStaffMembers, type StaffMemberDto } from "@pilates/api-contracts";
import {
  ConfirmationSheet,
  EmptyState,
  FootScrollView,
  illustrations,
  LoadingState,
  NoticeRow,
  QueryFailure,
  Screen,
  SheetFact,
  spacing,
} from "@pilates/mobile-core";
import { useNavigation } from "@react-navigation/native";
import { useMemo, useState } from "react";
import { StyleSheet, View } from "react-native";

import { staffRoleLabel } from "@pilates/api-contracts";
import { useStaffFetcher } from "../staff-fetcher";
import { bodyScroll, RowCard } from "../ui/card-pieces";
import { BackBar } from "../ui/back-bar";
import { PersonRow } from "../ui/person-row";
import { createImpersonationApi } from "./impersonation-api";
import { useImpersonation } from "./impersonation-context";

type ImpersonableRole = "trainer" | "assistant" | "nutritionist" | "coordinator";
const roleOrder: ImpersonableRole[] = ["trainer", "assistant", "nutritionist", "coordinator"];
const isImpersonable = (
  member: StaffMemberDto,
): member is StaffMemberDto & { role: ImpersonableRole } => member.role !== "administrator";

// S24 (FUT-001, v2): the active team, never another Administrator.
export function ViewAsScreen() {
  const navigation = useNavigation<{ goBack: () => void }>();
  const fetcher = useStaffFetcher();
  const { refreshSession } = useImpersonation();
  const api = useMemo(() => createImpersonationApi(fetcher), [fetcher]);
  const [failure, setFailure] = useState<string | null>(null);
  const [confirming, setConfirming] = useState<StaffMemberDto | null>(null);
  const [busy, setBusy] = useState(false);
  const members = useListStaffMembers(
    { status: "active", pageSize: 100 },
    { fetcher, query: { refetchOnMount: "always" } },
  );
  const branches = useListBranches({ fetcher });
  const branchNames = new Map(
    (branches.data?.status === 200 ? branches.data.data : []).map((branch) => [
      branch.id,
      branch.name,
    ]),
  );
  const header = (
    <BackBar
      tabletWidth={560}
      back="Perfil"
      onBack={() => navigation.goBack()}
      title="Ver la app como…"
    />
  );

  if (members.isPending) {
    return (
      <Screen style={styles.screen}>
        {header}
        <LoadingState label="Cargando personal" />
      </Screen>
    );
  }
  if (members.isError || members.data.status !== 200) {
    return (
      <Screen style={styles.screen}>
        {header}
        <QueryFailure
          label="No pudimos cargar al personal."
          onRetry={() => void members.refetch()}
        />
      </Screen>
    );
  }

  const people = members.data.data.items
    .filter(isImpersonable)
    .sort((a, b) => roleOrder.indexOf(a.role) - roleOrder.indexOf(b.role));
  const firstName = confirming === null ? "" : (confirming.name.split(" ")[0] ?? confirming.name);
  const start = async () => {
    if (confirming === null) return;
    setBusy(true);
    setFailure(null);
    try {
      await api.start(confirming.id);
      await refreshSession();
    } catch {
      setFailure("No pudimos empezar a ver la app como esa persona. Inténtalo de nuevo.");
      // The server may have recorded the start all the same, and then only the
      // strip of that session lets her leave.
      await refreshSession().catch(() => undefined);
    } finally {
      setBusy(false);
      setConfirming(null);
    }
  };

  const branchesOf = (member: StaffMemberDto) =>
    member.branchIds.length === 0
      ? "Todas las sucursales"
      : member.branchIds
          .map((id) => branchNames.get(id) ?? "")
          .filter(Boolean)
          .join(", ");

  return (
    <Screen style={styles.screen}>
      {header}
      <FootScrollView
        contentContainerStyle={[bodyScroll.content, styles.content]}
        style={bodyScroll.scroll}
      >
        {/* Redesign round 2 (E-D23): no intro, the sheet says what it means. */}
        {failure === null ? null : (
          <View accessibilityLabel={failure} accessibilityRole="alert">
            {/* E-D23b: errors are red (§7b). */}
            <NoticeRow bordered danger message={failure} />
          </View>
        )}
        {people.length === 0 ? (
          <EmptyState
            illustration={illustrations.empty}
            title="Nadie a quien ver todavía"
            variant="plain"
          />
        ) : (
          <RowCard heading="El equipo">
            {people.map((member) => (
              <PersonRow
                accessibilityLabel={member.name}
                detail={[staffRoleLabel(member.role, member.gender), branchesOf(member)]
                  .filter(Boolean)
                  .join(" · ")}
                key={member.id}
                name={member.name}
                onPress={() => setConfirming(member)}
                testID={`view-as-${member.id}`}
              />
            ))}
          </RowCard>
        )}
      </FootScrollView>
      {/* S24's sheet (UX-002): the solid action, since starting is not destructive. */}
      <ConfirmationSheet
        busy={busy}
        confirmLabel={`Sí, ver como ${firstName}`}
        confirmTestID="view-as-confirm"
        onConfirm={() => void start()}
        onDismiss={() => setConfirming(null)}
        testID="view-as-sheet"
        title={`¿Ver la app como ${confirming?.name ?? ""}?`}
        tone="primary"
        visible={confirming !== null}
      >
        {/* E-D24: two facts, each on its 36 pt disc. */}
        <SheetFact icon="clock" size="small" text="Durante 30 minutos verás sus clases" />
        <SheetFact
          icon="person"
          size="small"
          text="Sus datos privados no se ven y lo que hagas queda a tu nombre."
        />
      </ConfirmationSheet>
    </Screen>
  );
}

const styles = StyleSheet.create({
  // S24: a 560 pt column on the tablet, the full width on a phone.
  content: {
    alignSelf: "center",
    maxWidth: 560,
    paddingHorizontal: 0,
    width: "100%",
  },
  screen: { paddingHorizontal: spacing.lg },
});
