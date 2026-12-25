/**
 * The one type scale of the admin web (follow-up 371: two
 * fonts, eight sizes). Every
 * text on a page uses one of these styles through its `tipo-*` class
 * (`src/index.css`), which carries family, size, weight, line-height,
 * letter-spacing and case; colour comes from the container.
 *
 * This module is the scale's single description for code: the theme test
 * checks `index.css` against it and the e2e type audit measures every page
 * with it. It is one of the two files the typography lint rule exempts.
 */
export type TypeStyle = {
  family: "Oranienbaum" | "Fira Sans";
  size: number;
  /** The size on the phone, when it is another. */
  narrow?: number;
  weight: 400 | 500 | 600;
  /** Set in capitals. */
  upper?: true;
};

export const typeScale = {
  /** A page title and the greeting. */
  "titulo-pagina": { family: "Oranienbaum", size: 34, weight: 400 },
  /** The main amount or figure, one per block. */
  "cifra-grande": { family: "Oranienbaum", size: 38, weight: 400 },
  /** The title of a section, a panel, a dialog; a total; the hour in a list. */
  "titulo-seccion": { family: "Fira Sans", size: 20, weight: 600 },
  /** The studio's name over the side menu. */
  marca: { family: "Fira Sans", size: 17, weight: 600 },
  /** The name a row leads with. */
  "titulo-fila": { family: "Fira Sans", size: 15, weight: 500 },
  /** An amount in a list. */
  valor: { family: "Fira Sans", size: 15, weight: 600 },
  /** The main button and the number of a day. */
  boton: { family: "Fira Sans", size: 16, weight: 600 },
  /** An outlined button. */
  "boton-borde": { family: "Fira Sans", size: 16, weight: 600 },
  /** A small pill button, a tab, a filter. */
  "boton-chico": { family: "Fira Sans", size: 14, weight: 600 },
  /** Body text and a table's cells. */
  cuerpo: { family: "Fira Sans", size: 15, weight: 400 },
  /** What a field holds: under 16, Safari on an iPhone zooms into it. */
  campo: { family: "Fira Sans", size: 15, narrow: 16, weight: 400 },
  /** Short lines. */
  compacto: { family: "Fira Sans", size: 14, weight: 400 },
  /** A field's label, a strong value. */
  "compacto-500": { family: "Fira Sans", size: 14, weight: 500 },
  /** The line under a name. */
  secundario: { family: "Fira Sans", size: 14, weight: 400 },
  /** Capitals over a block. */
  etiqueta: { family: "Fira Sans", size: 14, weight: 600, upper: true },
  /** Capitals over a figure in a tile. */
  "etiqueta-cifra": { family: "Fira Sans", size: 12, weight: 600, upper: true },
  /** A name in the phone's tab bar. */
  pestana: { family: "Fira Sans", size: 14, weight: 500 },
  /** A table column's name. */
  columna: { family: "Fira Sans", size: 12, weight: 600, upper: true },
  /** A tag, a counter, the name of a day. */
  pastilla: { family: "Fira Sans", size: 12, weight: 600 },
  /** A link on its own: Rosa profundo, never underlined. */
  enlace: { family: "Fira Sans", size: 14, weight: 600 },
  /** A link inside a sentence or a row, at the size of the text around it. */
  "enlace-en-linea": { family: "Fira Sans", size: 15, weight: 600 },
} as const satisfies Record<string, TypeStyle>;

export type TypeStyleName = keyof typeof typeScale;

/** The sizes an inline link can take: `cuerpo` or `secundario` around it. */
export const inlineLinkSizes = [15, 14] as const;
