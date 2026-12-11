import { dayOff } from "../test-support/usability-fixtures";
import { daysOffRange, daysOffRequestLine } from "./days-off-format";

const oneDay = dayOff({ startsOn: "2026-12-14", endsOn: "2026-12-14" });
const threeDays = dayOff({ startsOn: "2026-12-14", endsOn: "2026-12-16" });

describe("days off format", () => {
  it("names a range of days from the first to the last (E-D44)", () => {
    expect(daysOffRequestLine(threeDays)).toBe(
      "Pide días libres del lun 14 al mié 16 dic (3 días)",
    );
    expect(daysOffRange(threeDays)).toBe("Del lun 14 al mié 16 dic");
  });

  it("names a single day once", () => {
    expect(daysOffRequestLine(oneDay)).toBe("Pide días libres el lun 14 dic (1 día)");
    expect(daysOffRequestLine({ ...oneDay, state: "approved" })).toBe(
      "Pidió días libres el lun 14 dic (1 día)",
    );
    expect(daysOffRange(oneDay)).toBe("El lun 14 dic");
  });
});
