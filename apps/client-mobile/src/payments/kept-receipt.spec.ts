import { forgetReceipt, readKeptReceipt, startKeeping } from "./kept-receipt";

const picked = (name: string) => `file:///cache/${name}.jpg`;

describe("the receipt photo kept on the phone", () => {
  afterEach(() => forgetReceipt());

  it("is only for its purchase", async () => {
    const kept = await startKeeping("intent-1")(picked("a"));

    expect(kept).not.toBeNull();
    await expect(readKeptReceipt("intent-1")).resolves.toBe(kept);
    await expect(readKeptReceipt("intent-2")).resolves.toBeNull();
  });

  // Android draws a file it already drew from memory, by its path.
  it("has another path when she changes it, and only the last one stays", async () => {
    const first = await startKeeping("intent-1")(picked("a"));
    const second = await startKeeping("intent-1")(picked("b"));

    expect(second).not.toBe(first);
    await expect(readKeptReceipt("intent-1")).resolves.toBe(second);
  });

  it("is not kept when it was forgotten while it uploaded", async () => {
    const keep = startKeeping("intent-1");
    await forgetReceipt();

    await expect(keep(picked("a"))).resolves.toBeNull();
    await expect(readKeptReceipt("intent-1")).resolves.toBeNull();
  });

  it("is not kept when it was forgotten while it was copied", async () => {
    const copying = startKeeping("intent-1")(picked("a"));
    await forgetReceipt();

    await expect(copying).resolves.toBeNull();
    await expect(readKeptReceipt("intent-1")).resolves.toBeNull();
  });
});
