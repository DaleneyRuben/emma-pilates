import {
  Banknote,
  ChartColumn,
  CirclePause,
  Clock,
  FileText,
  Flag,
  Gift,
  Heart,
  House,
  type Icon,
  type IconProps,
  Lock,
  MapPin,
  MessageSquare,
  Package,
  QrCode,
  Settings,
  Star,
  Users,
  Wrench,
} from "../../components/ui/icons";
import type {
  AdminPath,
  DestinationIcon as DestinationName,
} from "../../app/navigation";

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
} satisfies Record<DestinationName, Icon>;

export function DestinationIcon({
  icon,
  ...props
}: { icon: DestinationName } & IconProps) {
  const Component = icons[icon];
  return <Component aria-hidden="true" {...props} />;
}

const pageIcons: Partial<Record<AdminPath, Icon>> = {
  "/horario/nutricion": Clock,
  "/clientas/para-contactar": Users,
  "/clientas/congelamientos": CirclePause,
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
export function PageIcon({ to, ...props }: { to: AdminPath } & IconProps) {
  const Component = pageIcons[to] ?? Star;
  return <Component aria-hidden="true" {...props} />;
}
