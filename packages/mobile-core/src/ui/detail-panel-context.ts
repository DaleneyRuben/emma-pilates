import { createContext, useContext } from "react";

/** Set by `DetailPanel` around a phone screen drawn beside its list. */
export const DetailPanelContext = createContext(false);

/** True inside a `DetailPanel`: its header draws no way back (the list is beside it). */
export function useInDetailPanel(): boolean {
  return useContext(DetailPanelContext);
}
