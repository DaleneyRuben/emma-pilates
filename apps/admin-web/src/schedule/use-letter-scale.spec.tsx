import { act, renderHook } from "@testing-library/react";
import { useLetterScale } from "./use-letter-scale";

const root = document.documentElement;

describe("the scale of the browser's letter", () => {
  const original = globalThis.ResizeObserver;
  let grown: () => void = () => undefined;

  beforeEach(() => {
    globalThis.ResizeObserver = class {
      constructor(callback: () => void) {
        grown = callback;
      }
      observe() {}
      unobserve() {}
      disconnect() {}
    } as unknown as typeof ResizeObserver;
  });
  afterEach(() => {
    globalThis.ResizeObserver = original;
    root.style.fontSize = "";
  });

  it("follows a letter made larger with the page open", () => {
    const { result } = renderHook(() => useLetterScale());
    expect(result.current).toBe(1);

    root.style.fontSize = "20px";
    act(() => grown());
    expect(result.current).toBe(1.25);
  });

  it("never goes under the usual size", () => {
    root.style.fontSize = "12px";
    expect(renderHook(() => useLetterScale()).result.current).toBe(1);
  });
});
