import { act, renderHook } from "@testing-library/react-native";

import { type SalaryDraft, useSalaryDraft } from "./salary-draft";

const initial: SalaryDraft = { amount: 350_000, paidOn: "2026-12-03", receiptAssetId: null };

// Review of #439: a receipt whose upload ends after Pagar sueldo closed must
// not come back as attached the next time that salary opens.
describe("useSalaryDraft", () => {
  it("drops a change that lands after every screen of the statement closed", async () => {
    const first = await renderHook(() => useSalaryDraft("statement-closed", initial));
    const [, change] = first.result.current;
    await first.unmount();

    await act(async () => change({ receiptAssetId: "asset-late" }));

    const again = await renderHook(() => useSalaryDraft("statement-closed", initial));
    expect(again.result.current[0]).toEqual(initial);
    await again.unmount();
  });

  it("shares a change between two screens of the same statement", async () => {
    const panel = await renderHook(() => useSalaryDraft("statement-shared", initial));
    const pushed = await renderHook(() => useSalaryDraft("statement-shared", initial));

    await act(async () => panel.result.current[1]({ receiptAssetId: "asset-1" }));

    expect(pushed.result.current[0].receiptAssetId).toBe("asset-1");
    await panel.unmount();
    expect(pushed.result.current[0].receiptAssetId).toBe("asset-1");
    await pushed.unmount();
  });
});
