type MatchMedia = typeof window.matchMedia;

// The shell asks matchMedia("(max-width: 1023px)"); answer true to render the
// narrow-browser layout (hamburger drawer, bottom sheets) for one test.
export function useNarrowViewport(): void {
  let original: MatchMedia;

  beforeEach(() => {
    original = window.matchMedia;
    window.matchMedia = (query: string): MediaQueryList => ({
      matches: query.includes("max-width"),
      media: query,
      onchange: null,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    });
  });

  afterEach(() => {
    window.matchMedia = original;
  });
}

/** A window whose width a test changes, telling who listens (3-A12-03). */
export function useWindowWidth(initial: number): (width: number) => void {
  let original: MatchMedia;
  let current = initial;
  const listeners = new Set<() => void>();

  beforeEach(() => {
    current = initial;
    original = window.matchMedia;
    window.matchMedia = (query: string): MediaQueryList => ({
      matches: current <= Number(/max-width: ([\d.]+)px/.exec(query)?.[1] ?? 0),
      media: query,
      onchange: null,
      addEventListener: (_: string, listener: unknown) =>
        void listeners.add(listener as () => void),
      removeEventListener: (_: string, listener: unknown) =>
        void listeners.delete(listener as () => void),
      addListener: () => undefined,
      removeListener: () => undefined,
      dispatchEvent: () => false,
    });
  });

  afterEach(() => {
    listeners.clear();
    window.matchMedia = original;
  });

  return (width) => {
    current = width;
    [...listeners].forEach((listener) => listener());
  };
}
