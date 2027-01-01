import { NoticeRow } from "@pilates/mobile-core";

/** C04b3: a place freed up before she joined the waitlist. News, not a mistake of hers. */
export const placeFreedLine = "Se liberó un lugar: ya puedes reservar.";

/**
 * The class detail footer's notice (C04k, C04r, C04b4): a refused booking or
 * the week's classes used, on the kit's white aviso strip with its alert, in
 * Destructivo; a place that freed up is an ordinary notice.
 */
export function FooterNotice({ children }: { children: string }) {
  const good = children === placeFreedLine;
  return (
    <NoticeRow
      danger={!good}
      icon={good ? "info" : undefined}
      message={children}
      testID="session-footer-notice"
    />
  );
}
