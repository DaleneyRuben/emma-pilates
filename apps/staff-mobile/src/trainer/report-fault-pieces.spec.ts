import type { EquipmentDto } from "@pilates/api-contracts";

import { ofUnit, usableUnits } from "./report-fault-pieces";

const unit = (typeName: string) => ({ typeName, number: 1 }) as EquipmentDto;

// Audit 2-79: the words agree with how many there are and with the machine's name.
describe("the words of a fault report", () => {
  it("counts one or several usable units", () => {
    expect(usableUnits(1)).toBe("1 que se puede usar");
    expect(usableUnits(11)).toBe("11 que se pueden usar");
  });

  it("names the unit with its article", () => {
    expect(ofUnit(unit("Reformer"))).toBe("del Reformer 1");
    expect(ofUnit(unit("Silla"))).toBe("de la Silla 1");
  });
});
