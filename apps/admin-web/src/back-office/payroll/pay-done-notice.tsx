import { CheckCircle2 } from "lucide-react";

/** What Sueldos says after paying or recalculating. */
export type DoneNoticeText = { text: string };

// Finding 112: the receipt goes with the payment, so the notice only says
// what happened.
export function DoneNotice({ notice }: { notice: DoneNoticeText }) {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-tarjeta bg-superficie shadow-tarjeta px-4 py-3 tipo-compacto text-texto">
      <p role="status" className="flex min-w-[220px] flex-1 items-start gap-3">
        <CheckCircle2
          size={18}
          aria-hidden="true"
          className="mt-px flex-none text-texto"
        />
        {notice.text}
      </p>
    </div>
  );
}
