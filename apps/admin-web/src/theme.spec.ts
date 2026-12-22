import { readFileSync } from "node:fs";
import { join } from "node:path";
import { typeScale } from "./components/ui/typography";

// The type scale is closed. `@theme` holds exactly these sizes, three
// families, and no weight, leading or tracking tokens, so a new
// size cannot slip in without changing this list on purpose.
const css = readFileSync(join(__dirname, "index.css"), "utf8");
const theme = /@theme\s*\{([\s\S]*?)\n\}/.exec(css)?.[1] ?? "";

const variables = {
  Oranienbaum: "titular",
  "Crimson Pro": "serif",
  "Fira Sans": "sans",
} as const;

const declarations = (prefix: RegExp) =>
  [...theme.matchAll(/^\s*(--[\w*-]+):\s*([^;]+);/gm)]
    .filter(([, name]) => prefix.test(name!))
    .map(([, name, value]) => `${name}: ${value!.trim()}`);

describe("the admin web theme", () => {
  it("defines exactly the text sizes of the scale", () => {
    expect(declarations(/^--text-/)).toEqual([
      "--text-*: initial",
      "--text-titulo-pagina: 34px",
      "--text-titulo-pagina--line-height: 1.1",
      "--text-cifra-grande: 38px",
      "--text-cifra-grande--line-height: 1",
      "--text-cifra: 26px",
      "--text-cifra--line-height: 1.15",
      "--text-titulo-seccion: 24px",
      "--text-titulo-seccion--line-height: 1.2",
      "--text-hora: 22px",
      "--text-hora--line-height: 1.15",
      "--text-titulo-bloque: 20px",
      "--text-titulo-bloque--line-height: 1.2",
      "--text-titulo-fila: 16px",
      "--text-titulo-fila--line-height: 1.25",
      "--text-boton: 16px",
      "--text-boton--line-height: 1.2",
      "--text-boton-borde: 15px",
      "--text-boton-borde--line-height: 1.2",
      "--text-boton-chico: 14px",
      "--text-boton-chico--line-height: 1.2",
      "--text-cuerpo: 15px",
      "--text-cuerpo--line-height: 1.45",
      "--text-compacto: 14px",
      "--text-compacto--line-height: 1.4",
      "--text-compacto-500: 14px",
      "--text-compacto-500--line-height: 1.4",
      "--text-secundario: 14px",
      "--text-secundario--line-height: 1.35",
      "--text-etiqueta: 14px",
      "--text-etiqueta--line-height: 1.2",
      "--text-etiqueta-cifra: 11px",
      "--text-etiqueta-cifra--line-height: 1.2",
      "--text-columna: 12px",
      "--text-columna--line-height: 1.2",
      "--text-pastilla: 12px",
      "--text-pastilla--line-height: 1.2",
      "--text-enlace: 14px",
      "--text-enlace--line-height: 1.3",
    ]);
  });

  it("keeps three families and no weight, leading or tracking tokens", () => {
    expect(declarations(/^--(font|leading|tracking)/)).toEqual([
      "--font-*: initial",
      '--font-titular: "Oranienbaum", ui-serif, Georgia, serif',
      '--font-serif: "Crimson Pro", ui-serif, Georgia, serif',
      '--font-sans: "Fira Sans", ui-sans-serif, system-ui, sans-serif',
      "--font-weight-*: initial",
      "--leading-*: initial",
      "--tracking-*: initial",
    ]);
  });

  it("gives every style of the scale its tipo class", () => {
    const utilities = [...css.matchAll(/@utility (tipo-[\w-]+)/g)].map(
      ([, name]) => name,
    );
    expect(utilities).toEqual(
      Object.keys(typeScale).map((style) => `tipo-${style}`),
    );
  });

  it("gives each tipo class the family and weight of its style", () => {
    for (const [style, { family, weight }] of Object.entries(typeScale)) {
      const block =
        new RegExp(`@utility tipo-${style} \\{([\\s\\S]*?)\\n\\}`).exec(
          css,
        )?.[1] ?? "";
      expect([
        style,
        /font-family: var\(--font-(\w+)\)/.exec(block)?.[1],
      ]).toEqual([style, variables[family]]);
      expect([style, /font-weight: (\d+)/.exec(block)?.[1]]).toEqual([
        style,
        String(weight),
      ]);
    }
  });

  // Follow-up 345: a card's edge is a line, and only the phone's tab bar
  // casts a shadow.
  it("casts no shadow but the tab bar's", () => {
    const cast = declarations(/^--shadow-/).filter(
      (line) => !/: (0 0 0 \d+px|0 0 0 2px)/.test(line),
    );
    expect(cast).toEqual([
      "--shadow-barra: 0 8px 22px -8px rgba(74, 74, 74, 0.55)",
    ]);
  });

  it("leaves the family and weight of headings to their tipo class", () => {
    const headings = /h1,\s*h2,\s*h3\s*\{([^}]*)\}/.exec(css)?.[1] ?? "";
    expect(headings).not.toMatch(/font-(family|weight)/);
  });
});
