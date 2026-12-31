import type { PastCampaignDto } from "@pilates/api-contracts";
import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { isApiError } from "../api/problem";
import { PageHeader } from "../components/page/page-header";
import { PageNotice } from "../components/page/page-notice";
import { LoadingNotice, QueryFailure } from "../components/page/query-failure";
import { DataTable } from "../components/table/data-table";
import type { RowCard } from "../components/table/list-row";
import { Button } from "../components/ui/button";
import { IconDisc } from "../components/ui/icon-disc";
import { Gift } from "../components/ui/icons";
import { ConfirmDialog } from "../components/ui/confirm-dialog";
import {
  campaignsGivenBefore,
  givenOn,
  grantedLine,
  owedLine,
  pastCampaignLine,
  type LostGrant,
} from "./campaign-copy";
import {
  campaignSchema,
  classesEach,
  type CampaignInput,
  type CampaignOutput,
} from "./campaign-form";
import { CampaignPanel } from "./campaign-panel";
import {
  campaignPreviewQueryOptions,
  useCampaignGrant,
} from "./campaign-queries";

const failureMessage = (error: unknown): string => {
  if (!isApiError(error)) {
    return "No pudimos dar las clases. Inténtalo de nuevo.";
  }
  if (error.code === "administration_access_denied") {
    return "No tienes permiso para crear una campaña.";
  }
  return "No pudimos dar las clases. Inténtalo de nuevo.";
};

const sameCampaign = (sent: CampaignOutput, now: CampaignInput): boolean =>
  sent.name === now.name.trim() && sent.classes === classesEach(now.classes);

const historyColumns: ColumnDef<PastCampaignDto>[] = [
  { accessorKey: "name", header: "Campaña" },
];

// The API keeps each campaign's name and its latest grant only, so the
// history has no count of Clients or classes (FIX-091 gap).
const campaignRow = (campaign: PastCampaignDto): RowCard => ({
  avatar: (
    <IconDisc>
      <Gift size={20} aria-hidden="true" />
    </IconDisc>
  ),
  title: campaign.name,
  aside: (
    <span className="tipo-compacto-500 tabular">
      {givenOn(campaign.grantedAt)}
    </span>
  ),
});

// AW21 (BKM-015): the Administrator grants extra classes for a campaign, a
// start of year or a holiday, to every active Client, founders included
// (FIX-064). A Client without a current Plan is named: her next Plan collects
// the classes. Never a discount. FIX-091 (W13 A): the campaigns already
// given, and the form in the «Nueva campaña» panel.
export function CampaignPage() {
  const preview = useQuery(campaignPreviewQueryOptions());
  const queryClient = useQueryClient();
  const grant = useCampaignGrant();
  const [panelOpen, setPanelOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [failure, setFailure] = useState<string | null>(null);
  const [lost, setLost] = useState<LostGrant | null>(null);
  const [result, setResult] = useState<{
    granted: number;
    classes: number;
    owed: string | null;
  } | null>(null);
  const form = useForm<CampaignInput, unknown, CampaignOutput>({
    resolver: zodResolver(campaignSchema),
    defaultValues: { name: "", classes: "1" },
  });

  // Closing the panel discards what was typed (side-panel convention).
  const changePanel = (open: boolean) => {
    if (!open) form.reset();
    setFailure(null);
    setPanelOpen(open);
  };

  const readGiven = () =>
    queryClient.invalidateQueries({
      queryKey: campaignPreviewQueryOptions().queryKey,
    });

  // After a lost answer the campaigns given are read again before asking, and
  // one that turns out to be given is shown in the panel first.
  const ask = async () => {
    setFailure(null);
    if (lost !== null && preview.isPaused) {
      setFailure(failureMessage(null));
      return;
    }
    if (lost !== null && (preview.isError || preview.isFetching)) {
      const typed = campaignSchema.parse(form.getValues());
      const read = await preview.refetch();
      // Changed or closed while it was read: nothing to ask any more.
      if (!sameCampaign(typed, form.getValues())) return;
      if (read.isError || read.data === undefined) {
        setFailure(failureMessage(read.error));
        return;
      }
      const past = read.data.pastCampaigns ?? [];
      if (
        pastCampaignLine(
          typed.name,
          campaignsGivenBefore(typed, past, lost),
        ) !== null
      ) {
        return;
      }
    }
    setConfirming(true);
  };

  const confirm = async () => {
    const values = campaignSchema.parse(form.getValues());
    const past = campaignsGivenBefore(
      values,
      preview.data?.pastCampaigns ?? [],
      lost,
    );
    try {
      const granted = await grant.mutateAsync(values);
      setLost(null);
      // An older backend answers without `owed`.
      const owed = granted.owed ?? [];
      setResult({
        granted: granted.granted.length + owed.length,
        classes: granted.classes,
        owed: owedLine(owed),
      });
      // Walkthrough finding 92: an empty form cannot give the classes twice,
      // and the refreshed preview now names this campaign as given.
      form.reset();
      void readGiven();
      setConfirming(false);
      setPanelOpen(false);
    } catch (error) {
      setFailure(failureMessage(error));
      setConfirming(false);
      // The classes may have been given: only the answer is missing.
      setLost({ ...values, past });
      void readGiven();
    }
  };

  return (
    <div className="flex flex-col gap-3 md:gap-5">
      <PageHeader
        title="Clases de campaña"
        subtitle="No cambia ningún precio."
        actions={
          // RW-campana-error: it stays, waiting for the Clients it counts.
          <Button
            variant={panelOpen ? "secondary" : "primary"}
            disabled={preview.data === undefined}
            onClick={() => changePanel(true)}
          >
            <Gift size={18} aria-hidden="true" />
            Nueva campaña
          </Button>
        }
      />
      {result === null ? null : (
        <PageNotice>
          {`${grantedLine(result.granted, result.classes)} ${result.owed ?? ""}`.trim()}
        </PageNotice>
      )}
      {preview.isPending ? (
        <LoadingNotice>Cargando las clientas…</LoadingNotice>
      ) : preview.data === undefined ? (
        <QueryFailure
          error={preview.error}
          what="las clientas de la campaña"
          onRetry={() => void preview.refetch()}
        />
      ) : (
        <>
          <section aria-label="Campañas dadas" className="flex flex-col gap-3">
            <DataTable
              columns={historyColumns}
              // An older backend answers without `pastCampaigns`.
              rows={preview.data.pastCampaigns ?? []}
              rowId={(campaign) => campaign.name}
              asRows
              card={campaignRow}
              emptyMessage="Aún no diste ninguna campaña."
            />
          </section>
          <CampaignPanel
            open={panelOpen}
            onOpenChange={changePanel}
            form={form}
            preview={preview.data}
            lost={lost}
            failure={failure}
            onSubmit={() => void ask()}
          />
        </>
      )}
      <ConfirmDialog
        open={confirming}
        onOpenChange={setConfirming}
        title="¿Dar las clases de campaña?"
        confirmLabel="Confirmar campaña"
        tone="primary"
        busy={grant.isPending}
        onConfirm={() => void confirm()}
      >
        <p>
          Cada clienta activa recibe las clases: en su plan vigente o, si no
          tiene uno, en su próximo plan. Ningún precio cambia.
        </p>
      </ConfirmDialog>
    </div>
  );
}
