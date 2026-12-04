import { NoticeRow } from "@pilates/mobile-core";

/**
 * The class detail footer's notice (C04k, C04r, C04b4): a refused booking or
 * the week's classes used, on the kit's white aviso strip with its alert, in
 * Destructivo.
 */
export function FooterNotice({ children }: { children: string }) {
  return <NoticeRow danger message={children} testID="session-footer-notice" />;
}
