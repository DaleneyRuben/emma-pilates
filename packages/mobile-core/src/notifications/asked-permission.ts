import * as SecureStore from "expo-secure-store";

import type { PushPermissionStatus } from "./push-platform";

const askedKey = "pilates-push-permission-asked";

/**
 * Android 13 and later still offers to ask after a refusal, or after the
 * switch in Settings, so its answer reads as a phone nobody asked. The phone
 * notes that the person already answered, in the store no backup copies: a
 * new phone asks afresh. A note it cannot read or keep changes nothing.
 */
export function createAskedPermission() {
  let noted = false;
  const note = async (): Promise<void> => {
    if (noted) return;
    noted = true;
    await SecureStore.setItemAsync(askedKey, "true").catch(() => undefined);
  };
  const wasAsked = async (): Promise<boolean> =>
    noted || (await SecureStore.getItemAsync(askedKey).catch(() => null)) === "true";

  return {
    note,
    async settle(status: PushPermissionStatus): Promise<PushPermissionStatus> {
      if (status === "granted") await note();
      return status === "undetermined" && (await wasAsked()) ? "denied" : status;
    },
  };
}
