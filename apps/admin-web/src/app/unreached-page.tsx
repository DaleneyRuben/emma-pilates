import { useEffect } from "react";
import { PageRecoveryState } from "../components/page/page-recovery-state";

/** Drawn where a page's own code could not be read without a connection. */
export function UnreachedPage() {
  const reload = () => {
    // Without a connection a reload would leave the web for the browser's
    // own error page.
    if (navigator.onLine) window.location.reload();
  };
  useEffect(() => {
    // Kept from a visit without a connection; there is one now.
    reload();
  }, []);
  return <PageRecoveryState reset={reload} />;
}
