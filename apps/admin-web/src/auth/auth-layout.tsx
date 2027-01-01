import { type Icon } from "../components/ui/icons";
import type { ReactNode } from "react";
import { Leaf } from "../components/page/leaf";
import { cn } from "../lib/cn";

// Follow-up 345 (RW-acceso-*): the studio's logo over a closed card on the
// laptop; on the phone the card is a sheet at the foot of the screen.
export function AuthLayout({ children }: { children: ReactNode }) {
  return (
    <div className="relative flex min-h-svh flex-col overflow-hidden fondo-marca text-texto min-[700px]:items-center min-[700px]:justify-center min-[700px]:gap-7 min-[700px]:px-6 min-[700px]:py-[72px]">
      <Leaf />
      <div className="relative flex flex-1 items-center justify-center pt-10 pb-7 min-[700px]:flex-none min-[700px]:p-0">
        <img
          src="/emma-logo.png"
          alt="Emma Pilates Studio"
          width={1026}
          height={429}
          className="h-auto w-[220px] min-[700px]:w-[260px]"
        />
      </div>
      <main className="relative flex w-full flex-col gap-3.5 rounded-t-[28px] bg-superficie px-5 pt-[26px] pb-10 min-[700px]:w-[460px] min-[700px]:rounded-[28px] min-[700px]:p-8 min-[700px]:border min-[700px]:border-borde">
        {children}
      </main>
    </div>
  );
}

/** The screen's visible title and the line under it. */
export function AuthHeading({ title, line }: { title: string; line: string }) {
  return (
    <div className="flex flex-col gap-3.5">
      <h1 className="tipo-titulo-seccion">{title}</h1>
      <p className="tipo-cuerpo">{line}</p>
    </div>
  );
}

/** A screen that only says something: its glyph, its title and its line. */
export function AuthMessage({
  icon: Icon,
  title,
  children,
  role,
}: {
  icon: Icon;
  title?: string;
  children: ReactNode;
  role?: "alert";
}) {
  return (
    <div
      role={role}
      className={cn(
        "flex flex-col items-center gap-3.5 text-center",
        // What did not load is red, as in the rest of the panel.
        role === "alert" && "text-peligro",
      )}
    >
      <span className="flex size-16 items-center justify-center rounded-full bg-suave">
        <Icon size={30} strokeWidth={1.7} aria-hidden="true" />
      </span>
      {title === undefined ? null : (
        <h1 className="tipo-titulo-seccion">{title}</h1>
      )}
      <p className="tipo-cuerpo">{children}</p>
    </div>
  );
}

/** While the link of an email is checked. */
export function AuthWaiting({ children }: { children: ReactNode }) {
  return (
    <div
      role="status"
      className="flex flex-col items-center gap-3.5 text-center tipo-cuerpo"
    >
      <span
        aria-hidden="true"
        className="size-9 animate-[spin_0.9s_linear_infinite] rounded-full border-[3px] border-borde border-t-primario"
      />
      {children}
    </div>
  );
}
