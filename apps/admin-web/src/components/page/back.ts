import { useContext } from "react";
import { PageNameContext } from "./page-name-context";

/** The way back from a phone screen: 44 px tall around a 36 px circle. */
export const backClass =
  "inline-flex min-h-11 items-center gap-2 self-start rounded-full pr-3 text-texto focus-visible:shadow-foco";

export const useBackName = (): string => {
  const page = useContext(PageNameContext);
  return page === undefined ? "Volver" : `Volver a ${page}`;
};
