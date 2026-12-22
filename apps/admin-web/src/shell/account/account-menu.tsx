import type { StaffProfileDto } from "@pilates/api-contracts";
import { ChevronRight, Lock, LogOut } from "lucide-react";
import { StaffPhoto } from "../../components/staff-photo";
import { IconDisc } from "../../components/ui/icon-disc";
import { StatusPill } from "../../components/ui/status-pill";
import { cn } from "../../lib/cn";
import { roleLabelOf } from "./role-label";

const rowClass =
  "flex min-h-[52px] w-full items-center gap-2.5 rounded-control px-2 py-1.5 text-left tipo-titulo-fila hover:bg-superficie-hundida focus-visible:shadow-foco md:min-h-12 md:py-1";

// AW33 (RW-marco-cuenta): who is signed in, then her two actions; «Cerrar
// sesión» is red and asks before it ends the session.
export function AccountMenu({
  profile,
  onChangePassword,
  onLogout,
}: {
  profile: StaffProfileDto | undefined;
  onChangePassword: () => void;
  onLogout: () => void;
}) {
  const name = profile?.name ?? "";
  return (
    <div className="flex flex-col">
      <div className="flex items-center gap-2.5 px-2 py-2.5">
        <StaffPhoto name={name} photo={profile?.photo} size={40} />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="truncate tipo-compacto-500">{name}</span>
          <span className="truncate tipo-secundario">
            {profile?.email ?? ""}
          </span>
        </span>
        <StatusPill tone="neutral">{roleLabelOf(profile)}</StatusPill>
      </div>
      <span aria-hidden="true" className="mx-2 my-1 h-px bg-borde" />
      <button type="button" onClick={onChangePassword} className={rowClass}>
        <IconDisc>
          <Lock size={20} strokeWidth={1.7} aria-hidden="true" />
        </IconDisc>
        <span className="flex-1">Cambiar contraseña</span>
        <ChevronRight size={16} strokeWidth={1.7} aria-hidden="true" />
      </button>
      <button
        type="button"
        onClick={onLogout}
        className={cn(rowClass, "text-peligro")}
      >
        <IconDisc>
          <LogOut size={20} strokeWidth={1.7} aria-hidden="true" />
        </IconDisc>
        <span className="flex-1">Cerrar sesión</span>
      </button>
    </div>
  );
}
