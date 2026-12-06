export type AllowancePools = {
  remainingClassAllowance: number;
  extraClasses: number;
};

// BKM-008: base allowance first, then extra classes.
export const chooseAllowanceSource = (
  pools: AllowancePools,
): 'base' | 'extra' | null => {
  if (pools.remainingClassAllowance > 0) return 'base';
  if (pools.extraClasses > 0) return 'extra';
  return null;
};
