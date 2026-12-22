import {
  Asterisk,
  Banknote,
  ChartColumn,
  Clock,
  createLucideIcon,
  FileText,
  Flag,
  Gift,
  Heart,
  House,
  Lock,
  MapPin,
  MessageSquare,
  Package,
  QrCode,
  Star,
  Users,
  Wrench,
  type LucideIcon,
  type LucideProps,
} from "lucide-react";
import type { AdminPath, DestinationIcon as Icon } from "../../app/navigation";

// The boards' own glyph for Ajustes: a ring with eight short rays.
const Settings = createLucideIcon("ajustes", [
  ["circle", { cx: "12", cy: "12", r: "3", key: "ring" }],
  [
    "path",
    {
      d: "M12 3.5v2.2M12 18.3v2.2M3.5 12h2.2M18.3 12h2.2M6 6l1.6 1.6M16.4 16.4 18 18M6 18l1.6-1.6M16.4 7.6 18 6",
      key: "rays",
    },
  ],
]);

const icons = {
  inicio: House,
  horario: Clock,
  clientas: Users,
  promociones: Gift,
  comentarios: MessageSquare,
  dinero: Banknote,
  estudio: Wrench,
  informes: ChartColumn,
  ajustes: Settings,
} satisfies Record<Icon, LucideIcon>;

export function DestinationIcon({
  icon,
  ...props
}: { icon: Icon } & LucideProps) {
  const Component = icons[icon];
  return <Component strokeWidth={1.7} aria-hidden="true" {...props} />;
}

const pageIcons: Partial<Record<AdminPath, LucideIcon>> = {
  "/horario/nutricion": Clock,
  "/clientas/para-contactar": Users,
  "/clientas/congelamientos": Asterisk,
  "/promociones": Gift,
  "/promociones/clases-de-campana": Star,
  "/promociones/referidos": Heart,
  "/comentarios": MessageSquare,
  "/dinero/caja": Lock,
  "/dinero/sueldos": FileText,
  "/dinero/gastos": Banknote,
  "/estudio/personal": Users,
  "/estudio/insumos": Package,
  "/estudio/equipos": Wrench,
  "/informes": ChartColumn,
  "/informes/dinero": Banknote,
  "/informes/simulador": Star,
  "/ajustes/tipos-de-clase": Flag,
  "/ajustes/planes": FileText,
  "/ajustes/sucursales": MapPin,
  "/ajustes/reglas-del-estudio": Settings,
  "/ajustes/qr-del-estudio": QrCode,
};

/** A page's glyph in «Más». */
export function PageIcon({ to, ...props }: { to: AdminPath } & LucideProps) {
  const Component = pageIcons[to] ?? Star;
  return <Component strokeWidth={1.7} aria-hidden="true" {...props} />;
}
