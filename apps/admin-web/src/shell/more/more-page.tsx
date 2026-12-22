import { Link, Navigate } from "@tanstack/react-router";
import { ChevronRight, Lock, LogOut } from "lucide-react";
import type { ReactNode } from "react";
import type { AdminPath } from "../../app/navigation";
import { PageHeader } from "../../components/page/page-header";
import { Button } from "../../components/ui/button";
import { IconDisc } from "../../components/ui/icon-disc";
import { useAccountDialogs } from "../account/use-account-dialogs";
import { CountTag } from "../rail/count-tag";
import { PageIcon } from "../rail/destination-icon";
import { countedName, useRail } from "../rail/use-rail";
import { useIsNarrowViewport } from "../use-media-query";

// The pages the phone's own tabs open.
const onTheBar: ReadonlySet<AdminPath> = new Set([
  "/",
  "/horario",
  "/clientas",
  "/dinero/pagos",
]);

const rowClass =
  "flex min-h-[52px] w-full items-center gap-2.5 py-1.5 text-left focus-visible:shadow-foco";

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section aria-label={title} className="flex flex-col gap-3 pt-1.5">
      <h2 className="tipo-titulo-bloque">{title}</h2>
      <ul className="flex flex-col divide-y divide-borde border-y border-borde">
        {children}
      </ul>
    </section>
  );
}

// Follow-up 345 (RW-marco-menu-cel): the phone's fifth tab, every page the
// other four do not open, then her account. The laptop has it all in its
// side menu, so the address opens Inicio there.
export function MorePage() {
  const narrow = useIsNarrowViewport();
  const { destinations, countOf } = useRail();
  const account = useAccountDialogs();
  if (!narrow) return <Navigate to="/" replace />;

  return (
    <div className="flex flex-col gap-3">
      <PageHeader title="Más" />
      {destinations.map(({ label, tabs }) => {
        const pages = tabs.filter((tab) => !onTheBar.has(tab.to));
        if (pages.length === 0) return null;
        return (
          <Section key={label} title={label}>
            {pages.map((page) => {
              const count = countOf(page);
              return (
                <li key={page.to}>
                  <Link
                    to={page.to}
                    aria-label={countedName(page.label, count)}
                    className={rowClass}
                  >
                    <IconDisc>
                      <PageIcon to={page.to} size={20} />
                    </IconDisc>
                    <span className="flex-1 tipo-titulo-fila">
                      {page.label}
                    </span>
                    {count === undefined ? null : (
                      <CountTag value={count.value} />
                    )}
                    <ChevronRight
                      size={16}
                      strokeWidth={1.7}
                      aria-hidden="true"
                    />
                  </Link>
                </li>
              );
            })}
          </Section>
        );
      })}
      <Section title="Tu cuenta">
        <li>
          <button
            type="button"
            className={rowClass}
            onClick={account.changePassword}
          >
            <IconDisc>
              <Lock size={20} strokeWidth={1.7} aria-hidden="true" />
            </IconDisc>
            <span className="flex-1 tipo-titulo-fila">Cambiar contraseña</span>
            <ChevronRight size={16} strokeWidth={1.7} aria-hidden="true" />
          </button>
        </li>
      </Section>
      <Button variant="destructive" size="lg" onClick={account.askLogout}>
        <LogOut aria-hidden="true" />
        Cerrar sesión
      </Button>
      {account.dialogs}
    </div>
  );
}
