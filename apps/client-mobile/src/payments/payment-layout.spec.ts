import { paymentLayout, paymentStep, planLines } from "./payment-layout";

const at = (width: number, height: number, more = {}) =>
  paymentLayout({ fontScale: 1, height, insetTop: 24, width, ...more });

describe("paymentLayout", () => {
  it.each([
    ["a phone", at(390, 844, { insetTop: 46 }), "titulo-56", 24, 146, false],
    ["320 points", at(320, 640, { insetTop: 20 }), "titulo-46", 20, 138, true],
    ["large type", at(390, 844, { fontScale: 1.3 }), "titulo-56", 24, 146, true],
    ["an Android tablet", at(800, 1280), "titulo-76", 140, 256, false],
    ["an iPad on its side", at(1194, 834), "titulo-92", 64, 232, false],
  ])("draws %s as its sheet", (_name, layout, amount, margin, qr, stacked) => {
    expect(layout).toMatchObject({ margin, qr, stacked });
    expect(layout.look.amount).toBe(amount);
  });

  it("puts the layers on a panel only on a tablet's side", () => {
    expect(at(1194, 834).panelLeft).toBe(590);
    expect(at(800, 1280).panelLeft).toBeUndefined();
    expect(at(390, 844).panelLeft).toBeUndefined();
  });
});

describe("planLines", () => {
  const name = "Trimestral 36 clases";
  it("keeps one line where it fits", () => {
    expect(planLines(name, "empieza hoy", at(390, 844))).toEqual([
      "Plan Trimestral 36 clases · empieza hoy",
    ]);
    expect(planLines(name, "el mismo monto de tu compra", at(800, 1280))).toEqual([
      "Plan Trimestral 36 clases · el mismo monto de tu compra",
    ]);
  });

  it("parts it in two where it does not", () => {
    const two = ["Plan Trimestral 36 clases", "El mismo monto de tu compra"];
    expect(planLines(name, "el mismo monto de tu compra", at(390, 844))).toEqual(two);
    expect(planLines(name, "empieza hoy", at(390, 844, { fontScale: 1.3 }))).toEqual([
      "Plan Trimestral 36 clases",
      "Empieza hoy",
    ]);
  });

  it("says the part it has", () => {
    expect(planLines(name, null, at(390, 844))).toEqual(["Plan Trimestral 36 clases"]);
    expect(planLines(undefined, "el mismo monto de tu compra", at(390, 844))).toEqual([
      "El mismo monto de tu compra",
    ]);
  });
});

describe("paymentStep", () => {
  it.each([
    ["save", false, false, false],
    ["choose", false, true, false],
    ["send", true, true, false],
    // Without saving the QR, her photo leads too.
    ["send", true, false, false],
    ["send", false, true, true],
  ])("is «%s» with photo %s, QR saved %s, uploading %s", (step, hasPhoto, saved, uploading) => {
    expect(paymentStep({ hasPhoto, saved, uploading })).toBe(step);
  });
});
