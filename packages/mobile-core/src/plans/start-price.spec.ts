import { discountDeadline, priceForStart } from "./start-price";

const plan = {
  name: "Paquete de 8 clases",
  priceCentavos: 50_200,
  listPriceCentavos: 59_000,
  discountStartsBy: "2026-12-03",
};

// Owner, 2026-12-23 (idea 9): what counts is the day the new plan starts.
describe("the price for a start date", () => {
  it("keeps the discount up to the last day, that day included", () => {
    expect(priceForStart(plan, "2026-12-03")).toEqual(plan);
  });

  it("is the list price alone from the day after", () => {
    const late = priceForStart(plan, "2026-12-04");
    expect(late.priceCentavos).toBe(59_000);
    expect(late.listPriceCentavos).toBeUndefined();
  });

  it("does not move without a last day, or without a discount", () => {
    const renewal = { ...plan, discountStartsBy: undefined };
    const single = { priceCentavos: 8_000, discountStartsBy: "2026-12-03" };
    expect(priceForStart(renewal, "2027-01-01")).toBe(renewal);
    expect(priceForStart(single, "2027-01-01")).toBe(single);
  });

  it("names the last day only while a day she can choose keeps it", () => {
    expect(discountDeadline(plan, "2026-12-03")).toEqual({ day: "2026-12-03", percent: 15 });
    expect(discountDeadline(plan, "2026-12-04")).toBeNull();
    expect(discountDeadline({ priceCentavos: 8_000 }, "2026-12-01")).toBeNull();
  });
});
