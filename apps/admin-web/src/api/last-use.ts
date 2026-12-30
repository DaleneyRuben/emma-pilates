// ADR-0030: what the page asks on its own (a timer, a connection that came
// back) must not extend the 30 minutes. A request counts as hers while her
// last touch, key or turn of the wheel is under a minute old: as long as the lists' own timer,
// so somebody filling in a long form is not taken for absent.
const recentUse = 60_000;

// The wheel and not `scroll`, which the page also does by itself.
const uses = [
  "pointerdown",
  "click",
  "keydown",
  "input",
  "popstate",
  "wheel",
] as const;

let lastUse = Date.now();

for (const use of uses) {
  window.addEventListener(
    use,
    () => {
      lastUse = Date.now();
    },
    { capture: true, passive: true },
  );
}

/** Nobody has touched the page lately, so nobody asked for this request. */
export const isAutomaticRequest = (): boolean =>
  Date.now() - lastUse >= recentUse;
