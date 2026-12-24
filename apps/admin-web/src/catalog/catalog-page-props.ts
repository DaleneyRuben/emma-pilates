import type { UseQueryResult } from "@tanstack/react-query";
import type { ColumnDef } from "@tanstack/react-table";
import type { ReactNode } from "react";
import type { DetailHead } from "../components/panel/detail-column";
import type { RowCard } from "../components/table/list-row";
import type { ListSearch } from "../components/table/pagination";
import type { RangeLabel } from "../components/table/table-pagination";
import type { PanelAction } from "./catalog-header";

export type CatalogPageProps<Row extends { id: string }> = {
  title: string;
  subtitle?: ReactNode;
  /** The "+ Nuevo …" action; a read-only list (AW21) has none. */
  createLabel?: string;
  loadingMessage: string;
  /** How many rows its board draws while it loads; six by default. */
  loadingRows?: number;
  /** Completes "No pudimos cargar …". */
  what: string;
  emptyMessage: ReactNode;
  /** Absent on a list with no panel at all (AW25–AW27): rows open nothing. */
  panelTitles?: { create: string; edit: string | ((row: Row) => string) };
  /** A context line under the panel title (AW29: Client · Plan). */
  panelDescription?: (row: Row) => ReactNode;
  /** Rows that open a panel; a settled record is the whole row (AW28). */
  canOpen?: (row: Row) => boolean;
  /** Answers a tapped row itself (`true`) instead of opening its panel. */
  onTap?: (row: Row, open: () => void) => boolean;
  /** FIX-089 (ListaC): a person list's circle in the phone card. */
  avatar?: (row: Row) => ReactNode;
  /** FIX-088's row drawn by hand, where the columns would not say it well. */
  card?: (
    row: Row,
    open: (row: Row) => void,
    act: (action: PanelAction) => void,
    /** A receipt's panel is open beside the list, which has 300 px (1A). */
    narrowed: boolean,
  ) => RowCard;
  /** The table's column widths, as a CSS grid. */
  template?: string;
  /** Pixels between those columns; 12 by default. */
  columnGap?: number;
  /**
   * 345 (P1): the record, a new one or a row's action opens in a column
   * beside the list, which turns into rows with the open one filled. It
   * needs a wide window; under it the panel opens over the page and the
   * list is already rows.
   */
  beside?: boolean;
  /** Its columns need 1360 px; under them the list is rows (3-A12-07). */
  wideTable?: boolean;
  /** That column's pixels; 460 by default. */
  detailWidth?: number;
  /** Rows whose panel shows a receipt: it takes the room, not the list. */
  receiptPanel?: (row: Row) => boolean;
  /** Rows on the laptop too, where a list is not a table (345). */
  rows?: boolean;
  /** What the column says next to the record's name. */
  detailHead?: (row: Row) => DetailHead;
  filter: ReactNode;
  /** More of the page between the filter and the list, with its own panels. */
  above?: (act: (action: PanelAction) => void) => ReactNode;
  /** What is above says it all: no list, nor its summary. */
  aboveOnly?: boolean;
  search: ListSearch;
  onPageChange: (page: number) => void;
  /** Steps back from a page past the last one; `onPageChange` by default. */
  onPageClamp?: (page: number) => void;
  rangeLabel?: RangeLabel;
  query: UseQueryResult<{ items: Row[]; totalItems: number }>;
  /** `act` opens a panel action from a row (FIX-088's per-row links). */
  columns: (
    open: (row: Row) => void,
    act: (action: PanelAction) => void,
    // eslint-disable-next-line @typescript-eslint/no-explicit-any -- each accessor column carries its own value type.
  ) => ColumnDef<Row, any>[];
  /** `done` closes the panel; a message becomes the page notice. */
  renderForm?: (
    row: Row | undefined,
    done: (notice?: string) => void,
  ) => ReactNode;
  /** More outlined header actions, each with its own panel (AW08). */
  panelActions?: readonly PanelAction[];
  /** Quiet text links after the actions (AW08's withdrawal history). */
  links?: ReactNode;
  /** A header action that is not a panel (AW21's campaign grant). */
  actions?: ReactNode;
  /** A summary under a loaded table (AW27's studio total). */
  footer?: ReactNode;
  /** A column beside the table from md up, under it below (FIX-091 W11). */
  aside?: ReactNode;
  /** A row to open once the page lists it (a link from another page). */
  openRowId?: string;
  /**
   * Called once `openRowId` opened, or the loaded page does not list it, so
   * the address can forget it (replacing the history entry, not pushing).
   */
  onLinkSettled?: () => void;
};
