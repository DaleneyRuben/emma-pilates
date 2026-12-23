import { joinedCosts } from "./cost-names";

const expense = (name: string) => ({
  kind: "expense" as const,
  name,
  paidCentavos: 0,
  pendingCentavos: 100,
});

describe("joinedCosts", () => {
  it("reads as a phrase and keeps an acronym", () => {
    expect(joinedCosts([expense("Alquiler"), expense("Internet")])).toBe(
      "Alquiler e internet",
    );
    expect(joinedCosts([expense("Luz"), expense("AFP")])).toBe("Luz y AFP");
  });
});
