import { signInAfterPasswordReset } from "./sign-in-after-reset";

// Follow-up 340 (decision 2): a new password signs her in on her first
// screen, and like any password sign-in it may offer Face ID there.
describe("signing in after a password reset", () => {
  it("starts her session with the Face ID offer", async () => {
    const start = jest.fn().mockResolvedValue(undefined);

    await signInAfterPasswordReset(start)("credential-1");

    expect(start).toHaveBeenCalledWith("credential-1", { offerBiometrics: true });
  });
});
