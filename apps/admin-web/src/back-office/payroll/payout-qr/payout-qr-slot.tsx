import {
  reportStaffMemberPayoutQrProblem,
  type PayoutQrResultDto,
} from "@pilates/api-contracts";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { adminFetch } from "../../../api/fetcher";
import { InlineError } from "../../../components/ui/inline-error";
import { cn } from "../../../lib/cn";
import { PayoutQrCard, type PayoutQrView } from "./payout-qr-card";
import { payoutQrQueryOptions } from "./payout-qr-queries";
import { PayoutQrReportPanel } from "./payout-qr-report-panel";

const toView = (result: PayoutQrResultDto): PayoutQrView | null => {
  const qr = result.payoutQr;
  if (qr === null) return null;
  // A server older than 1.3.1 says «expired» without a problem.
  if (qr.problem != null) {
    return {
      kind: "flagged",
      reportedAt: String(qr.problem.reportedAt),
      reason: qr.problem.reason,
    };
  }
  if (qr.imageUrl === null) {
    return { kind: "flagged", reportedAt: String(qr.uploadedAt), reason: null };
  }
  return { kind: "available", imageUrl: qr.imageUrl };
};

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

/**
 * FIX-072, follow-up 276: the person's payout QR wherever Sueldos pays her:
 * Pagados' «Registrar pago» and the «Aprobar pago» confirmation (FIX-070).
 * Owner, 2026-11-28: Administration reports a problem with it from here.
 */
export function PayoutQrSlot({
  staffMemberId,
  staffName,
  compact = false,
}: {
  staffMemberId: string;
  staffName: string;
  compact?: boolean;
}) {
  const options = payoutQrQueryOptions(staffMemberId);
  const qr = useQuery(options);
  const queryClient = useQueryClient();
  const [reporting, setReporting] = useState(false);
  const report = useMutation({
    mutationFn: async (reason: string) => {
      const trimmed = reason.trim();
      const response = await reportStaffMemberPayoutQrProblem(
        staffMemberId,
        trimmed === "" ? {} : { reason: trimmed },
        undefined,
        adminFetch,
      );
      if (response.status !== 200) throw new Error("report_failed");
      return response.data as PayoutQrResultDto;
    },
    onSuccess: (result) => {
      queryClient.setQueryData(options.queryKey, result);
      setReporting(false);
    },
  });

  if (qr.isPending) {
    return (
      <div
        role="status"
        aria-label="Cargando el QR de cobro"
        className={cn(
          compact ? "h-[132px]" : "h-[178px]",
          "animate-pulse rounded-tarjeta bg-suave",
        )}
      />
    );
  }
  if (qr.isError) {
    return <InlineError>No pudimos cargar su QR de cobro.</InlineError>;
  }
  return (
    <PayoutQrCard
      compact={compact}
      reporting={reporting}
      onReport={() => {
        report.reset();
        setReporting((open) => !open);
      }}
      qr={toView(qr.data)}
      report={
        reporting ? (
          <PayoutQrReportPanel
            busy={report.isPending}
            failed={report.isError}
            firstName={firstName(staffName)}
            onCancel={() => setReporting(false)}
            onSend={(reason) => report.mutate(reason)}
          />
        ) : undefined
      }
      staffName={staffName}
    />
  );
}
