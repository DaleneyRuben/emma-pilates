import type { UseQueryResult } from "@tanstack/react-query";
import type { ReactNode } from "react";
import {
  LoadingNotice,
  QueryFailure,
} from "../../components/page/query-failure";
import { PanelBlock } from "../../components/panel/summary-rows";
import { ChevronRight } from "../../components/ui/icons";
import { NeutralNotice } from "../../components/ui/neutral-notice";
import { cn } from "../../lib/cn";

/** One row of a Client file list: a circle, what and when, and a tag. */
export function ClientFileItem({
  lead,
  title,
  children,
  aside,
  onOpen,
}: {
  lead: ReactNode;
  title: ReactNode;
  /** The lines under the title. */
  children: ReactNode;
  aside?: ReactNode;
  /** The whole row opens something, with a chevron. */
  onOpen?: () => void;
}) {
  const content = (
    <>
      {lead}
      <span className="flex min-w-0 flex-1 flex-col gap-px">
        {title}
        {children}
      </span>
      {aside}
    </>
  );
  const row = "flex min-h-12 items-center gap-2.5 py-2.5";
  return onOpen === undefined ? (
    <li className={row}>{content}</li>
  ) : (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className={cn(row, "w-full text-left focus-visible:shadow-foco")}
      >
        {content}
        <ChevronRight size={16} aria-hidden="true" className="shrink-0" />
      </button>
    </li>
  );
}

// P03's file lists: a titled block of rows, read with its own loading,
// failure and empty states.
export function ClientFileSection<Data>({
  title,
  query,
  what,
  loading,
  empty,
  rowCount = 2,
  children,
}: {
  title: string;
  query: UseQueryResult<Data>;
  /** Completes "No pudimos cargar …". */
  what: string;
  loading: string;
  empty: string;
  /** The rows drawn while it loads. */
  rowCount?: number;
  /** The rows, or null when there is none. */
  children: (data: Data) => ReactNode[] | null;
}) {
  const rows = query.data === undefined ? null : children(query.data);
  return (
    <PanelBlock title={title}>
      {query.isPending ? (
        <LoadingNotice rows={rowCount}>{loading}</LoadingNotice>
      ) : query.isError ? (
        <QueryFailure
          error={query.error}
          what={what}
          onRetry={() => void query.refetch()}
        />
      ) : rows === null || rows.length === 0 ? (
        <NeutralNotice icon="info">{empty}</NeutralNotice>
      ) : (
        <ul className="flex flex-col divide-y divide-borde border-y border-borde md:rounded-tarjeta md:border md:bg-superficie md:px-4">
          {rows}
        </ul>
      )}
    </PanelBlock>
  );
}
