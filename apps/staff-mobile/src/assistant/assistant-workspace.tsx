import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

import type {
  ChangeHealthPauseParams,
  HealthPauseDetailParams,
  HealthPauseParams,
  HealthPauseReviewParams,
} from "../navigation/staff-route-params";
import { useIsTablet } from "../ui/use-is-tablet";
import type { ConfirmedBooking } from "./assistant-session-detail-screen";

// On tablets the Client Overview, her Bookings, and her history live in a
// detail panel beside Client Search instead of being pushed as screens.
export type ClientPanel =
  | {
      view: "overview";
      clientId: string;
      pauseNotice?: string;
      pauseSavedAt?: number;
      reopened?: boolean;
    }
  | {
      view: "bookings";
      clientId: string;
      clientName: string;
      clientPhoto: ClientPhoto;
      confirmed?: ConfirmedBooking;
    }
  | { view: "history"; clientId: string; clientName: string; clientPhoto: ClientPhoto }
  // Follow-up 347: every step of a health pause stays beside the search (E-C18T).
  | ({ view: "pause" } & HealthPauseParams)
  | ({ view: "pauseChange" } & ChangeHealthPauseParams)
  | ({ view: "pauseDetail" } & HealthPauseDetailParams)
  | ({ view: "pauseReview" } & HealthPauseReviewParams);

type ClientPhoto = { imageAssetId: string } | null;

type AssistantWorkspace = {
  /** Counts every `show`, so reopening the same Client remounts her panel. */
  opened: number;
  panel: ClientPanel | null;
  /** Tester 5b: empties the search beside the panel, as after creating a Client. */
  resetSearch: () => void;
  /** Counts every `resetSearch`, so the search remounts empty. */
  searchResets: number;
  show: (panel: ClientPanel | null) => void;
  split: boolean;
};

const WorkspaceContext = createContext<AssistantWorkspace>({
  opened: 0,
  panel: null,
  resetSearch: () => undefined,
  searchResets: 0,
  show: () => undefined,
  split: false,
});

export function AssistantWorkspaceProvider({ children }: { children: ReactNode }) {
  const split = useIsTablet();
  const [{ opened, panel }, setPanel] = useState<{
    opened: number;
    panel: ClientPanel | null;
  }>({ opened: 0, panel: null });
  const show = useCallback(
    (next: ClientPanel | null) =>
      setPanel((current) => ({ opened: current.opened + 1, panel: next })),
    [],
  );
  const [searchResets, setSearchResets] = useState(0);
  const resetSearch = useCallback(() => setSearchResets((count) => count + 1), []);
  const value = useMemo(
    () => ({ opened, panel, resetSearch, searchResets, show, split }),
    [opened, panel, resetSearch, searchResets, show, split],
  );
  return <WorkspaceContext.Provider value={value}>{children}</WorkspaceContext.Provider>;
}

export function useAssistantWorkspace(): AssistantWorkspace {
  return useContext(WorkspaceContext);
}

const InPanelContext = createContext(false);

export const InClientPanel = InPanelContext.Provider;

export function useInClientPanel(): boolean {
  return useContext(InPanelContext);
}
