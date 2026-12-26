import { theExpense } from "./expense-words";

describe("theExpense", () => {
  it("names the usual ones by their article", () => {
    expect(theExpense("Alquiler")).toBe("el alquiler");
    expect(theExpense(" Luz ")).toBe("la luz");
  });

  it("speaks of the payment where a name is unknown or plural", () => {
    expect(theExpense("Servicios")).toBe("el pago de Servicios");
    expect(theExpense("Insumos")).toBe("el pago de Insumos");
  });
});
