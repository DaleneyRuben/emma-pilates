import { useQuery } from "@tanstack/react-query";
import { ChevronDown } from "lucide-react";
import { useState } from "react";
import { StaffPhoto } from "../../components/staff-photo";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../../components/ui/popover";
import {
  Sheet,
  SheetContent,
  SheetHandle,
  SheetTitle,
  SheetTrigger,
} from "../../components/ui/sheet";
import { cn } from "../../lib/cn";
import { staffProfileQueryOptions } from "../../session/staff-profile-query";
import { useIsNarrowViewport } from "../use-media-query";
import { AccountMenu } from "./account-menu";
import { roleLabelOf } from "./role-label";
import { useAccountDialogs } from "./use-account-dialogs";

/**
 * AW33: the signed-in person. At the foot of the laptop's menu, with her
 * name and Role and a menu above it; on the phone, her circle on Inicio and
 * a bottom sheet.
 */
export function AccountCell() {
  const narrow = useIsNarrowViewport();
  const { data: profile } = useQuery(staffProfileQueryOptions());
  const [menuOpen, setMenuOpen] = useState(false);
  const account = useAccountDialogs();
  const name = profile?.name ?? "";

  const trigger = (
    <button
      type="button"
      aria-label={name === "" ? "Tu cuenta" : `Tu cuenta: ${name}`}
      className={cn(
        "flex items-center focus-visible:shadow-foco",
        narrow
          ? "size-11 shrink-0 justify-center rounded-full bg-suave"
          : "w-full gap-2.5 rounded-[12px] p-2 text-left hover:bg-superficie-hundida",
      )}
    >
      <StaffPhoto name={name} photo={profile?.photo} size={40} />
      {narrow ? (
        <span className="sr-only">{name}</span>
      ) : (
        <>
          <span className="flex min-w-0 flex-1 flex-col">
            <span className="truncate tipo-compacto-500">{name}</span>
            <span className="truncate tipo-secundario">
              {profile === undefined ? "" : roleLabelOf(profile)}
            </span>
          </span>
          <ChevronDown
            size={16}
            strokeWidth={1.7}
            aria-hidden="true"
            className={cn("transition-transform", menuOpen && "rotate-180")}
          />
        </>
      )}
    </button>
  );

  const menu = (
    <AccountMenu
      profile={profile}
      onChangePassword={() => {
        setMenuOpen(false);
        account.changePassword();
      }}
      onLogout={() => {
        setMenuOpen(false);
        account.askLogout();
      }}
    />
  );

  return (
    <>
      {narrow ? (
        <Sheet open={menuOpen} onOpenChange={setMenuOpen}>
          <SheetTrigger asChild>{trigger}</SheetTrigger>
          <SheetContent
            side="bottom"
            aria-describedby={undefined}
            data-presentation="bottom-sheet"
          >
            <SheetHandle />
            <SheetTitle className="pb-3">Tu cuenta</SheetTitle>
            {menu}
          </SheetContent>
        </Sheet>
      ) : (
        <Popover open={menuOpen} onOpenChange={setMenuOpen}>
          <PopoverTrigger asChild>{trigger}</PopoverTrigger>
          <PopoverContent
            side="top"
            aria-label="Tu cuenta"
            className="w-[360px] p-2"
          >
            {menu}
          </PopoverContent>
        </Popover>
      )}
      {account.dialogs}
    </>
  );
}
