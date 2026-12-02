import { backToClientFile } from "./use-previous-route";

describe("backToClientFile", () => {
  it("names the client only when her file is under the screen", () => {
    expect(backToClientFile("ClientOverview", "Lucía Fernández")).toBe("Lucía Fernández");
    expect(backToClientFile("ClientBookings", "Lucía Fernández")).toBeUndefined();
    expect(backToClientFile("AssistantSessionDetail", "Lucía Fernández")).toBeUndefined();
  });

  it("leaves an empty name out", () => {
    expect(backToClientFile("ClientOverview", " ")).toBeUndefined();
  });
});
