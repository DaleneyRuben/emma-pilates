import {
  decidedToast,
  mergeQueue,
  nextInQueue,
  queueDoneToast,
  queueEyebrow,
} from "./payment-queue";
import { rejectMessage, rejectReasons } from "./reject-reasons";

// Decision 5.1 (E-D04, E-D39, E-D39a): «Confirmar pago» walks the pending
// payments in Pagos' order, «N de M por confirmar», and opens the next one.
describe("the confirm payment queue", () => {
  it("keeps the order it first saw and adds new payments at the end", () => {
    const first = mergeQueue([], ["mariana", "sofia", "fabiola"]);
    expect(first).toEqual(["mariana", "sofia", "fabiola"]);
    // Sofía is confirmed and leaves the list: she keeps her place in the count.
    expect(mergeQueue(first, ["mariana", "fabiola"])).toBe(first);
    expect(mergeQueue(first, ["mariana", "fabiola", "lucia"])).toEqual([
      "mariana",
      "sofia",
      "fabiola",
      "lucia",
    ]);
  });

  it("counts the payment's place among all of them", () => {
    const order = ["mariana", "sofia", "fabiola"];
    expect(queueEyebrow(order, "sofia")).toBe("2 de 3 por confirmar");
    expect(queueEyebrow(order, "fabiola")).toBe("3 de 3 por confirmar");
    expect(queueEyebrow(order, "someone-else")).toBeUndefined();
  });

  it("opens the next pending one after it, then the ones skipped before it", () => {
    const order = ["mariana", "sofia", "fabiola"];
    expect(nextInQueue(order, "sofia", ["mariana", "fabiola"])).toBe("fabiola");
    expect(nextInQueue(order, "fabiola", ["mariana"])).toBe("mariana");
    expect(nextInQueue(order, "mariana", [])).toBeNull();
    // A refetch that still lists the one just decided never reopens it.
    expect(nextInQueue(order, "fabiola", ["fabiola"])).toBeNull();
  });

  it("says what she just did, by the client's first name", () => {
    expect(decidedToast("confirmed", "Sofía Guzmán")).toBe("Confirmaste el pago de Sofía");
    expect(decidedToast("rejected", "Fabiola Torrez")).toBe("Rechazaste el pago de Fabiola");
  });

  it("sums up the queue at its end", () => {
    expect(queueDoneToast({ confirmed: 3, rejected: 0 })).toBe("Confirmaste 3 pagos");
    expect(queueDoneToast({ confirmed: 1, rejected: 0 })).toBe("Confirmaste 1 pago");
    expect(queueDoneToast({ confirmed: 0, rejected: 2 })).toBe("Rechazaste 2 pagos");
    expect(queueDoneToast({ confirmed: 2, rejected: 1 })).toBe("Revisaste 3 pagos");
  });
});

// Decision 5.6 (E-D05): each reason fills in the message the client reads.
describe("the rejection reasons", () => {
  it("offers the four reasons in the board's order", () => {
    expect(rejectReasons).toEqual([
      "El monto no coincide",
      "No se ve bien",
      "Comprobante repetido",
      "Otro motivo",
    ]);
  });

  it("fills in an editable message for each, and leaves «Otro motivo» to her", () => {
    expect(rejectMessage("El monto no coincide", "Bs 697", "plan")).toBe(
      "El monto de la transferencia no coincide: el plan cuesta Bs 697. Envía el comprobante del monto completo.",
    );
    expect(rejectMessage("El monto no coincide", "Bs 250", "evaluation")).toBe(
      "El monto de la transferencia no coincide: la evaluación cuesta Bs 250. Envía el comprobante del monto completo.",
    );
    expect(rejectMessage("No se ve bien", "Bs 697", "plan")).toBe(
      "No se ve bien el comprobante. Envía una foto donde se lean el monto y la fecha.",
    );
    expect(rejectMessage("Comprobante repetido", "Bs 697", "plan")).toBe(
      "Este comprobante ya se usó en otro pago. Envía el de esta transferencia.",
    );
    expect(rejectMessage("Otro motivo", "Bs 697", "plan")).toBe("");
  });
});
