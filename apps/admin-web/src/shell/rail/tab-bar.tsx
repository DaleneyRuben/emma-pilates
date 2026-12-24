import { Link } from "@tanstack/react-router";
import { Ellipsis } from "../../components/ui/icons";
import { morePath, type AdminPath } from "../../app/navigation";
import { cn } from "../../lib/cn";
import { DestinationIcon } from "./destination-icon";
import { useRail } from "./use-rail";

const tabClass =
  "flex min-h-14 flex-col items-center justify-center gap-[3px] rounded-tarjeta tipo-pestana text-texto focus-visible:shadow-foco";
const currentClass = "tipo-boton-chico text-primario";

// Follow-up 345: the phone's floating tab bar. Four destinations and «Más»;
// the Coordinator, who sees no money, has Comentarios where the
// Administrator has Pagos.
export function TabBar() {
  const { destinations, place } = useRail();
  const seesMoney = destinations.some(({ label }) => label === "Dinero");
  const tabs: {
    label: string;
    to: AdminPath;
    icon: React.ComponentProps<typeof DestinationIcon>["icon"];
    current: boolean;
  }[] = [
    {
      label: "Inicio",
      to: "/",
      icon: "inicio",
      current: place?.page.to === "/",
    },
    {
      label: "Horario",
      to: "/horario",
      icon: "horario",
      current: place?.destination.label === "Horario",
    },
    {
      label: "Clientas",
      to: "/clientas",
      icon: "clientas",
      current: place?.destination.label === "Clientas",
    },
    seesMoney
      ? {
          label: "Pagos",
          to: "/dinero/pagos",
          icon: "dinero",
          current: place?.page.to === "/dinero/pagos",
        }
      : {
          label: "Comentarios",
          to: "/comentarios",
          icon: "comentarios",
          current: place?.page.to === "/comentarios",
        },
  ];
  const more = tabs.every((tab) => !tab.current);

  return (
    <>
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 bottom-0 z-20 h-[126px] bg-linear-to-t from-marfil from-55% to-transparent"
      />
      <nav
        aria-label="Secciones"
        className={cn(
          "fixed inset-x-4 bottom-[22px] z-30 grid h-[68px] items-center rounded-[34px] bg-superficie px-px shadow-barra inset-ring inset-ring-suave",
          // «Comentarios» is the longest word (3-A1-03).
          seesMoney ? "grid-cols-5" : "grid-cols-[1fr_1fr_1.1fr_1.4fr_.9fr]",
        )}
      >
        {tabs.map(({ label, to, icon, current }) => (
          <Link
            key={to}
            to={to}
            activeOptions={{ exact: true, includeSearch: false }}
            aria-current={current ? "page" : undefined}
            className={cn(tabClass, current && currentClass)}
          >
            <DestinationIcon icon={icon} size={22} />
            {label}
          </Link>
        ))}
        <Link
          to={morePath}
          activeOptions={{ exact: true, includeSearch: false }}
          aria-current={more ? "page" : undefined}
          className={cn(tabClass, more && currentClass)}
        >
          <Ellipsis size={22} aria-hidden="true" />
          Más
        </Link>
      </nav>
    </>
  );
}
