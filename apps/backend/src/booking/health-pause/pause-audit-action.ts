// The codes in full, as the audit event catalog lists them.
const actions: Record<
  'granted' | 'changed' | 'ended' | 'removed',
  { actionCode: string }
> = {
  granted: { actionCode: 'plan_pause.granted' },
  changed: { actionCode: 'plan_pause.changed' },
  ended: { actionCode: 'plan_pause.ended' },
  removed: { actionCode: 'plan_pause.removed' },
};

export const pauseAuditAction = (event: keyof typeof actions): string =>
  actions[event].actionCode;
