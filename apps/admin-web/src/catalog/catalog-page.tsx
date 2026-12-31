import { useCallback, useEffect, useRef, useState } from "react";
import { isForbidden } from "../components/page/is-forbidden";
import { PageNotice } from "../components/page/page-notice";
import { LoadingNotice, QueryFailure } from "../components/page/query-failure";
import { PanelBackContext } from "../components/panel/panel-back";
import { useColumnFocus } from "../components/panel/use-column-focus";
import { useMovableContent } from "../components/panel/use-movable-content";
import { DetailColumn } from "../components/panel/detail-column";
import { SidePanel } from "../components/panel/side-panel";
import { DataTable } from "../components/table/data-table";
import { pageCount } from "../components/table/pagination";
import { useMediaQuery } from "../shell/use-media-query";
import { CatalogHeader, type PanelAction } from "./catalog-header";
import type { CatalogPageProps } from "./catalog-page-props";

export type { PanelAction } from "./catalog-header";

/** Too narrow for a list with its record beside it, or for a wide table. */
export const tightViewportQuery = "(max-width: 1279px)";

/** Under it, eight columns, or some beside a summary, have no room. */
export const tightWithAsideQuery = "(max-width: 1359px)";

type PanelState<Row> =
  | { kind: "closed" }
  | { kind: "record"; row?: Row }
  | { kind: "action"; action: PanelAction };

/**
 * The list convention (design system → List pages): title and a "+ Nuevo …"
 * primary action (absent on read-only lists), optionally more actions with
 * their own panels and quiet links, one allowlisted filter, a
 * dense page-and-offset table whose rows open the record in the side panel.
 * The catalog pages and the People pages (WEB-004) share it; the oversight
 * lists (WEB-008) use it without a panel.
 */
export function CatalogPage<Row extends { id: string }>({
  title,
  subtitle,
  createLabel,
  loadingMessage,
  loadingRows,
  what,
  emptyMessage,
  panelTitles,
  panelDescription,
  canOpen,
  onTap,
  avatar,
  card,
  template,
  columnGap,
  beside = false,
  wideTable = false,
  detailWidth = 460,
  receiptPanel,
  rows = false,
  detailHead,
  filter,
  above,
  aboveOnly = false,
  search,
  onPageChange,
  onPageClamp = onPageChange,
  rangeLabel,
  query,
  columns,
  renderForm,
  panelActions = [],
  links,
  actions,
  footer,
  aside,
  openRowId,
  onLinkSettled,
}: CatalogPageProps<Row>) {
  const [panel, setPanel] = useState<PanelState<Row>>({ kind: "closed" });
  const [notice, setNotice] = useState<string | null>(null);
  const [opener, setOpener] = useState<Element | null>(null);
  const show = (next: PanelState<Row>) => {
    setOpener(document.activeElement);
    setNotice(null);
    setPanel(next);
  };
  const openPanel = (row?: Row) => show({ kind: "record", row });
  const open = (row?: Row) => {
    if (row !== undefined && onTap?.(row, () => openPanel(row))) return;
    openPanel(row);
  };
  const act = (action: PanelAction) => show({ kind: "action", action });
  const roomy = !useMediaQuery(tightViewportQuery);
  const close = () => setPanel({ kind: "closed" });
  // What is open may first take a step back instead (W12).
  const stepBack = useRef<(() => void) | null>(null);
  const setStepBack = useCallback((step: (() => void) | null) => {
    stepBack.current = step;
  }, []);
  const dismiss = () => (stepBack.current ?? close)();
  const forbidden = isForbidden(query.error);
  const done = (message?: string) => {
    close();
    setNotice(message ?? null);
  };
  // A linked row opens once, while rendering (no effect-driven setState).
  const linked = query.data?.items.find((row) => row.id === openRowId);
  const [openedLink, setOpenedLink] = useState<string | undefined>();
  if (linked !== undefined && openedLink !== linked.id) {
    setOpenedLink(linked.id);
    setNotice(null);
    setPanel({ kind: "record", row: linked });
  } else if (openRowId === undefined && openedLink !== undefined) {
    setOpenedLink(undefined);
  }
  const linkMissing =
    openRowId !== undefined &&
    query.isSuccess &&
    !query.isPlaceholderData &&
    linked === undefined;
  useEffect(() => {
    if (openedLink !== undefined || linkMissing) onLinkSettled?.();
  }, [openedLink, linkMissing, onLinkSettled]);
  // FIX-090: an address past the last page of a list with rows steps back
  // to it, so it never reads «Página 2 de 1» over the empty message.
  const lastPage =
    query.data === undefined ||
    query.isPlaceholderData ||
    query.data.totalItems === 0
      ? undefined
      : pageCount(query.data.totalItems, search.pageSize);
  useEffect(() => {
    if (lastPage !== undefined && search.page > lastPage) {
      onPageClamp(lastPage);
    }
  }, [lastPage, search.page, onPageClamp]);

  // W4: an empty page kept from the previous filter is not the new filter's
  // answer, so it reads as loading rather than as that filter's empty state.
  const waiting =
    query.isPending ||
    (query.isPlaceholderData && query.data.items.length === 0);
  // The page's own copy of the open row follows an edit of the record.
  const openRow =
    panel.kind === "record" && panel.row !== undefined
      ? (query.data?.items.find((row) => row.id === panel.row?.id) ?? panel.row)
      : undefined;
  const inColumn = beside && roomy && panel.kind !== "closed";
  const withReceipt = openRow !== undefined && receiptPanel?.(openRow) === true;
  const panelKey =
    panel.kind === "action"
      ? `action:${panel.action.label}:${panel.action.recordId ?? ""}`
      : (openRow?.id ?? "new");
  useColumnFocus(inColumn ? panelKey : undefined, opener);

  const listing = waiting ? (
    <LoadingNotice rows={loadingRows}>{loadingMessage}</LoadingNotice>
  ) : query.isError ? (
    <QueryFailure
      error={query.error}
      what={what}
      onRetry={() => void query.refetch()}
    />
  ) : (
    <>
      <DataTable
        columns={columns(openPanel, act)}
        rows={query.data.items}
        rowId={(row) => row.id}
        emptyMessage={emptyMessage}
        onRowClick={renderForm === undefined ? undefined : open}
        canClickRow={canOpen}
        avatar={avatar}
        card={
          card === undefined
            ? undefined
            : (row) => card(row, open, act, inColumn && withReceipt)
        }
        template={template}
        columnGap={columnGap}
        asRows={rows || inColumn}
        rowsQuery={
          beside
            ? wideTable
              ? tightWithAsideQuery
              : tightViewportQuery
            : aside === undefined
              ? undefined
              : tightWithAsideQuery
        }
        selectedId={openRow?.id}
        pagination={{
          page: search.page,
          pageSize: search.pageSize,
          totalItems: query.data.totalItems,
          onPageChange,
          rangeLabel,
        }}
      />
      {footer}
    </>
  );

  const panelTitle =
    panel.kind === "action"
      ? panel.action.label
      : panelTitles === undefined
        ? ""
        : openRow === undefined
          ? panelTitles.create
          : typeof panelTitles.edit === "string"
            ? panelTitles.edit
            : panelTitles.edit(openRow);
  const panelContent =
    panel.kind === "closed"
      ? null
      : panel.kind === "action"
        ? panel.action.render(done)
        : renderForm?.(openRow, done);

  // The form goes with its panel from beside the list to over it.
  const { kept, slot } = useMovableContent(
    panelContent === null ? null : (
      <PanelBackContext value={setStepBack}>{panelContent}</PanelBackContext>
    ),
    panelKey,
    inColumn,
  );

  return (
    <article className="flex flex-col gap-3 md:gap-5">
      <CatalogHeader
        title={title}
        subtitle={subtitle}
        {...(forbidden
          ? { panelActions: [] }
          : { createLabel, panelActions, links, actions })}
        creating={panel.kind !== "closed"}
        onCreate={() => open()}
        onAction={act}
      />
      {filter}
      {notice === null ? null : <PageNotice>{notice}</PageNotice>}
      {above?.(act)}
      {aboveOnly ? null : inColumn && renderForm !== undefined ? (
        <div
          className="grid items-start gap-5"
          style={{
            gridTemplateColumns: withReceipt
              ? "300px minmax(0,1fr)"
              : `minmax(0,1fr) ${detailWidth}px`,
          }}
        >
          <div className="flex min-w-0 flex-col gap-5">{listing}</div>
          <DetailColumn
            key={panelKey}
            title={panelTitle}
            head={
              openRow === undefined
                ? undefined
                : { ...detailHead?.(openRow), receipt: withReceipt }
            }
            onClose={dismiss}
          >
            {slot}
          </DetailColumn>
        </div>
      ) : aside === undefined ? (
        listing
      ) : (
        <div className="grid items-start gap-5 md:grid-cols-[minmax(0,1fr)_320px]">
          <div className="flex min-w-0 flex-col gap-5">{listing}</div>
          {aside}
        </div>
      )}
      {panelTitles === undefined || renderForm === undefined ? null : (
        <SidePanel
          open={panel.kind !== "closed" && !inColumn}
          onOpenChange={(next) => {
            if (!next) dismiss();
          }}
          title={panelTitle}
          receipt={withReceipt}
          description={
            openRow === undefined ? undefined : panelDescription?.(openRow)
          }
        >
          <div className="flex flex-1 flex-col">{slot}</div>
        </SidePanel>
      )}
      {kept}
    </article>
  );
}

/** The row's name as the keyboard way into its panel. */
export function RowOpener({
  label,
  action,
  onOpen,
}: {
  label: string;
  /** What a screen reader hears, when the name does not say it. */
  action?: string;
  onOpen: () => void;
}) {
  return (
    <button
      type="button"
      aria-label={action}
      onClick={(event) => {
        event.stopPropagation();
        onOpen();
      }}
      className="rounded-[6px] text-left tipo-compacto-500 focus-visible:shadow-foco"
    >
      {label}
    </button>
  );
}
