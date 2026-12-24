import { useGetAssistantClientOverview, useReadSaleMistakeReport } from "@pilates/api-contracts";
import {
  bookingClosedUntil,
  bookingWindowDays,
  BrandToast,
  PrimaryButton,
  useStudioRules,
  useTransientNotice,
} from "@pilates/mobile-core";
import { CommonActions, useNavigation, type ParamListBase } from "@react-navigation/native";
import type { NativeStackNavigationProp } from "@react-navigation/native-stack";
import { useState } from "react";

import { AdminQrSaleDone } from "../administrator/admin-qr-sale-done";
import { useStaffFetcher } from "../staff-fetcher";
import { useStaffRole } from "../staff-role";
import { MistakeReported, MistakeRow } from "../ui/mistake-row";
import { ValueRow } from "../ui/value-row";
import { useAssistantWorkspace } from "./assistant-workspace";
import { canBookFor, planOpensOn } from "./bookable-classes";
import type { ClientContext } from "./client-overview-screen";
import { SaleMistakeSheet } from "./sale-mistake-sheet";
import { SaleResultFrame } from "./sale-result-frame";

const toastMilliseconds = 4000;

const firstName = (name: string) => name.trim().split(/\s+/)[0] ?? name;

/**
 * S10 «¡Pago registrado!» and «Comprobante enviado» (E-P06, E-P06a, E-P07,
 * E-P07a, E-P09b for the Coordinator). Cash goes on to «Reservar clase para
 * Valentina»; QR ends with «Listo»; both close the card with «¿Te
 * equivocaste?» (E-P08, E-P08a). The Administrator's own QR sale is E-D42.
 */
export function PaymentDone({
  amount,
  classes,
  client,
  endsOn,
  kind,
  onBack,
  paymentId,
  scheduled,
  startsOn,
}: {
  amount: string;
  classes: string;
  client: ClientContext;
  endsOn?: string;
  kind: "cash" | "transfer";
  /** To the tab's root, dropping plan and payment. */
  onBack: () => void;
  paymentId: string;
  /** A renewal starts later instead of at once. */
  scheduled: boolean;
  /** The scheduled Plan's first day, «mar 8 dic». */
  startsOn?: string;
}) {
  const navigation = useNavigation<NativeStackNavigationProp<ParamListBase>>();
  const workspace = useAssistantWorkspace();
  const fetcher = useStaffFetcher();
  const role = useStaffRole();
  const [reporting, setReporting] = useState(false);
  const [toast, setToast] = useState<string | undefined>(undefined);
  const notice = useTransientNotice(toast, toastMilliseconds, () => setToast(undefined));
  const read = useReadSaleMistakeReport(paymentId, { fetcher });
  const report = read.data?.status === 200 ? read.data.data.report : null;
  const name = firstName(client.clientName);
  const cash = kind === "cash";
  // Before the studio opens booking there is no class to book for her.
  const studioRules = useStudioRules(fetcher);
  const closed = bookingClosedUntil(studioRules) !== null;
  // As on her file: a Plan that starts later may have no class to book yet.
  const file = useGetAssistantClientOverview(client.clientId, {
    fetcher,
    query: { enabled: scheduled, refetchOnMount: "always" },
  });
  const plan = file.data?.status === 200 ? file.data.data.subscription : undefined;
  const bookable =
    !scheduled ||
    (canBookFor(plan) && planOpensOn(plan, bookingWindowDays(studioRules), new Date()) === null);
  const starts = scheduled && startsOn !== undefined ? startsOn : undefined;

  if (!cash && role === "administrator") {
    return (
      <AdminQrSaleDone
        amount={amount}
        classes={classes}
        closed={closed}
        firstName={name}
        onBack={onBack}
        onConfirm={() => {
          navigation.popToTop();
          // The same way a payment notice opens it (queue mode, Inicio under it).
          navigation.navigate("PaymentsTab", {
            screen: "ReviewPayment",
            params: { paymentId, queue: true },
            initial: false,
          });
        }}
        startsOn={starts}
      />
    );
  }

  // E-P06 «Reservar clase para Valentina»: the class list for her, over her
  // file (the tablet shows the file beside the search), never over the sale.
  const book = () => {
    if (workspace.split) workspace.show({ view: "overview", clientId: client.clientId });
    navigation.dispatch((state) => {
      const file = state.routes.findLastIndex((route) => route.name === "ClientOverview");
      const kept = state.routes.slice(0, file === -1 ? 1 : file + 1);
      const routes = [...kept, { name: "BrowseSessions", params: client }];
      return CommonActions.reset({ ...state, index: routes.length - 1, routes });
    });
  };

  const rows = [
    <ValueRow compact key="plan" label="Plan" value={classes} />,
    ...(starts === undefined
      ? []
      : [<ValueRow compact key="starts" label="Empieza" value={starts} />]),
    <ValueRow
      compact
      key="amount"
      label={cash ? "Cobrado en efectivo" : "Transferencia por QR"}
      value={amount}
    />,
    ...(cash && endsOn !== undefined
      ? [<ValueRow compact key="ends" label="Vence" value={endsOn} />]
      : []),
  ];
  const note = cash
    ? scheduled
      ? `El plan de ${name} queda programado.`
      : `El plan de ${name} ya está activo.`
    : scheduled
      ? "Administración confirma el pago y programa el plan."
      : `${name} podrá reservar cuando administración confirme el pago.`;
  return (
    <SaleResultFrame
      actions={
        <>
          {cash && !closed && bookable ? (
            <PrimaryButton
              label={`Reservar clase para ${name}`}
              onPress={book}
              testID="payment-done-book"
            />
          ) : (
            <PrimaryButton label="Listo" onPress={onBack} testID="payment-done-finish" />
          )}
          {report === null ? null : (
            <MistakeReported
              now={new Date()}
              reason={report.reason}
              reportedAt={report.reportedAt}
              testID="payment-done-mistake-reported"
            />
          )}
        </>
      }
      after={
        <>
          {reporting ? (
            <SaleMistakeSheet
              onClose={() => setReporting(false)}
              onReported={() => {
                setReporting(false);
                setToast("Avisamos a administración");
              }}
              paymentId={paymentId}
            />
          ) : null}
          {notice === null ? null : <BrandToast brief large title={notice} />}
        </>
      }
      cardEnd={
        report === null ? (
          <MistakeRow onPress={() => setReporting(true)} testID="payment-done-mistake" />
        ) : null
      }
      note={note}
      onBack={onBack}
      rows={rows}
      title={cash ? "¡Pago registrado!" : "Comprobante enviado"}
    />
  );
}
