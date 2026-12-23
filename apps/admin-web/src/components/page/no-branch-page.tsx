import { useQuery } from "@tanstack/react-query";
import type { ReactNode } from "react";
import { activeBranchesQueryOptions } from "../../shell/branch/branch-queries";
import { LoadingNotice, QueryFailure } from "./query-failure";
import { PageHeader } from "./page-header";
import { EmptyState } from "../ui/empty-state";

// A Branch-scoped page before the selector has a Branch: still reading the
// active Branches, the read failed, or the studio has none yet.
export function NoBranchPage({
  title,
  pending,
  loadingMessage,
  emptyMessage,
  emptyTitle,
  emptyAction,
}: {
  title: string;
  pending: boolean;
  loadingMessage: string;
  emptyMessage: string;
  emptyTitle?: string;
  emptyAction?: ReactNode;
}) {
  const branches = useQuery(activeBranchesQueryOptions());
  return (
    <article className="flex flex-col gap-5">
      <PageHeader title={title} />
      {pending ? (
        <LoadingNotice>{loadingMessage}</LoadingNotice>
      ) : branches.isError ? (
        <QueryFailure
          error={branches.error}
          what="las sucursales"
          onRetry={() => void branches.refetch()}
        />
      ) : (
        <EmptyState title={emptyTitle} action={emptyAction}>
          {emptyMessage}
        </EmptyState>
      )}
    </article>
  );
}
