import type { AdminClientDetailDto } from "@pilates/api-contracts";
import { useQuery } from "@tanstack/react-query";
import { Pencil } from "../../components/ui/icons";
import { useId, useState } from "react";
import { isApiError } from "../../api/problem";
import {
  LoadingNotice,
  QueryFailure,
} from "../../components/page/query-failure";
import { ActionButton, ActionList } from "../../components/panel/action-rows";
import { PageNotice } from "../../components/page/page-notice";
import { SidePanelBody } from "../../components/panel/side-panel";
import { SummaryBlock, SummaryRow } from "../../components/panel/summary-rows";
import { InlineError } from "../../components/ui/inline-error";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { useAdminRole, type AdminRole } from "../../session/admin-role";
import { hasActivePlan } from "./active-plan";
import { AllowanceAdjustmentAction } from "./allowance-adjustment-action";
import { ClientAcquisitionBlock } from "./client-acquisition-block";
import { ClientBouncedEmail } from "./client-bounced-email";
import { ClientBookingsTab } from "./client-bookings-tab";
import { clientDetailQueryOptions } from "./client-detail-query";
import { ClientEvaluationsTab } from "./client-evaluations-tab";
import { isPaused, ordinaryPause } from "./client-pause";
import { ClientFileTabs, type ClientFileTab } from "./client-file-tabs";
import { ClientNextClass } from "./client-next-class";
import { ClientPaymentsTab } from "./client-payments-tab";
import { ClientPendingActivation } from "./client-pending-activation";
import { ClientPhone } from "./client-phone";
import { ClientPlanBlock } from "./client-plan-block";
import { ClientProfileForm } from "./client-profile-form";
import { CloseClientAccountAction } from "./close-client-account-action";
import { HealthPauseAction } from "./health-pause/health-pause-action";
import { HealthPauseBlock } from "./health-pause/health-pause-block";
import { firstNameOf } from "./health-pause/health-pause-copy";
import { healthPausesQueryOptions } from "./health-pause/health-pause-queries";
import { wholePauses } from "./health-pause/whole-pauses";

// Her actions, together at the end of Resumen. The Coordinator only corrects
// the name and phone (ADR-0102). A deactivated account keeps only the
// Plan's classes (AW22: nothing left to edit or close).
function ClientActions({
  client,
  role,
  pausable,
  onPaused,
  onEdit,
  onClosed,
}: {
  client: AdminClientDetailDto;
  role: AdminRole;
  /** She has or had a Plan, and no health pause running or ahead. */
  pausable: boolean;
  onPaused: (notified: boolean) => void;
  onEdit: () => void;
  onClosed: (notice: string) => void;
}) {
  const manages = role === "administrator";
  const open = client.accountStatus !== "disabled";
  const active = hasActivePlan(client.subscription);
  if (!open && !(manages && active)) return null;
  return (
    <ActionList title="Acciones">
      {open && pausable ? (
        <HealthPauseAction
          clientId={client.id}
          clientName={client.name}
          onSaved={onPaused}
        />
      ) : null}
      {/* 2026-11-27: courtesy classes and tester access are no longer
          granted (owner decision); a returned class remains. */}
      {manages && active ? (
        <AllowanceAdjustmentAction clientId={client.id} reason="class_return" />
      ) : null}
      {open ? (
        <ActionButton label="Editar perfil" icon={Pencil} onClick={onEdit} />
      ) : null}
      {manages && open ? (
        <CloseClientAccountAction client={client} onClosed={onClosed} />
      ) : null}
    </ActionList>
  );
}

function ClientSummary({
  client,
  role,
  editing,
  onEditing,
  onSaved,
  onPaused,
  onBookings,
  onClosed,
}: {
  client: AdminClientDetailDto;
  role: AdminRole;
  editing: boolean;
  onEditing: (editing: boolean) => void;
  onSaved: () => void;
  onPaused: (notified: boolean) => void;
  onBookings: () => void;
  onClosed: (notice: string) => void;
}) {
  const hadPlan = client.subscription.status !== "none";
  const health = useQuery({
    ...healthPausesQueryOptions(client.id),
    enabled: hadPlan,
  });
  const live = wholePauses(health.data?.pauses ?? []);
  const paused = isPaused(client);
  // She has a pause, and which kind it is was never read.
  const unknownPause = client.planPause != null && health.data === undefined;
  return (
    <>
      {editing ? (
        <ClientProfileForm
          client={client}
          onCancel={() => onEditing(false)}
          onSaved={onSaved}
        />
      ) : (
        <SummaryBlock title="Contacto">
          <SummaryRow label="Correo">
            <span className="wrap-anywhere">{client.email}</span>
          </SummaryRow>
          <SummaryRow label="Teléfono">
            <ClientPhone phone={client.phone} />
          </SummaryRow>
        </SummaryBlock>
      )}
      <ClientPlanBlock
        view={client.subscription}
        paused={paused}
        // Until her health pauses are read nobody knows which kind it is.
        pause={
          health.isSuccess && !health.isFetching
            ? ordinaryPause(client, live)
            : null
        }
      />
      {unknownPause && health.isError ? (
        <QueryFailure
          error={health.error}
          what="su pausa"
          onRetry={() => void health.refetch()}
        />
      ) : null}
      {live.map((pause) => (
        <HealthPauseBlock
          key={pause.id}
          clientId={client.id}
          clientName={client.name}
          pause={pause}
          onSaved={onPaused}
        />
      ))}
      {hasActivePlan(client.subscription) ? (
        <ClientNextClass
          clientId={client.id}
          quiet={paused || client.subscription.startsLater === true}
          onOpen={onBookings}
        />
      ) : null}
      <SummaryBlock title="Referidos">
        <SummaryRow label="Clientas referidas" figure>
          {client.referredClientCount === 0
            ? "Ninguna todavía"
            : client.referredClientCount}
        </SummaryRow>
        <SummaryRow label="Código">{client.referralCode}</SummaryRow>
      </SummaryBlock>
      {role === "administrator" ? (
        <ClientAcquisitionBlock clientId={client.id} />
      ) : null}
      <ClientActions
        client={client}
        role={role}
        pausable={hadPlan && live.length === 0 && !unknownPause}
        onPaused={onPaused}
        onEdit={() => onEditing(true)}
        onClosed={onClosed}
      />
    </>
  );
}

// AW22: a support summary of one Client. «Editar perfil» corrects the name
// and phone (IDN-009, follow-up 156); closing the Account (follow-up 66) is
// the Administrator's alone (ADR-0102). Follow-up 232 (WEB-040) makes it a
// file with tabs: Resumen (this summary and its actions), Reservas, Pagos
// (the Administrator's alone), and Evaluaciones; each other tab reads its
// list only when opened. What her account waits for goes over the tabs.
export function ClientDetailPanel({
  clientId,
  onClosed,
}: {
  clientId: string;
  onClosed: (notice: string) => void;
}) {
  const query = useQuery(clientDetailQueryOptions(clientId));
  const role = useAdminRole();
  const [editing, setEditing] = useState(false);
  const [saved, setSaved] = useState(false);
  // Each notice is a new one, also when it says the same as the last.
  const [told, setTold] = useState<{ id: number; text: string } | null>(null);
  const [tab, setTab] = useState<ClientFileTab>("resumen");
  const panelBase = useId();
  const account = query.data?.accountStatus;

  // RW-clientas-ficha-error, -no-existe: the message alone, without tabs.
  if (query.isError && query.data === undefined) {
    return (
      <SidePanelBody>
        {isApiError(query.error) && query.error.code === "client_not_found" ? (
          <InlineError>Esta clienta ya no existe.</InlineError>
        ) : (
          <QueryFailure
            error={query.error}
            what="la ficha de la clienta"
            onRetry={() => void query.refetch()}
          />
        )}
      </SidePanelBody>
    );
  }

  return (
    <SidePanelBody>
      {saved ? (
        <NeutralNotice icon="check">
          Guardamos los cambios del perfil.
        </NeutralNotice>
      ) : null}
      {told === null ? null : (
        <PageNotice key={told.id}>{told.text}</PageNotice>
      )}
      {account === "pending" ? (
        <ClientPendingActivation clientId={clientId} />
      ) : null}
      {query.data?.accountStatus === "active" ? (
        <ClientBouncedEmail clientId={clientId} email={query.data.email} />
      ) : null}
      {account === "disabled" ? (
        <NeutralNotice icon="lock">
          <strong className="tipo-boton-chico">Cuenta desactivada.</strong>
        </NeutralNotice>
      ) : null}
      <ClientFileTabs
        role={role}
        value={tab}
        onChange={(next) => {
          setSaved(false);
          setTold(null);
          setTab(next);
        }}
        panelBase={panelBase}
      />
      <div
        role="tabpanel"
        id={`${panelBase}-${tab}`}
        className="flex flex-col gap-3 md:gap-3.5"
      >
        {tab === "reservas" ? (
          <ClientBookingsTab clientId={clientId} />
        ) : tab === "pagos" ? (
          <ClientPaymentsTab
            clientId={clientId}
            clientName={query.data?.name ?? ""}
          />
        ) : tab === "evaluaciones" ? (
          <ClientEvaluationsTab clientId={clientId} />
        ) : query.data === undefined ? (
          <LoadingNotice rows={3}>Cargando la ficha…</LoadingNotice>
        ) : (
          <ClientSummary
            client={query.data}
            role={role}
            editing={editing}
            onEditing={(next) => {
              setSaved(false);
              setEditing(next);
            }}
            onSaved={() => {
              setEditing(false);
              setSaved(true);
            }}
            onPaused={(notified) =>
              setTold((last) =>
                notified
                  ? {
                      id: (last?.id ?? 0) + 1,
                      text: `Le avisamos a ${firstNameOf(query.data.name)}.`,
                    }
                  : null,
              )
            }
            onBookings={() => setTab("reservas")}
            onClosed={onClosed}
          />
        )}
      </div>
    </SidePanelBody>
  );
}
