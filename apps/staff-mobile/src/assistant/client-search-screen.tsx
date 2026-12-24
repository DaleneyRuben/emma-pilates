import { colors, listColumnWidth, Screen, spacing } from "@pilates/mobile-core";
import { staffRoleLabel, useGetCurrentStaffMemberProfile } from "@pilates/api-contracts";
import { useNavigation } from "@react-navigation/native";
import { Keyboard, StyleSheet, View } from "react-native";

import { usePendingInvoices, waitingFigure } from "../invoices/invoices-screen";
import { useStaffFetcher } from "../staff-fetcher";
import { useStaffRole } from "../staff-role";
import { RootHeader } from "../ui/root-header";
import { useAssistantWorkspace } from "./assistant-workspace";
import { ClientDetailPanel } from "./client-panel";
import {
  ClientSearchField,
  ClientSearchResults,
  ClientSearchShortcuts,
  NewClientLink,
  useClientSearch,
} from "./client-search-parts";
import { FootColumn } from "../ui/foot-column";

export type ClientSearchNavigation = {
  navigate: {
    (screen: "NewClient" | "Invoices"): void;
    (screen: "ClientOverview", params: { clientId: string }): void;
  };
};

export function ClientSearchScreen() {
  // Tester 5b: a reset (a Client created from the search) remounts it empty.
  const { searchResets } = useAssistantWorkspace();
  return <ClientSearchBody key={searchResets} />;
}

function ClientSearchBody() {
  const navigation = useNavigation<ClientSearchNavigation>();
  const fetcher = useStaffFetcher();
  const search = useClientSearch();
  const { searching } = search;
  const workspace = useAssistantWorkspace();
  const selectedId = workspace.split ? workspace.panel?.clientId : undefined;
  const open = (clientId: string) => {
    if (!workspace.split) {
      navigation.navigate("ClientOverview", { clientId });
      return;
    }
    // The search field stays beside the panel, so a keyboard left open would
    // swallow the panel's first tap.
    Keyboard.dismiss();
    workspace.show({ view: "overview", clientId });
  };

  // FIX-044: the Assistant has no Pagos tab, so the invoices still to upload
  // open from here (design E3); the Coordinator's moved to her Inicio (E-C04).
  const invoices = usePendingInvoices();
  const profile = useGetCurrentStaffMemberProfile({ fetcher });
  const member = profile.data?.status === 200 ? profile.data.data : undefined;
  const role = useStaffRole();
  const roleLabel = staffRoleLabel(role, member?.gender);
  const eyebrow =
    member?.branches.length === 1 ? `${roleLabel} · ${member.branches[0]?.name}` : roleLabel;

  const newClient = () => navigation.navigate("NewClient");
  const content = (
    <>
      <RootHeader bell eyebrow={eyebrow} label="Buscar clienta" title="Buscar clienta">
        <ClientSearchField search={search} />
      </RootHeader>
      {searching ? (
        <ClientSearchResults
          newClientLink={<NewClientLink onPress={newClient} />}
          onNewClient={newClient}
          onOpen={open}
          search={search}
          selectedId={selectedId}
          wrapperReachesFoot={workspace.split}
        />
      ) : (
        <ClientSearchShortcuts
          invoiceCount={waitingFigure(invoices)}
          onInvoices={role === "coordinator" ? undefined : () => navigation.navigate("Invoices")}
          onNewClient={newClient}
        />
      )}
    </>
  );

  if (!workspace.split) {
    return <Screen style={styles.screen}>{content}</Screen>;
  }
  return (
    // E-C18T to E-C23T: no branch behind a health pause's steps, whose links it would cross.
    <Screen
      decoration={workspace.panel?.view.startsWith("pause") ? "none" : undefined}
      style={styles.split}
    >
      <FootColumn style={styles.searchPanel} testID="client-search-panel">
        {content}
      </FootColumn>
      <View style={styles.detailPanel}>
        <ClientDetailPanel />
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  detailPanel: { flex: 1 },
  screen: { gap: spacing.md, paddingHorizontal: spacing.lg },
  // E-C01T: the boards' 377 pt list column, ruled rosa 200 as ListDetail's.
  searchPanel: {
    borderRightColor: colors.borderSoft,
    borderRightWidth: 1,
    gap: spacing.md,
    paddingRight: spacing.lg,
    width: listColumnWidth,
  },
  split: { flexDirection: "row", paddingRight: 0 },
});
