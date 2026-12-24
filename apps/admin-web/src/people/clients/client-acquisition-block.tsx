import { cn } from "../../lib/cn";
import {
  correctClientAcquisition,
  getClientAcquisition,
  getGetClientAcquisitionQueryKey,
  type ClientAcquisitionDto,
} from "@pilates/api-contracts";
import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { X } from "../../components/ui/icons";
import { useId, useState } from "react";
import { adminFetch } from "../../api/fetcher";
import { isApiError } from "../../api/problem";
import { fieldMessageClass } from "../../components/form/form";
import {
  PanelBlock,
  SummaryRow,
  SummaryRows,
} from "../../components/panel/summary-rows";
import { Button } from "../../components/ui/button";
import { InlineError } from "../../components/ui/inline-error";
import { Input } from "../../components/ui/input";
import { Label } from "../../components/ui/label";
import { Select } from "../../components/ui/select";
import { closeButtonClass } from "../../components/ui/sheet";
import {
  channelLabels,
  declaredChannels,
  type DeclaredChannel,
} from "../acquisition-labels";

const acquisitionQueryOptions = (clientId: string) =>
  queryOptions({
    queryKey: getGetClientAcquisitionQueryKey(clientId),
    queryFn: async ({ signal }) =>
      (await getClientAcquisition(clientId, { signal }, adminFetch))
        .data as ClientAcquisitionDto,
  });

const failureMessage = (error: unknown): string =>
  isApiError(error) && error.code === "referral_code_invalid"
    ? "No encontramos ese código. Revísalo o déjalo vacío."
    : isApiError(error) && error.code === "referral_self_reference"
      ? "Es el código de la misma clienta."
      : "No pudimos guardar la corrección. Inténtalo de nuevo.";

// The answer she gave, or the attribution, whichever names a real channel.
const startingChannel = (acquisition: ClientAcquisitionDto): string =>
  [acquisition.declaredChannel, acquisition.channel].find(
    (channel) => channel !== "unknown",
  ) ?? "";

function AcquisitionForm({
  acquisition,
  onDone,
}: {
  acquisition: ClientAcquisitionDto;
  onDone: () => void;
}) {
  const queryClient = useQueryClient();
  const ids = useId();
  const [channel, setChannel] = useState(startingChannel(acquisition));
  const [code, setCode] = useState(acquisition.referralCode ?? "");
  const [missingChannel, setMissingChannel] = useState(false);
  const correction = useMutation({
    mutationFn: async (body: {
      channel: DeclaredChannel;
      referralCode: string | null;
    }) =>
      (
        await correctClientAcquisition(
          acquisition.clientId,
          body,
          undefined,
          adminFetch,
        )
      ).data as ClientAcquisitionDto,
    onSuccess: (saved) => {
      queryClient.setQueryData(
        getGetClientAcquisitionQueryKey(acquisition.clientId),
        saved,
      );
      onDone();
    },
  });

  const save = () => {
    const chosen = declaredChannels.find((option) => option === channel);
    setMissingChannel(chosen === undefined);
    if (chosen === undefined) return;
    const trimmed = code.trim();
    correction.mutate({
      channel: chosen,
      referralCode: trimmed === "" ? null : trimmed,
    });
  };

  return (
    <div className="flex flex-col gap-3.5">
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${ids}-channel`}>Canal</Label>
        <Select
          id={`${ids}-channel`}
          aria-invalid={missingChannel}
          value={channel}
          onChange={(event) => setChannel(event.target.value)}
        >
          <option value="" disabled>
            Elige un canal
          </option>
          {declaredChannels.map((option) => (
            <option key={option} value={option}>
              {channelLabels[option]}
            </option>
          ))}
        </Select>
        {missingChannel ? (
          <p role="alert" className={fieldMessageClass}>
            Elige cómo nos conoció.
          </p>
        ) : null}
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor={`${ids}-code`}>Código (opcional)</Label>
        <Input
          id={`${ids}-code`}
          autoComplete="off"
          aria-invalid={correction.isError}
          value={code}
          onChange={(event) => setCode(event.target.value.toUpperCase())}
        />
        {correction.isError ? (
          <p role="alert" className={fieldMessageClass}>
            {failureMessage(correction.error)}
          </p>
        ) : (
          <p className="tipo-secundario text-texto">
            De una clienta o de una instructora. Si lo escribes, decide el
            canal.
          </p>
        )}
      </div>
      <Button
        busy={correction.isPending}
        onClick={save}
        className="md:self-start"
      >
        Guardar
      </Button>
    </div>
  );
}

function AcquisitionRows({
  acquisition,
}: {
  acquisition: ClientAcquisitionDto;
}) {
  const { referrer } = acquisition;
  const answeredOtherwise =
    acquisition.declaredChannel !== "unknown" &&
    acquisition.declaredChannel !== acquisition.channel;
  return (
    <>
      <SummaryRows>
        <SummaryRow label="Canal">
          {channelLabels[acquisition.channel]}
        </SummaryRow>
        {answeredOtherwise ? (
          <SummaryRow label="Ella respondió">
            {channelLabels[acquisition.declaredChannel]}
          </SummaryRow>
        ) : null}
        {acquisition.referralCode === null ? null : (
          <SummaryRow label="Código">{acquisition.referralCode}</SummaryRow>
        )}
      </SummaryRows>
      {referrer === null ? null : (
        <p className="tipo-secundario text-texto">
          {referrer.kind === "trainer"
            ? `La trajo la instructora ${referrer.name}`
            : `La recomendó ${referrer.name}`}
        </p>
      )}
    </>
  );
}

// BKM-011 (follow-up 142): how the Client found the studio. The code, when
// there is one, decides the channel; a correction is judged the same way.
export function ClientAcquisitionBlock({ clientId }: { clientId: string }) {
  const query = useQuery(acquisitionQueryOptions(clientId));
  const [editing, setEditing] = useState(false);

  return (
    <PanelBlock
      title="¿Cómo nos conociste?"
      action={
        query.data === undefined ? undefined : editing ? (
          <button
            type="button"
            aria-label="Cerrar la corrección"
            onClick={() => setEditing(false)}
            className={cn(closeButtonClass, "-mr-2")}
          >
            <X size={22} aria-hidden="true" />
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setEditing(true)}
            className="inline-flex min-h-11 items-center rounded-[6px] tipo-compacto-500 focus-visible:shadow-foco"
          >
            Corregir
          </button>
        )
      }
    >
      {query.data !== undefined ? (
        editing ? (
          <AcquisitionForm
            acquisition={query.data}
            onDone={() => setEditing(false)}
          />
        ) : (
          <AcquisitionRows acquisition={query.data} />
        )
      ) : query.isError ? (
        <InlineError>No pudimos leer este dato.</InlineError>
      ) : (
        <div className="flex flex-col gap-2 tipo-compacto">
          <p>Cargando…</p>
          <span
            aria-hidden="true"
            className="h-3.5 w-[70%] rounded-[8px] bg-suave"
          />
        </div>
      )}
    </PanelBlock>
  );
}
