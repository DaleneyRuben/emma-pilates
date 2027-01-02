import { createContext } from "react";

/** Under this width a tablet's Inicio is the 02T Android board's single column. */
export const narrowTabletWidth = 820;

/** The paired iPad layout (02T): Inicio's blocks span the whole content width, past the 720 pt cap. */
export const HomeFullWidth = createContext(false);
