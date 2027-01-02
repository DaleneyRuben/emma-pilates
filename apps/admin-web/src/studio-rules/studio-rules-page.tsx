import { Facts } from "../components/ui/facts";
import { useQuery } from "@tanstack/react-query";
import { useId, useState } from "react";
import { PageHeader } from "../components/page/page-header";
import { PageNotice } from "../components/page/page-notice";
import { LoadingRules } from "../components/page/loading-tiles";
import { QueryFailure } from "../components/page/query-failure";
import { SummaryRow, SummaryRows } from "../components/panel/summary-rows";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { useAdminRole } from "../session/admin-role";
import {
  configurableRules,
  fixedRules,
  versionLine,
} from "./studio-rules-format";
import { StudioRulesForm } from "./studio-rules-form";
import { studioSettingsQueryOptions } from "./studio-rules-queries";

const cardClass =
  "flex min-w-0 flex-col gap-3.5 text-texto md:rounded-tarjeta md:border md:border-borde md:bg-superficie md:p-6";

const conflictMessage =
  "Alguien guardó otras reglas mientras editabas. Te mostramos las actuales: revisa y vuelve a guardar.";

function RuleCard({
  title,
  note,
  rules,
}: {
  title: string;
  note: string;
  rules: readonly { label: string; value: string }[];
}) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className={cardClass}>
      <div className="flex flex-col gap-1">
        <h2 id={titleId} className="tipo-titulo-seccion text-texto">
          {title}
        </h2>
        <p className="tipo-secundario text-texto">
          <Facts>{note}</Facts>
        </p>
      </div>
      <SummaryRows bare>
        {rules.map((rule) => (
          <SummaryRow key={rule.label} label={rule.label}>
            {rule.value}
          </SummaryRow>
        ))}
      </SummaryRows>
    </section>
  );
}

// AW36 «Reglas del estudio» (BKM-004, ADR-0101): the Administrator edits the
// configurable Studio Settings and sees the fixed ones. The Coordinator reads
// both without a form and without amounts (ADR-0108).
export function StudioRulesPage() {
  const settings = useQuery(studioSettingsQueryOptions());
  const edits = useAdminRole() === "administrator";
  const [notice, setNotice] = useState<"saved" | "conflict" | null>(null);
  // Each save shows the notice again: the last one hid by itself (3-A9-03).
  const [saves, setSaves] = useState(0);
  const formTitleId = useId();

  return (
    <div className="flex flex-col gap-5">
      <PageHeader
        title="Reglas del estudio"
        subtitle="Un cambio llega a las apps en un minuto, sin actualizarlas."
      />
      {notice === "saved" ? (
        <PageNotice key={saves}>Guardamos las reglas del estudio.</PageNotice>
      ) : notice === "conflict" ? (
        <NeutralNotice icon="alert">{conflictMessage}</NeutralNotice>
      ) : null}
      {settings.isPending ? (
        <LoadingRules>Cargando las reglas…</LoadingRules>
      ) : settings.isError ? (
        <QueryFailure
          error={settings.error}
          what="las reglas del estudio"
          onRetry={() => void settings.refetch()}
        />
      ) : (
        <div className="grid items-start gap-5 min-[1280px]:grid-cols-2">
          {edits ? (
            <section aria-labelledby={formTitleId} className={cardClass}>
              <div className="flex flex-col gap-1">
                <h2 id={formTitleId} className="tipo-titulo-seccion text-texto">
                  Puedes cambiar
                </h2>
                <p className="tipo-secundario text-texto">
                  <Facts>{versionLine(settings.data)}</Facts>
                </p>
              </div>
              <StudioRulesForm
                key={settings.data.version}
                settings={settings.data}
                onSaved={() => {
                  setNotice("saved");
                  setSaves((count) => count + 1);
                }}
                onConflict={() => {
                  setNotice("conflict");
                  void settings.refetch();
                }}
              />
            </section>
          ) : (
            <RuleCard
              title="Reglas configurables"
              note={`${versionLine(settings.data)}. Solo administración las cambia.`}
              rules={configurableRules(settings.data)}
            />
          )}
          <RuleCard
            title="Reglas fijas"
            note="Solo cambian con una actualización del sistema."
            rules={fixedRules(settings.data)}
          />
        </div>
      )}
    </div>
  );
}
