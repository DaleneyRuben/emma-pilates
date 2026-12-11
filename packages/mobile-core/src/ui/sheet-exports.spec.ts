import * as core from "../index";

describe("mobile-core sheet exports", () => {
  it("exposes the form sheet and the sheet header pieces to both apps", () => {
    expect(core.FormSheet).toBeDefined();
    expect(core.SheetHeading).toBeDefined();
    expect(core.SheetClose).toBeDefined();
  });
});
