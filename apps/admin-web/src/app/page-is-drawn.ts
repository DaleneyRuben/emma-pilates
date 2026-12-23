/**
 * An error draws its page in its match's place, so the matches under it stay
 * pending for good and say nothing about what is on screen.
 */
export function pageIsDrawn(statuses: readonly string[]): boolean {
  const failed = statuses.indexOf("error");
  const shown = failed === -1 ? statuses : statuses.slice(0, failed + 1);
  return shown.length > 0 && !shown.includes("pending");
}
