import { evaluationWindow } from "./evaluation-window";

// BG-1: booking, cancelling and moving an Evaluation close at the studio's
// Cancellation Window, so the copy reads it instead of a fixed «3 horas».
describe("evaluationWindow", () => {
  it("writes the studio's window as the class footer does", () => {
    expect(evaluationWindow(150)).toBe("2 h 30");
    expect(evaluationWindow(180)).toBe("3 h");
    expect(evaluationWindow(45)).toBe("45 min");
  });

  it("is unknown until the studio rules arrive", () => {
    expect(evaluationWindow(undefined)).toBeNull();
  });
});
