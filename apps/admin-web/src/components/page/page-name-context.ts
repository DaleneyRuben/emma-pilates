import { createContext } from "react";

/**
 * The name of the page behind a panel, which the phone's «‹» goes back to.
 * The shell gives it; without a shell the way back just says «Volver».
 */
export const PageNameContext = createContext<string | undefined>(undefined);
