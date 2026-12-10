import { NoticeRow } from "@pilates/mobile-core";

import type { AttendanceNotice } from "./pay-attendance-notice";

/**
 * E-M01, E-M01T, E-M12 (inventory A8): the `aviso` with the clock, on the
 * screen's rosa 50 with its rosa 200 rule. Mis pagos and the statement beside
 * it say what waits and the deadline; the statement alone only the reminder.
 */
export function AttendanceNoticeRow({
  notice,
  reminder = false,
}: {
  notice: AttendanceNotice;
  reminder?: boolean;
}) {
  if (reminder) {
    return notice.reminder === null ? null : (
      <NoticeRow
        bordered
        icon="clock"
        message={notice.reminder}
        soft
        strong
        testID="pay-attendance-notice"
      />
    );
  }
  // Classes only in review have no deadline: the title alone, as one line.
  return notice.message === null ? (
    <NoticeRow
      bordered
      icon="clock"
      message={notice.title}
      soft
      strong
      testID="pay-attendance-notice"
    />
  ) : (
    <NoticeRow
      bordered
      icon="clock"
      message={notice.message}
      soft
      testID="pay-attendance-notice"
      title={notice.title}
    />
  );
}
