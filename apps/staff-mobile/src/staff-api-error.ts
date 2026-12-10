/**
 * A refused Staff request, with the HTTP status and the API's stable problem
 * code (when it sent one) so a screen can word it. Used by the API modules the
 * redesign round 2 added (coordinator, nutritionist, faults).
 */
export class StaffApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string | null,
  ) {
    super(`The Staff request failed with ${status}`);
  }
}

/** The response's data, or a `StaffApiError` for anything but a 2xx. */
export function requireStaffSuccess<T>(response: { status: number; data: unknown }): T {
  if (response.status < 200 || response.status >= 300) {
    const code = (response.data as { code?: unknown } | null)?.code;
    throw new StaffApiError(response.status, typeof code === "string" ? code : null);
  }
  return response.data as T;
}
