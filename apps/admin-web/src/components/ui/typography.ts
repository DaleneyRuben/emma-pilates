/**
 * The one type scale of the admin web (follow-up 345, the Brand Book). Every
 * text on a page uses one of these styles through its `tipo-*` class
 * (`src/index.css`), which carries family, size, weight, line-height,
 * letter-spacing and case; colour comes from the container.
 *
 * This module is the scale's single description for code: the theme test
 * checks `index.css` against it and the e2e type audit measures every page
 * with it. It is one of the two files the typography lint rule exempts.
 */
export type TypeStyle = {
  family: "Oranienbaum" | "Crimson Pro" | "Fira Sans";
  /** Size on the laptop; `narrow` is the size on the phone. */
  size: number;
  narrow?: number;
  weight: 400 | 500 | 600 | 700;
  /** Set in capitals. */
  upper?: true;
};

export const typeScale = {
  /** A page title and the greeting. */
  "titulo-pagina": { family: "Oranienbaum", size: 34, weight: 400 },
  /** A figure that leads a card. */
  "cifra-grande": { family: "Oranienbaum", size: 38, weight: 400 },
  /** The amount to compare with a receipt (1A). */
  monto: { family: "Oranienbaum", size: 50, narrow: 42, weight: 400 },
  /** The day of the class a dialog ends (16B). */
  dia: { family: "Oranienbaum", size: 42, weight: 400 },
  /** How many Clients, the figure that is the card itself (9F). */
  conteo: { family: "Oranienbaum", size: 72, narrow: 58, weight: 400 },
  /** What came in this month (9F). */
  dinero: { family: "Oranienbaum", size: 62, narrow: 50, weight: 400 },
  /** «41 de 58», where dots would be too many (9F). */
  proporcion: { family: "Oranienbaum", size: 52, narrow: 34, weight: 400 },
  /** A sentence that says a figure in words (9F). */
  frase: { family: "Fira Sans", size: 18, weight: 500 },
  /** A figure in a small card, and a section title. */
  cifra: { family: "Crimson Pro", size: 26, weight: 600 },
  /** The title of a panel, a dialog, a block. */
  "titulo-seccion": { family: "Crimson Pro", size: 24, weight: 600 },
  /** The hour in a list. */
  hora: { family: "Crimson Pro", size: 22, weight: 600 },
  /** A list's title, a month, an amount in a row. */
  "titulo-bloque": { family: "Crimson Pro", size: 20, weight: 600 },
  /** The name a row leads with. */
  "titulo-fila": { family: "Fira Sans", size: 16, weight: 500 },
  /** The main button. */
  boton: { family: "Fira Sans", size: 16, narrow: 19, weight: 700 },
  /** An outlined button. */
  "boton-borde": { family: "Fira Sans", size: 15, narrow: 16, weight: 600 },
  /** A small pill button, a tab. */
  "boton-chico": { family: "Fira Sans", size: 14, weight: 600 },
  /** Body text and what a field holds. */
  cuerpo: { family: "Fira Sans", size: 15, weight: 400 },
  /** Cells and short lines. */
  compacto: { family: "Fira Sans", size: 14, weight: 400 },
  /** A field's label, a strong value. */
  "compacto-500": { family: "Fira Sans", size: 14, weight: 500 },
  /** The line under a name. */
  secundario: { family: "Fira Sans", size: 14, weight: 400 },
  /** Capitals over a block. */
  etiqueta: { family: "Fira Sans", size: 14, weight: 600, upper: true },
  /** Capitals over a figure in a tile. */
  "etiqueta-cifra": { family: "Fira Sans", size: 11, weight: 600, upper: true },
  /** A name in the phone's tab bar. */
  pestana: { family: "Fira Sans", size: 14, weight: 500 },
  /** A table column's name. */
  columna: { family: "Fira Sans", size: 12, weight: 600, upper: true },
  /** A tag, a filter, a counter. */
  pastilla: { family: "Fira Sans", size: 12, weight: 600 },
  /** A link on its own: Rosa profundo, never underlined. */
  enlace: { family: "Fira Sans", size: 14, weight: 600 },
  /** A link inside a sentence or a row, at the size of the text around it. */
  "enlace-en-linea": { family: "Fira Sans", size: 15, weight: 600 },
} as const satisfies Record<string, TypeStyle>;

export type TypeStyleName = keyof typeof typeScale;

/** The sizes an inline link can take: `cuerpo` or `secundario` around it. */
export const inlineLinkSizes = [15, 14] as const;
