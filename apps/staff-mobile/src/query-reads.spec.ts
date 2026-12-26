import { ApiReadError } from "@pilates/mobile-core";

import { readFailed } from "./query-reads";

describe("a read that failed", () => {
  it("is one with no usable answer", () => {
    expect(readFailed({ data: { status: 500 }, isError: false })).toBe(true);
    expect(readFailed({ error: new TypeError("Network request failed"), isError: true })).toBe(
      true,
    );
    expect(readFailed({ isError: false })).toBe(false);
  });

  it("keeps the saved answer with no connection, not when the server answers badly", () => {
    const data = { status: 200 };
    expect(
      readFailed({ data, error: new TypeError("Network request failed"), isError: true }),
    ).toBe(false);
    expect(readFailed({ data, error: new ApiReadError(500, "internal"), isError: true })).toBe(
      true,
    );
  });
});
