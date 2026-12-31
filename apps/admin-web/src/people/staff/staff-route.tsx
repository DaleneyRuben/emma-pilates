import { getRouteApi } from "@tanstack/react-router";
import { useCallback } from "react";
import { StaffPage } from "./staff-page";

const route = getRouteApi("/authenticated/estudio/personal");

export function StaffRoute() {
  const navigate = route.useNavigate();
  // As in Clientas: the link is replaced away, so Back leaves Personal.
  const forgetLinkedMember = useCallback(
    () =>
      void navigate({
        search: (previous) => ({ ...previous, miembro: undefined }),
        replace: true,
      }),
    [navigate],
  );
  return (
    <StaffPage
      search={route.useSearch()}
      onSearchChange={(change) =>
        void navigate({ search: (previous) => ({ ...previous, ...change }) })
      }
      onLinkSettled={forgetLinkedMember}
    />
  );
}
