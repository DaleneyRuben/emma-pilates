import { formatMoney } from "@pilates/api-contracts";
import { renewalFigure } from "../indicators/renewal";
import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import type { AdminPath } from "../app/navigation";
import { countFormat } from "../components/table/pagination";
import { IconDisc } from "../components/ui/icon-disc";
import {
  Banknote,
  CircleAlert,
  Users,
  type Icon,
} from "../components/ui/icons";
import { NeutralNotice } from "../components/ui/neutral-notice";
import { TextLink } from "../components/ui/text-link";
import { cn } from "../lib/cn";
import { monthKpisQueryOptions } from "../indicators/indicator-queries";
import { incomeReportQueryOptions } from "../report/report-queries";
import type { ReportSearch } from "../report/report-search";

/**
 * A card of figures: a glyph, its name, what it covers at the right, and
 * where to follow.
 */
export function SummaryCard({
  title,
  icon: Icon,
  aside,
  link,
  action,
  children,
}: {
  title: string;
  icon: Icon;
  aside?: ReactNode;
  link?: { to: AdminPath; search?: ReportSearch; label: string };
  /** What opens over the page, in the link's place. */
  action?: { label: string; onClick: () => void };
  children: ReactNode;
}) {
  const id = `inicio-${title.replaceAll(" ", "-").toLowerCase()}`;
  return (
    <section
      aria-labelledby={id}
      className="flex flex-col gap-1.5 rounded-tarjeta border border-borde bg-superficie px-[18px] pt-[18px] pb-2 text-texto"
    >
      <div className="flex items-center gap-2.5">
        <IconDisc>
          <Icon size={20} aria-hidden="true" />
        </IconDisc>
        <h2 id={id} className="tipo-etiqueta">
          {title}
        </h2>
        {aside === undefined ? null : (
          <p className="ml-auto text-right tipo-secundario">{aside}</p>
        )}
      </div>
      {children}
      {link === undefined ? null : (
        <TextLink asChild className="mt-auto -mb-1 self-start">
          <Link to={link.to} search={link.search}>
            {link.label}
          </Link>
        </TextLink>
      )}
      {action === undefined ? null : (
        <TextLink className="mt-auto -mb-1 self-start" onClick={action.onClick}>
          {action.label}
        </TextLink>
      )}
    </section>
  );
}

export function CardFailure({ children }: { children: string }) {
  return (
    <p
      role="alert"
      className="flex items-start gap-2 tipo-compacto text-peligro"
    >
      <CircleAlert size={18} aria-hidden="true" className="shrink-0" />
      {children}
    </p>
  );
}

export const bone = "block rounded-[8px] bg-suave";

function Method({ label, centavos }: { label: string; centavos: number }) {
  return (
    <div className="flex justify-between gap-2.5 py-2.5">
      <dt className="tipo-compacto">{label}</dt>
      <dd className="tipo-compacto-500 tabular">{formatMoney(centavos)}</dd>
    </div>
  );
}

/** P01's «Cobrado hoy»: the Administrator's day, by method. */
export function MoneyCard({
  today,
  pendingPayments,
}: {
  today: string;
  pendingPayments: number;
}) {
  const income = useQuery(
    incomeReportQueryOptions({ from: today, to: today }, undefined),
  );
  return (
    <SummaryCard
      title="Cobrado hoy"
      icon={Banknote}
      link={{ to: "/dinero/pagos", label: "Ver pagos" }}
    >
      {income.data !== undefined ? (
        <>
          <p className="mt-1 tipo-cifra-grande">
            {formatMoney(income.data.totalCentavos)}
          </p>
          <dl className="flex flex-col divide-y divide-borde">
            <Method label="Efectivo" centavos={income.data.byMethod.cash} />
            <Method label="QR" centavos={income.data.byMethod.transfer} />
          </dl>
          {pendingPayments === 0 ? null : (
            <NeutralNotice still icon="clock">
              {countFormat.format(pendingPayments)} QR por revisar, aún no{" "}
              {pendingPayments === 1 ? "cuenta" : "cuentan"}
            </NeutralNotice>
          )}
        </>
      ) : income.isError ? (
        <CardFailure>No pudimos cargar lo cobrado.</CardFailure>
      ) : (
        <>
          <p className="tipo-compacto">Cargando lo cobrado…</p>
          <span aria-hidden="true" className={cn(bone, "h-[34px] w-1/2")} />
          <span aria-hidden="true" className={cn(bone, "h-3 w-4/5")} />
        </>
      )}
    </SummaryCard>
  );
}

function Figure({ value, label }: { value: string; label: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="tipo-cifra">{value}</span>
      <span className="tipo-secundario">{label}</span>
    </div>
  );
}

/** P01b: the Coordinator's Clientas summary, counts only (ADR-0102). */
export function ClientsCard({ month }: { month: string }) {
  const kpis = useQuery(monthKpisQueryOptions(month));
  return (
    <SummaryCard
      title="Clientas"
      icon={Users}
      link={{ to: "/clientas", label: "Ver clientas" }}
    >
      {kpis.data !== undefined ? (
        <div className="mt-2 grid grid-cols-3 gap-2">
          <Figure
            value={countFormat.format(kpis.data.activeClients)}
            label="activas"
          />
          <Figure
            value={countFormat.format(kpis.data.newClients)}
            label="nuevas este mes"
          />
          <Figure value={renewalFigure(kpis.data)} label="renovación" />
        </div>
      ) : kpis.isError ? (
        <CardFailure>No pudimos cargar las clientas.</CardFailure>
      ) : (
        <>
          <p className="tipo-compacto">Cargando las clientas…</p>
          <span aria-hidden="true" className={cn(bone, "h-[34px] w-4/5")} />
        </>
      )}
    </SummaryCard>
  );
}
